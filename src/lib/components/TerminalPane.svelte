<script lang="ts">
  import type { LogEntry } from '../types';

  interface Props {
    logs: LogEntry[];
    waitingInput: boolean;
    onClear: () => void;
    onSubmitInput: (value: string) => void;
  }

  let { logs, waitingInput, onClear, onSubmitInput }: Props = $props();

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
    <span>CONSOLA / ENTRADA ESTÁNDAR (stdin)</span>
    <button type="button" class="btn-small" onclick={onClear}>Limpiar</button>
  </div>

  <div bind:this={outputEl} class="console-output" role="log" aria-live="polite">
    {#each logs as entry (entry.id)}
      <span class={entry.cls}>{entry.text}</span>
    {/each}
  </div>

  <form class="stdin-bar" class:waiting={waitingInput} onsubmit={handleSubmit}>
    <span class="prompt">&gt;</span>
    <input
      bind:this={inputEl}
      bind:value={inputVal}
      type="text"
      enterkeyhint="send"
      placeholder={waitingInput ? 'Escribe el dato para std::cin...' : 'Entrada estándar (stdin)...'}
      autocomplete="off"
    />
    <button type="submit" class="btn-small" disabled={!waitingInput}>Enviar</button>
  </form>
</section>

<style>
  .terminal-pane {
    display: flex;
    flex-direction: column;
    background: var(--bg-input);
    min-height: 0;
    height: 100%;
  }

  .terminal-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 6px 12px;
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.4px;
    color: var(--text-muted);
    background: var(--bg-panel);
    border-bottom: 1px solid var(--border);
    flex-shrink: 0;
  }

  .btn-small {
    padding: 4px 10px;
    font-size: 12px;
  }

  .console-output {
    flex: 1;
    padding: 12px;
    font-family: var(--font-mono);
    font-size: 13.5px;
    line-height: 1.45;
    overflow-y: auto;
    white-space: pre-wrap;
    word-break: break-word;
    -webkit-overflow-scrolling: touch;
  }

  .log-sys { color: #58a6ff; }
  .log-err { color: #ff7b72; }
  .log-ok  { color: #3fb950; }
  .log-in  { color: #d29922; }

  .stdin-bar {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 8px;
    background: var(--bg-panel);
    border-top: 1px solid var(--border);
    flex-shrink: 0;
  }

  .stdin-bar.waiting {
    border-top: 2px solid var(--amber);
    background: #1c1912;
  }

  .prompt {
    font-family: var(--font-mono);
    color: #3fb950;
    font-weight: bold;
  }

  input {
    flex: 1;
    min-width: 0;
    font-family: var(--font-mono);
    background: var(--bg-input);
  }

  @media (max-width: 820px) {
    .btn-small {
      min-height: 36px;
      font-size: 13px;
    }

    input {
      min-height: 40px;
      font-size: 16px;
    }
  }
</style>
