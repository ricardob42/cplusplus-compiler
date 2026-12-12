<script lang="ts">
  import { useRegisterSW } from 'virtual:pwa-register/svelte';
  import TopBar from './lib/components/TopBar.svelte';
  import CodeEditor from './lib/components/CodeEditor.svelte';
  import TerminalPane from './lib/components/TerminalPane.svelte';
  import ErrorGuidePane from './lib/components/ErrorGuidePane.svelte';
  import TemplateModal from './lib/components/TemplateModal.svelte';
  import NewFileModal from './lib/components/NewFileModal.svelte';
  import { DEFAULT_NEW_FILE_TEMPLATE, PRESET_TEMPLATES } from './lib/templates';
  import type {
    ActiveErrorInfo,
    DesktopRightTab,
    LogClass,
    LogEntry,
    MobileViewTab,
    TemplateKey,
    WorkerInboundMessage,
    WorkerOutboundMessage
  } from './lib/types';
  import CppWorker from './lib/workers/cppWorker?worker';

  const STORAGE_FILES_KEY = 'cpp_svelte_files_v6';
  const STORAGE_TEMPLATE_KEY = 'cpp_svelte_new_template_v6';

  function loadInitialFiles(): Record<string, string> {
    try {
      const raw = localStorage.getItem(STORAGE_FILES_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Record<string, string>;
        if (parsed && typeof parsed === 'object' && Object.keys(parsed).length > 0) {
          return parsed;
        }
      }
    } catch {
      // fallback
    }
    return { 'main.cpp': PRESET_TEMPLATES.hello };
  }

  function loadCustomTemplate(): string {
    try {
      const saved = localStorage.getItem(STORAGE_TEMPLATE_KEY);
      if (saved && saved.trim().length > 0) {
        return saved;
      }
    } catch {
      // fallback
    }
    return DEFAULT_NEW_FILE_TEMPLATE;
  }

  const initialFiles = loadInitialFiles();

  let files = $state<Record<string, string>>(initialFiles);
  let activeFile = $state<string>(Object.keys(initialFiles)[0] ?? 'main.cpp');
  let customNewTemplate = $state<string>(loadCustomTemplate());

  let isOnline = $state<boolean>(typeof navigator !== 'undefined' ? navigator.onLine : true);
  let isRunning = $state<boolean>(false);
  let waitingInput = $state<boolean>(false);
  let logs = $state<LogEntry[]>([]);

  let mobileTab = $state<MobileViewTab>('editor');
  let desktopRightTab = $state<DesktopRightTab>('terminal');
  let hasUnreadOutput = $state<boolean>(false);
  let activeError = $state<ActiveErrorInfo | null>(null);
  let focusLineRequest = $state<{ line: number; nonce: number } | null>(null);

  let isTemplateModalOpen = $state<boolean>(false);
  let isNewFileModalOpen = $state<boolean>(false);

  let logSeq = 0;
  let focusNonce = 0;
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
      localStorage.setItem(STORAGE_FILES_KEY, JSON.stringify(files));
    } catch {
      // ignore quota errors
    }
  });

  $effect(() => {
    try {
      localStorage.setItem(STORAGE_TEMPLATE_KEY, customNewTemplate);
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

  function switchMobileTab(tab: MobileViewTab): void {
    mobileTab = tab;
    if (tab === 'terminal') {
      hasUnreadOutput = false;
    }
    if (tab === 'guide') {
      desktopRightTab = 'guide';
    }
  }

  function pushLog(text: string, cls: LogClass = ''): void {
    if (mobileTab !== 'terminal') {
      hasUnreadOutput = true;
    }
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
          pushLog('[Compilacion exitosa. Ejecutando programa...]\n\n', 'log-ok');
          break;
        case 'STDOUT':
          pushLog(msg.text, '');
          break;
        case 'STDIN_REQUEST':
          waitingInput = true;
          mobileTab = 'terminal';
          desktopRightTab = 'terminal';
          hasUnreadOutput = false;
          break;
        case 'DONE':
          waitingInput = false;
          isRunning = false;
          pushLog(`
[Proceso finalizado con codigo ${msg.exitCode} en ${msg.elapsed} ms]
`, 'log-sys');
          break;
        case 'ERROR': {
          waitingInput = false;
          isRunning = false;
          activeError = {
            kind: msg.kind,
            line: msg.line,
            message: msg.message
          };
          mobileTab = 'terminal';
          desktopRightTab = 'terminal';
          hasUnreadOutput = false;
          const label = msg.kind === 'compile' ? 'Error de compilacion' : 'Error en ejecucion';
          pushLog(`
[${label} en linea ${msg.line}]: ${msg.message}
`, 'log-err');
          break;
        }
      }
    };

    w.onerror = (err: ErrorEvent): void => {
      waitingInput = false;
      isRunning = false;
      activeError = {
        kind: 'runtime',
        line: 1,
        message: err.message || 'Fallo critico en Web Worker'
      };
      mobileTab = 'terminal';
      desktopRightTab = 'terminal';
      pushLog(`
[Fallo critico en Web Worker]: ${err.message || 'Error desconocido'}
`, 'log-err');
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
      files = { ...files, [name]: customNewTemplate };
    }
    activeFile = name;
    activeError = null;
    switchMobileTab('editor');
  }

  function handleDeleteFile(): void {
    if (fileNames.length <= 1) return;
    const nextFiles = { ...files };
    delete nextFiles[activeFile];
    files = nextFiles;
    activeFile = Object.keys(nextFiles)[0] ?? 'main.cpp';
    activeError = null;
  }

  function handleSelectTemplate(key: TemplateKey): void {
    const templateContent = key === 'custom' ? customNewTemplate : PRESET_TEMPLATES[key];
    files = { ...files, [activeFile]: templateContent };
    activeError = null;
    switchMobileTab('editor');
  }

  function handleExportCpp(): void {
    const exportName = activeFile.endsWith('.cpp') ? activeFile : `${activeFile}.cpp`;
    const blob = new Blob([currentCode], { type: 'text/x-c++src;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = exportName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    pushLog(`[Archivo exportado: ${exportName}]
`, 'log-sys');
  }

  function handleJumpToLine(line: number): void {
    focusNonce += 1;
    focusLineRequest = { line, nonce: focusNonce };
    switchMobileTab('editor');
  }

  function handleOpenGuideForError(): void {
    desktopRightTab = 'guide';
    switchMobileTab('guide');
  }

  function handleLoadGuideExample(exampleCode: string, slug: string): void {
    const candidate = `ejemplo_${slug.replace(/[^a-z0-9]/gi, '_')}.cpp`;
    files = { ...files, [candidate]: exampleCode };
    activeFile = candidate;
    activeError = null;
    switchMobileTab('editor');
  }

  function handleClearConsole(): void {
    logs = [];
    hasUnreadOutput = false;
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
    activeError = null;
    isRunning = true;
    desktopRightTab = 'terminal';
    switchMobileTab('terminal');

    pushLog(`[Compilando ${activeFile} en hilo persistente...]
`, 'log-sys');
    postToWorker({ type: 'RUN', code: currentCode });
  }

  function handleStop(): void {
    if (!isRunning) return;
    disposeWorker();
    waitingInput = false;
    isRunning = false;
    pushLog('\n[Ejecucion terminada forzadamente (Web Worker reiniciado)]\n', 'log-err');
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
  onSelectFile={(name) => {
    activeFile = name;
    activeError = null;
    switchMobileTab('editor');
  }}
  onOpenNewFileModal={() => (isNewFileModalOpen = true)}
  onDeleteFile={handleDeleteFile}
  onSelectTemplate={handleSelectTemplate}
  onOpenTemplateModal={() => (isTemplateModalOpen = true)}
  onExportCpp={handleExportCpp}
  onRun={handleRun}
  onStop={handleStop}
  onApplyUpdate={handleApplyUpdate}
/>

<nav class="mobile-tabs" aria-label="Navegacion de vistas">
  <button
    type="button"
    class="tab-btn"
    class:active={mobileTab === 'editor'}
    onclick={() => switchMobileTab('editor')}
  >
    Editor ({activeFile})
  </button>
  <button
    type="button"
    class="tab-btn"
    class:active={mobileTab === 'terminal'}
    class:alert={waitingInput || activeError !== null}
    onclick={() => switchMobileTab('terminal')}
  >
    Consola
    {#if waitingInput}
      <span class="tab-badge badge-cin">cin</span>
    {:else if activeError !== null}
      <span class="tab-badge badge-err">1</span>
    {:else if hasUnreadOutput}
      <span class="tab-badge badge-out">nuevo</span>
    {/if}
  </button>
  <button
    type="button"
    class="tab-btn"
    class:active={mobileTab === 'guide'}
    onclick={() => switchMobileTab('guide')}
  >
    Guia Errores
  </button>
</nav>

<main class="workspace">
  <div class="pane-slot editor-slot" class:mobile-hidden={mobileTab !== 'editor'}>
    <CodeEditor
      code={currentCode}
      {activeError}
      {focusLineRequest}
      onChange={handleCodeChange}
      onRunShortcut={handleRun}
      onOpenGuideForError={handleOpenGuideForError}
      onDismissError={() => (activeError = null)}
    />
  </div>

  <div class="pane-slot right-slot" class:mobile-hidden={mobileTab === 'editor'}>
    <div class="desktop-right-tabs" role="tablist" aria-label="Panel derecho">
      <button
        type="button"
        role="tab"
        aria-selected={desktopRightTab === 'terminal'}
        class="desk-tab"
        class:active={desktopRightTab === 'terminal'}
        onclick={() => (desktopRightTab = 'terminal')}
      >
        Consola (stdin/stdout)
        {#if activeError !== null}
          <span class="tab-badge badge-err">1</span>
        {/if}
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={desktopRightTab === 'guide'}
        class="desk-tab"
        class:active={desktopRightTab === 'guide'}
        onclick={() => (desktopRightTab = 'guide')}
      >
        Guia de Errores
      </button>
    </div>

    <div
      class="right-body"
      class:desktop-hidden={desktopRightTab !== 'terminal'}
      class:mobile-hidden={mobileTab !== 'terminal'}
    >
      <TerminalPane
        {logs}
        {waitingInput}
        {isRunning}
        onClear={handleClearConsole}
        onSubmitInput={handleSubmitInput}
      />
    </div>

    <div
      class="right-body"
      class:desktop-hidden={desktopRightTab !== 'guide'}
      class:mobile-hidden={mobileTab !== 'guide'}
    >
      <ErrorGuidePane
        {activeError}
        onJumpToLine={handleJumpToLine}
        onLoadExampleCode={handleLoadGuideExample}
      />
    </div>
  </div>
</main>

<TemplateModal
  open={isTemplateModalOpen}
  templateCode={customNewTemplate}
  onSave={(nextTemplate) => (customNewTemplate = nextTemplate)}
  onClose={() => (isTemplateModalOpen = false)}
/>

<NewFileModal
  open={isNewFileModalOpen}
  existingNames={fileNames}
  onCreate={handleCreateFile}
  onClose={() => (isNewFileModalOpen = false)}
/>

<style>
  .mobile-tabs {
    display: none;
  }

  .workspace {
    flex: 1;
    display: grid;
    grid-template-columns: 1.35fr 1fr;
    min-height: 0;
  }

  .pane-slot {
    min-height: 0;
    height: 100%;
    display: flex;
    flex-direction: column;
  }

  .desktop-right-tabs {
    display: grid;
    grid-template-columns: 1fr 1fr;
    background: var(--bg-surface);
    border-bottom: 1px solid var(--border-subtle);
    flex-shrink: 0;
  }

  .desk-tab {
    border: none;
    border-radius: 0;
    border-bottom: 2px solid transparent;
    background: transparent;
    color: var(--text-secondary);
    font-size: 12.5px;
    font-weight: 600;
    min-height: 36px;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
  }

  .desk-tab.active {
    color: var(--text-primary);
    border-bottom-color: var(--accent);
    background: var(--bg-canvas);
  }

  .right-body {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
  }

  .desktop-hidden {
    display: none;
  }

  .tab-badge {
    font-family: var(--font-mono);
    font-size: 10px;
    padding: 1px 5px;
    border-radius: var(--radius-badge);
    font-weight: 700;
  }

  .badge-cin {
    background: var(--amber);
    color: #080c14;
  }

  .badge-err {
    background: var(--red);
    color: #ffffff;
  }

  .badge-out {
    background: var(--green);
    color: #ffffff;
  }

  @media (max-width: 860px) {
    .mobile-tabs {
      display: grid;
      grid-template-columns: 1.2fr 1fr 1fr;
      background: var(--bg-surface);
      border-bottom: 1px solid var(--border-subtle);
      flex-shrink: 0;
    }

    .tab-btn {
      border: none;
      border-radius: 0;
      border-bottom: 2px solid transparent;
      background: transparent;
      color: var(--text-secondary);
      font-weight: 600;
      font-size: 12.5px;
      min-height: 38px;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 5px;
      padding: 4px 6px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .tab-btn.active {
      color: var(--text-primary);
      border-bottom-color: var(--accent);
      background: var(--bg-canvas);
    }

    .tab-btn.alert {
      color: var(--amber-text);
    }

    .desktop-right-tabs {
      display: none;
    }

    .desktop-hidden {
      display: flex;
    }

    .workspace {
      display: flex;
      flex-direction: column;
      min-height: 0;
    }

    .pane-slot {
      flex: 1;
      min-height: 0;
    }

    .mobile-hidden {
      display: none !important;
    }
  }
</style>
