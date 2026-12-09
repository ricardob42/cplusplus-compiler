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
    { label: '<<', value: '<< ' },
    { label: '>>', value: '>> ' },
    { label: '=', value: ' = ' },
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
    } else if (e.key === 'Enter' && !e.ctrlKey && !e.metaKey) {
      if (!textareaEl) return;
      const start = textareaEl.selectionStart;
      const before = code.slice(0, start);
      const lineStart = before.lastIndexOf('\n') + 1;
      const currentLine = before.slice(lineStart);
      const indentMatch = currentLine.match(/^(\s*)/);
      const baseIndent = indentMatch ? indentMatch[1] : '';
      const extraIndent = currentLine.trimEnd().endsWith('{') ? '    ' : '';
      if (baseIndent.length > 0 || extraIndent.length > 0) {
        e.preventDefault();
        insertText('\n' + baseIndent + extraIndent);
      }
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

  <div class="symbol-bar" role="toolbar" aria-label="Símbolos rápidos C++">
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
    height: 100%;
  }

  .editor-container {
    flex: 1;
    display: flex;
    position: relative;
    overflow: hidden;
    background: var(--bg-root);
    min-height: 0;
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
    flex-shrink: 0;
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
    -webkit-overflow-scrolling: touch;
  }

  .symbol-bar {
    display: flex;
    overflow-x: auto;
    gap: 5px;
    padding: 6px 8px;
    background: var(--bg-panel);
    border-top: 1px solid var(--border);
    flex-shrink: 0;
    -webkit-overflow-scrolling: touch;
    scrollbar-width: none;
  }

  .symbol-bar::-webkit-scrollbar {
    display: none;
  }

  .symbol-bar button {
    font-family: var(--font-mono);
    padding: 6px 11px;
    min-width: 38px;
    background: var(--bg-root);
    flex-shrink: 0;
  }

  @media (max-width: 820px) {
    .editor-pane {
      border-right: none;
    }

    .line-numbers {
      width: 34px;
      padding: 10px 4px;
      font-size: 13px;
    }

    .code-editor {
      padding: 10px 8px;
      font-size: 13.5px;
    }

    .symbol-bar button {
      min-width: 42px;
      min-height: 40px;
      padding: 6px 12px;
      font-size: 14px;
    }
  }
</style>
