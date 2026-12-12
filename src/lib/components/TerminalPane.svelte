<script lang="ts">
  import type { LogEntry } from '../types';

  interface Props {
    logs: LogEntry[];
    waitingInput: boolean;
    isRunning: boolean;
    onClear: () => void;
    onSubmitInput: (value: string) => void;
  }

  let { logs, waitingInput, isRunning, onClear, onSubmitInput }: Props = $props();

  let inputVal = $state<string>('');
  let outputEl = $state<HTMLDivElement | null>(null);
  let inputEl = $state<HTMLInputElement | null>(null);

  $effect(() => {
    void logs.length;
    if (outputEl) {
      outputEl.scrollTop = outputEl.scrollHeight;
    }
  });

  $effect(() => {
    if (waitingInput && inputEl) {
      inputEl.focus();
    }
  });

  function handleSubmit(e: SubmitEvent): void {
    e.preventDefault();
    if (!waitingInput) return;
    const val = inputVal;
    inputVal = '';
    onSubmitInput(val);
  }
</script>

<section class="terminal-pane">
  <div class="terminal-header">
    <div class="header-left">
      <span class="header-title">CONSOLA / ENTRADA ESTANDAR (stdin)</span>
      {#if waitingInput}
        <span class="state-pill state-cin">Esperando std::cin</span>
      {:else if isRunning}
        <span class="state-pill state-run">Ejecutando</span>
      {/if}
    </div>
    <button type="button" class="btn-small" onclick={onClear}>Limpiar</button>
  </div>

  <div bind:this={outputEl} class="console-output" role="log" aria-live="polite">
    {#if logs.length === 0}
      <div class="empty-console">
        Presiona <strong>Ejecutar</strong> para compilar y correr tu codigo C++17 offline.
      </div>
    {:else}
      {#each logs as entry (entry.id)}
        <span class={entry.cls}>{entry.text}</span>
      {/each}
    {/if}
  </div>

  <form class="stdin-bar" class:waiting={waitingInput} onsubmit={handleSubmit}>
    <span class="prompt">&gt;</span>
    <input
      bind:this={inputEl}
      bind:value={inputVal}
      type="text"
      enterkeyhint="send"
      placeholder={waitingInput ? 'Escribe el dato para std::cin y presiona Enviar...' : 'Entrada estandar (stdin)...'}
      autocomplete="off"
    />
    <button type="submit" class="btn-send" disabled={!waitingInput}>Enviar</button>
  </form>
</section>

<style>
  .terminal-pane {
    display: flex;
    flex-direction: column;
    background: var(--bg-inset);
    min-height: 0;
    height: 100%;
  }

  .terminal-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
    padding: 7px 12px;
    background: var(--bg-surface);
    border-bottom: 1px solid var(--border-subtle);
    flex-shrink: 0;
  }

  .header-left {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
  }

  .header-title {
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.04em;
    color: var(--text-secondary);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .state-pill {
    font-family: var(--font-mono);
    font-size: 10.5px;
    font-weight: 700;
    padding: 2px 6px;
    border-radius: var(--radius-badge);
    white-space: nowrap;
  }

  .state-cin {
    background: var(--amber-soft);
    color: var(--amber-text);
    border: 1px solid rgba(217, 119, 6, 0.45);
  }

  .state-run {
    background: var(--green-soft);
    color: var(--green-text);
    border: 1px solid rgba(22, 163, 74, 0.45);
  }

  .btn-small {
    padding: 4px 10px;
    font-size: 12px;
    flex-shrink: 0;
  }

  .console-output {
    flex: 1;
    padding: 12px;
    font-family: var(--font-mono);
    font-size: 13.5px;
    line-height: 1.55;
    overflow-y: auto;
    white-space: pre-wrap;
    word-break: break-word;
    -webkit-overflow-scrolling: touch;
  }

  .empty-console {
    color: var(--text-muted);
    font-family: var(--font-sans);
    font-size: 13px;
    padding: 16px;
    border: 1px dashed var(--border-subtle);
    border-radius: var(--radius-panel);
    background: rgba(17, 24, 39, 0.45);
  }

  .log-sys { color: var(--accent); }
  .log-err { color: var(--red-text); }
  .log-ok  { color: var(--green-text); }
  .log-in  { color: var(--amber-text); }

  .stdin-bar {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 8px 10px;
    background: var(--bg-surface);
    border-top: 1px solid var(--border-subtle);
    flex-shrink: 0;
  }

  .stdin-bar.waiting {
    border-top: 2px solid var(--amber);
    background: rgba(217, 119, 6, 0.1);
  }

  .prompt {
    font-family: var(--font-mono);
    color: var(--green-text);
    font-weight: 700;
  }

  input {
    flex: 1;
    min-width: 0;
    font-family: var(--font-mono);
    background: var(--bg-inset);
  }

  .btn-send {
    background: var(--accent);
    border-color: var(--accent);
    color: #080c14;
    font-weight: 700;
  }

  @media (max-width: 860px) {
    .btn-small {
      min-height: 34px;
      font-size: 12.5px;
    }

    input {
      min-height: 38px;
      font-size: 16px;
    }
  }
</style>
