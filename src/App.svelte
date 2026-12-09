<script lang="ts">
  import { useRegisterSW } from 'virtual:pwa-register/svelte';
  import TopBar from './lib/components/TopBar.svelte';
  import CodeEditor from './lib/components/CodeEditor.svelte';
  import TerminalPane from './lib/components/TerminalPane.svelte';
  import { TEMPLATES } from './lib/templates';
  import type {
    LogClass,
    LogEntry,
    TemplateKey,
    WorkerInboundMessage,
    WorkerOutboundMessage
  } from './lib/types';
  import CppWorker from './lib/workers/cppWorker?worker';

  const STORAGE_KEY = 'cpp_svelte_files_v4';

  function loadInitialFiles(): Record<string, string> {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Record<string, string>;
        if (parsed && typeof parsed === 'object' && Object.keys(parsed).length > 0) {
          return parsed;
        }
      }
    } catch {
      // fallback to default template
    }
    return { 'main.cpp': TEMPLATES.hello };
  }

  const initialFiles = loadInitialFiles();

  let files = $state<Record<string, string>>(initialFiles);
  let activeFile = $state<string>(Object.keys(initialFiles)[0] ?? 'main.cpp');
  let isOnline = $state<boolean>(typeof navigator !== 'undefined' ? navigator.onLine : true);
  let isRunning = $state<boolean>(false);
  let waitingInput = $state<boolean>(false);
  let logs = $state<LogEntry[]>([]);

  let logSeq = 0;
  let worker: Worker | null = null;

  const { needRefresh, offlineReady, updateServiceWorker } = useRegisterSW({
    onRegisteredSW(_swUrl, registration) {
      if (registration) {
        setInterval(() => {
          void registration.update();
        }, 60 * 60 * 1000);
      }
    }
  });

  let fileNames = $derived(Object.keys(files));
  let currentCode = $derived(files[activeFile] ?? '');

  $effect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(files));
    } catch {
      // ignore quota errors
    }
  });

  $effect(() => {
    const handleOnline = (): void => {
      isOnline = true;
    };
    const handleOffline = (): void => {
      isOnline = false;
    };
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      disposeWorker();
    };
  });

  function pushLog(text: string, cls: LogClass = ''): void {
    if (cls === '' && logs.length > 0 && logs[logs.length - 1].cls === '') {
      const updated = logs.slice();
      updated[updated.length - 1] = {
        ...updated[updated.length - 1],
        text: updated[updated.length - 1].text + text
      };
      logs = updated;
      return;
    }
    logs = [...logs, { id: ++logSeq, text, cls }];
  }

  function disposeWorker(): void {
    if (worker) {
      worker.terminate();
      worker = null;
    }
  }

  function ensureWorker(): Worker {
    if (worker) return worker;

    const w = new CppWorker();

    w.onmessage = (event: MessageEvent<WorkerOutboundMessage>): void => {
      const msg = event.data;
      if (!msg) return;

      switch (msg.type) {
        case 'COMPILED':
          pushLog('[Compilación exitosa. Ejecutando programa...]\n\n', 'log-ok');
          break;
        case 'STDOUT':
          pushLog(msg.text, '');
          break;
        case 'STDIN_REQUEST':
          waitingInput = true;
          break;
        case 'DONE':
          waitingInput = false;
          isRunning = false;
          pushLog(`\n[Proceso finalizado con código ${msg.exitCode} en ${msg.elapsed} ms]\n`, 'log-sys');
          break;
        case 'ERROR': {
          waitingInput = false;
          isRunning = false;
          const label = msg.kind === 'compile' ? 'Error de compilación' : 'Error en ejecución';
          pushLog(`\n[${label} en línea ${msg.line}]: ${msg.message}\n`, 'log-err');
          break;
        }
      }
    };

    w.onerror = (err: ErrorEvent): void => {
      waitingInput = false;
      isRunning = false;
      pushLog(`\n[Fallo crítico en Web Worker]: ${err.message || 'Error desconocido'}\n`, 'log-err');
      disposeWorker();
    };

    worker = w;
    return w;
  }

  function postToWorker(message: WorkerInboundMessage): void {
    const w = ensureWorker();
    w.postMessage(message);
  }

  function handleCodeChange(newCode: string): void {
    files = { ...files, [activeFile]: newCode };
  }

  function handleCreateFile(name: string): void {
    if (!files[name]) {
      files = { ...files, [name]: TEMPLATES.hello };
    }
    activeFile = name;
  }

  function handleDeleteFile(): void {
    if (fileNames.length <= 1) return;
    const nextFiles = { ...files };
    delete nextFiles[activeFile];
    files = nextFiles;
    activeFile = Object.keys(nextFiles)[0] ?? 'main.cpp';
  }

  function handleSelectTemplate(key: TemplateKey): void {
    files = { ...files, [activeFile]: TEMPLATES[key] };
  }

  function handleClearConsole(): void {
    logs = [];
  }

  function handleSubmitInput(val: string): void {
    if (!waitingInput || !worker) return;
    waitingInput = false;
    pushLog(val + '\n', 'log-in');
    postToWorker({ type: 'STDIN_RESPONSE', value: val });
  }

  function handleRun(): void {
    if (isRunning) return;
    logs = [];
    waitingInput = false;
    isRunning = true;

    pushLog(`[Compilando ${activeFile} en hilo persistente...]\n`, 'log-sys');
    postToWorker({ type: 'RUN', code: currentCode });
  }

  function handleStop(): void {
    if (!isRunning) return;
    disposeWorker();
    waitingInput = false;
    isRunning = false;
    pushLog('\n[Ejecución terminada forzadamente (Web Worker reiniciado)]\n', 'log-err');
  }

  function handleApplyUpdate(): void {
    void updateServiceWorker(true);
  }
</script>

<TopBar
  {fileNames}
  {activeFile}
  {isOnline}
  {isRunning}
  needRefresh={$needRefresh}
  offlineReady={$offlineReady}
  onSelectFile={(name) => (activeFile = name)}
  onCreateFile={handleCreateFile}
  onDeleteFile={handleDeleteFile}
  onSelectTemplate={handleSelectTemplate}
  onRun={handleRun}
  onStop={handleStop}
  onApplyUpdate={handleApplyUpdate}
/>

<main class="workspace">
  <CodeEditor
    code={currentCode}
    onChange={handleCodeChange}
    onRunShortcut={handleRun}
  />
  <TerminalPane
    {logs}
    {waitingInput}
    onClear={handleClearConsole}
    onSubmitInput={handleSubmitInput}
  />
</main>

<style>
  .workspace {
    flex: 1;
    display: grid;
    grid-template-columns: 1.3fr 1fr;
    min-height: 0;
  }

  @media (max-width: 820px) {
    .workspace {
      grid-template-columns: 1fr;
      grid-template-rows: 1.2fr 1fr;
    }
  }
</style>
