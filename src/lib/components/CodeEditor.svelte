<script lang="ts">
  interface Props {
    code: string;
    onChange: (nextCode: string) => void;
    onRunShortcut?: () => void;
  }

  let { code, onChange, onRunShortcut }: Props = $props();

  let textareaEl = $state<HTMLTextAreaElement | null>(null);
  let gutterEl = $state<HTMLPreElement | null>(null);

  interface SymbolItem {
    label: string;
    value: string;
  }

  const SYMBOLS: readonly SymbolItem[] = [
    { label: 'TAB', value: '    ' },
    { label: '{', value: '{' },
    { label: '}', value: '}' },
    { label: ';', value: ';' },
    { label: '(', value: '(' },
    { label: ')', value: ')' },
    { label: '<', value: '<' },
    { label: '>', value: '>' },
    { label: '&', value: '&' },
    { label: '*', value: '*' },
    { label: '"', value: '"' },
    { label: '#', value: '#' },
    { label: '//', value: '// ' }
  ];

  let lineNumbersText = $derived.by(() => {
    const count = code.split('\n').length;
    return Array.from({ length: count }, (_, idx) => idx + 1).join('\n');
  });

  function syncScroll(): void {
    if (gutterEl && textareaEl) {
      gutterEl.scrollTop = textareaEl.scrollTop;
    }
  }

  function insertText(snippet: string): void {
    if (!textareaEl) return;
    const start = textareaEl.selectionStart;
    const end = textareaEl.selectionEnd;
    const nextValue = code.substring(0, start) + snippet + code.substring(end);
    onChange(nextValue);
    requestAnimationFrame(() => {
      if (!textareaEl) return;
      textareaEl.focus();
      textareaEl.selectionStart = textareaEl.selectionEnd = start + snippet.length;
    });
  }

  function handleInput(e: Event): void {
    const target = e.currentTarget as HTMLTextAreaElement;
    onChange(target.value);
  }

  function handleKeydown(e: KeyboardEvent): void {
    if (e.key === 'Tab') {
      e.preventDefault();
      insertText('    ');
    } else if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      onRunShortcut?.();
    }
  }
</script>

<section class="editor-pane">
  <div class="editor-container">
    <pre bind:this={gutterEl} class="line-numbers" aria-hidden="true">{lineNumbersText}</pre>
    <textarea
      bind:this={textareaEl}
      class="code-editor"
      value={code}
      spellcheck="false"
      autocomplete="off"
      autocorrect="off"
      autocapitalize="off"
      oninput={handleInput}
      onscroll={syncScroll}
      onkeydown={handleKeydown}
    ></textarea>
  </div>

  <div class="symbol-bar">
    {#each SYMBOLS as sym (sym.label)}
      <button type="button" onclick={() => insertText(sym.value)}>
        {sym.label}
      </button>
    {/each}
  </div>
</section>

<style>
  .editor-pane {
    display: flex;
    flex-direction: column;
    border-right: 1px solid var(--border);
    min-height: 0;
  }

  .editor-container {
    flex: 1;
    display: flex;
    position: relative;
    overflow: hidden;
    background: var(--bg-root);
  }

  .line-numbers {
    width: 44px;
    padding: 12px 6px;
    text-align: right;
    font-family: var(--font-mono);
    font-size: 14px;
    line-height: 1.5;
    color: var(--text-muted);
    background: var(--bg-panel);
    border-right: 1px solid var(--border);
    user-select: none;
    overflow: hidden;
  }

  .code-editor {
    flex: 1;
    width: 100%;
    height: 100%;
    padding: 12px;
    background: transparent;
    color: var(--text-main);
    border: none;
    outline: none;
    resize: none;
    font-family: var(--font-mono);
    font-size: 14px;
    line-height: 1.5;
    tab-size: 4;
    white-space: pre;
    overflow: auto;
  }

  .symbol-bar {
    display: flex;
    overflow-x: auto;
    gap: 4px;
    padding: 6px 8px;
    background: var(--bg-panel);
    border-top: 1px solid var(--border);
  }

  .symbol-bar button {
    font-family: var(--font-mono);
    padding: 5px 10px;
    min-width: 34px;
    background: var(--bg-root);
  }

  @media (max-width: 820px) {
    .editor-pane {
      border-right: none;
      border-bottom: 1px solid var(--border);
    }
  }
</style>
