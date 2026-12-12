<script lang="ts">
  import { CPP_COMPLETIONS, extractLocalSymbols } from '../autocompleteData';
  import type { ActiveErrorInfo, AutocompleteItem } from '../types';

  interface Props {
    code: string;
    activeError: ActiveErrorInfo | null;
    focusLineRequest: { line: number; nonce: number } | null;
    onChange: (nextCode: string) => void;
    onRunShortcut?: () => void;
    onOpenGuideForError?: () => void;
    onDismissError?: () => void;
  }

  let {
    code,
    activeError,
    focusLineRequest,
    onChange,
    onRunShortcut,
    onOpenGuideForError,
    onDismissError
  }: Props = $props();

  let textareaEl = $state<HTMLTextAreaElement | null>(null);
  let gutterEl = $state<HTMLDivElement | null>(null);

  let activeLine = $state<number>(1);
  let caretIndex = $state<number>(0);
  let manualAutocomplete = $state<boolean>(false);
  let dismissedPrefix = $state<string | null>(null);
  let selectedSuggestionIndex = $state<number>(0);

  let undoStack = $state<string[]>([]);
  let redoStack = $state<string[]>([]);
  let lastRecordedCode = code;

  interface SymbolKey {
    label: string;
    ariaLabel: string;
    action: 'insert' | 'pair' | 'undo' | 'redo' | 'nav' | 'auto';
    value?: string;
    closeValue?: string;
    dir?: 'left' | 'right' | 'up' | 'down';
    accent?: boolean;
  }

  const SYMBOL_ROW_1: readonly SymbolKey[] = [
    { label: 'TAB', ariaLabel: 'Tabular', action: 'insert', value: '    ', accent: true },
    { label: '{}', ariaLabel: 'Llaves', action: 'pair', value: '{', closeValue: '}' },
    { label: '""', ariaLabel: 'Comillas dobles', action: 'pair', value: '"', closeValue: '"' },
    { label: ';', ariaLabel: 'Punto y coma', action: 'insert', value: ';', accent: true },
    { label: '()', ariaLabel: 'Parentesis', action: 'pair', value: '(', closeValue: ')' },
    { label: '[]', ariaLabel: 'Corchetes', action: 'pair', value: '[', closeValue: ']' },
    { label: "''", ariaLabel: 'Comillas simples', action: 'pair', value: "'", closeValue: "'" },
    { label: '<<', ariaLabel: 'Insercion de flujo', action: 'insert', value: ' << ' },
    { label: '>>', ariaLabel: 'Extraccion de flujo', action: 'insert', value: ' >> ' },
    { label: 'AUTO', ariaLabel: 'Autocompletar', action: 'auto', accent: true },
    { label: '↶', ariaLabel: 'Deshacer', action: 'undo' },
    { label: '↑', ariaLabel: 'Subir cursor', action: 'nav', dir: 'up' },
    { label: '↷', ariaLabel: 'Rehacer', action: 'redo' }
  ];

  const SYMBOL_ROW_2: readonly SymbolKey[] = [
    { label: '=', ariaLabel: 'Igual', action: 'insert', value: ' = ' },
    { label: '+', ariaLabel: 'Mas', action: 'insert', value: '+' },
    { label: '-', ariaLabel: 'Menos', action: 'insert', value: '-' },
    { label: '*', ariaLabel: 'Asterisco', action: 'insert', value: '*' },
    { label: '/', ariaLabel: 'Barra', action: 'insert', value: '/' },
    { label: '%', ariaLabel: 'Modulo', action: 'insert', value: '%' },
    { label: '!', ariaLabel: 'Negacion', action: 'insert', value: '!' },
    { label: '&', ariaLabel: 'Ampersand', action: 'insert', value: '&' },
    { label: '|', ariaLabel: 'Barra vertical', action: 'insert', value: '|' },
    { label: '^', ariaLabel: 'Acento circunflejo', action: 'insert', value: '^' },
    { label: '<', ariaLabel: 'Menor que', action: 'insert', value: '<' },
    { label: '>', ariaLabel: 'Mayor que', action: 'insert', value: '>' },
    { label: '#', ariaLabel: 'Numeral', action: 'insert', value: '#' },
    { label: '\\', ariaLabel: 'Barra invertida', action: 'insert', value: '\\' },
    { label: ',', ariaLabel: 'Coma', action: 'insert', value: ', ' },
    { label: '.', ariaLabel: 'Punto', action: 'insert', value: '.' },
    { label: ':', ariaLabel: 'Dos puntos', action: 'insert', value: ':' },
    { label: '?', ariaLabel: 'Interrogacion', action: 'insert', value: '?' },
    { label: '$', ariaLabel: 'Signo dolar', action: 'insert', value: '$' },
    { label: '//', ariaLabel: 'Comentario', action: 'insert', value: '// ' },
    { label: '←', ariaLabel: 'Mover izquierda', action: 'nav', dir: 'left' },
    { label: '↓', ariaLabel: 'Bajar cursor', action: 'nav', dir: 'down' },
    { label: '→', ariaLabel: 'Mover derecha', action: 'nav', dir: 'right' }
  ];

  let lineCount = $derived(Math.max(1, code.split('\n').length));
  let lineNumbersArray = $derived.by(() =>
    Array.from({ length: lineCount }, (_, idx) => idx + 1)
  );

  let currentWordPrefix = $derived.by(() => {
    const safePos = Math.min(caretIndex, code.length);
    const before = code.slice(0, safePos);
    const match = before.match(/(?:#[a-zA-Z]*|[a-zA-Z_][a-zA-Z0-9_]*)$/);
    return match ? match[0] : '';
  });

  let autocompleteSuggestions = $derived.by((): AutocompleteItem[] => {
    const prefix = currentWordPrefix;
    if (!manualAutocomplete && prefix.length < 2) {
      return [];
    }
    if (!manualAutocomplete && dismissedPrefix !== null && dismissedPrefix === prefix) {
      return [];
    }

    const locals = extractLocalSymbols(code);
    const pool = [...locals, ...CPP_COMPLETIONS];
    const query = prefix.toLowerCase();

    if (query.length === 0) {
      return pool.slice(0, 7);
    }

    return pool
      .filter(
        (item) =>
          item.label.toLowerCase().startsWith(query) &&
          item.label.toLowerCase() !== query
      )
      .slice(0, 7);
  });

  $effect(() => {
    void autocompleteSuggestions.length;
    selectedSuggestionIndex = 0;
  });

  $effect(() => {
    if (code !== lastRecordedCode) {
      undoStack = [...undoStack.slice(-49), lastRecordedCode];
      redoStack = [];
      lastRecordedCode = code;
    }
  });

  $effect(() => {
    if (focusLineRequest && textareaEl) {
      const targetLine = Math.max(1, Math.min(focusLineRequest.line, lineCount));
      const lines = code.split('\n');
      let pos = 0;
      for (let i = 0; i < targetLine - 1; i++) {
        pos += lines[i].length + 1;
      }
      const lineLen = lines[targetLine - 1]?.length ?? 0;
      textareaEl.focus();
      textareaEl.setSelectionRange(pos, pos + lineLen);
      activeLine = targetLine;
      caretIndex = pos;

      const targetScrollTop = Math.max(0, (targetLine - 4) * 22);
      textareaEl.scrollTop = targetScrollTop;
      if (gutterEl) {
        gutterEl.scrollTop = targetScrollTop;
      }
    }
  });

  function updateCursorMetrics(): void {
    if (!textareaEl) return;
    const pos = textareaEl.selectionStart ?? 0;
    caretIndex = pos;
    const before = code.slice(0, pos);
    activeLine = before.split('\n').length;
  }

  function syncScroll(): void {
    if (gutterEl && textareaEl) {
      gutterEl.scrollTop = textareaEl.scrollTop;
    }
  }

  function commitCodeChange(nextValue: string, nextCaret: number): void {
    onChange(nextValue);
    caretIndex = nextCaret;
    activeLine = nextValue.slice(0, nextCaret).split('\n').length;
    requestAnimationFrame(() => {
      if (!textareaEl) return;
      textareaEl.focus();
      textareaEl.setSelectionRange(nextCaret, nextCaret);
      syncScroll();
    });
  }

  function insertPlainText(snippet: string): void {
    if (!textareaEl) return;
    const start = textareaEl.selectionStart;
    const end = textareaEl.selectionEnd;
    const nextValue = code.slice(0, start) + snippet + code.slice(end);
    dismissedPrefix = null;
    commitCodeChange(nextValue, start + snippet.length);
  }

  function insertPairText(openStr: string, closeStr: string): void {
    if (!textareaEl) return;
    const start = textareaEl.selectionStart;
    const end = textareaEl.selectionEnd;
    const selected = code.slice(start, end);
    const nextValue = code.slice(0, start) + openStr + selected + closeStr + code.slice(end);
    dismissedPrefix = null;
    const nextCaret = selected.length > 0
      ? start + openStr.length + selected.length + closeStr.length
      : start + openStr.length;
    commitCodeChange(nextValue, nextCaret);
  }

  function applySuggestion(item: AutocompleteItem): void {
    if (!textareaEl) return;
    const pos = textareaEl.selectionStart;
    const replaceStart = Math.max(0, pos - currentWordPrefix.length);
    const nextValue = code.slice(0, replaceStart) + item.insertText + code.slice(pos);
    const offset = item.cursorOffset ?? item.insertText.length;
    manualAutocomplete = false;
    dismissedPrefix = null;
    commitCodeChange(nextValue, replaceStart + offset);
  }

  function handleUndo(): void {
    if (undoStack.length === 0) return;
    const prev = undoStack[undoStack.length - 1];
    undoStack = undoStack.slice(0, -1);
    redoStack = [...redoStack, code];
    lastRecordedCode = prev;
    onChange(prev);
    requestAnimationFrame(() => {
      if (!textareaEl) return;
      textareaEl.focus();
      updateCursorMetrics();
      syncScroll();
    });
  }

  function handleRedo(): void {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    redoStack = redoStack.slice(0, -1);
    undoStack = [...undoStack, code];
    lastRecordedCode = next;
    onChange(next);
    requestAnimationFrame(() => {
      if (!textareaEl) return;
      textareaEl.focus();
      updateCursorMetrics();
      syncScroll();
    });
  }

  function moveCursor(dir: 'left' | 'right' | 'up' | 'down'): void {
    if (!textareaEl) return;
    const pos = textareaEl.selectionStart;
    let targetPos = pos;

    if (dir === 'left') {
      targetPos = Math.max(0, pos - 1);
    } else if (dir === 'right') {
      targetPos = Math.min(code.length, pos + 1);
    } else {
      const lines = code.split('\n');
      const before = code.slice(0, pos);
      const lineIdx = before.split('\n').length - 1;
      const col = pos - (before.lastIndexOf('\n') + 1);

      if (dir === 'up' && lineIdx > 0) {
        let prevStart = 0;
        for (let i = 0; i < lineIdx - 1; i++) {
          prevStart += lines[i].length + 1;
        }
        targetPos = prevStart + Math.min(col, lines[lineIdx - 1].length);
      } else if (dir === 'down' && lineIdx < lines.length - 1) {
        let nextStart = 0;
        for (let i = 0; i <= lineIdx; i++) {
          nextStart += lines[i].length + 1;
        }
        targetPos = nextStart + Math.min(col, lines[lineIdx + 1].length);
      }
    }

    textareaEl.focus();
    textareaEl.setSelectionRange(targetPos, targetPos);
    updateCursorMetrics();
    syncScroll();
  }

  function handleSymbolKeyClick(key: SymbolKey): void {
    switch (key.action) {
      case 'insert':
        if (key.value !== undefined) insertPlainText(key.value);
        break;
      case 'pair':
        if (key.value !== undefined && key.closeValue !== undefined) {
          insertPairText(key.value, key.closeValue);
        }
        break;
      case 'undo':
        handleUndo();
        break;
      case 'redo':
        handleRedo();
        break;
      case 'nav':
        if (key.dir) moveCursor(key.dir);
        break;
      case 'auto':
        manualAutocomplete = !manualAutocomplete;
        dismissedPrefix = null;
        textareaEl?.focus();
        break;
    }
  }

  function handleInput(e: Event): void {
    const target = e.currentTarget as HTMLTextAreaElement;
    dismissedPrefix = null;
    onChange(target.value);
    caretIndex = target.selectionStart ?? 0;
    activeLine = target.value.slice(0, caretIndex).split('\n').length;
    syncScroll();
  }

  function handleKeydown(e: KeyboardEvent): void {
    if (autocompleteSuggestions.length > 0) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        selectedSuggestionIndex = (selectedSuggestionIndex + 1) % autocompleteSuggestions.length;
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        selectedSuggestionIndex =
          (selectedSuggestionIndex - 1 + autocompleteSuggestions.length) %
          autocompleteSuggestions.length;
        return;
      }
      if (e.key === 'Enter' || e.key === 'Tab') {
        e.preventDefault();
        applySuggestion(autocompleteSuggestions[selectedSuggestionIndex]);
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        manualAutocomplete = false;
        dismissedPrefix = currentWordPrefix;
        return;
      }
    }

    if ((e.ctrlKey || e.metaKey) && e.code === 'Space') {
      e.preventDefault();
      manualAutocomplete = true;
      dismissedPrefix = null;
      return;
    }

    if (e.key === 'Tab') {
      e.preventDefault();
      insertPlainText('    ');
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
        insertPlainText('\n' + baseIndent + extraIndent);
      }
    } else if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      onRunShortcut?.();
    }
  }
</script>

<section class="editor-pane">
  {#if activeError}
    <div class="error-banner" role="alert">
      <div class="error-banner-text">
        <span class="error-badge">Linea {activeError.line}</span>
        <span class="error-msg">{activeError.message}</span>
      </div>
      <div class="error-banner-actions">
        {#if onOpenGuideForError}
          <button type="button" class="btn-guide-link" onclick={onOpenGuideForError}>
            Ver solucion
          </button>
        {/if}
        {#if onDismissError}
          <button
            type="button"
            class="btn-dismiss"
            aria-label="Cerrar aviso de error"
            onclick={onDismissError}
          >
            ×
          </button>
        {/if}
      </div>
    </div>
  {/if}

  <div class="editor-container">
    <div bind:this={gutterEl} class="line-numbers" aria-hidden="true">
      {#each lineNumbersArray as num (num)}
        <div
          class="line-num"
          class:active={num === activeLine}
          class:error={activeError?.line === num}
        >
          {num}
        </div>
      {/each}
    </div>

    <textarea
      bind:this={textareaEl}
      class="code-editor"
      value={code}
      aria-label="Editor de codigo C++"
      spellcheck="false"
      autocomplete="off"
      autocorrect="off"
      autocapitalize="off"
      oninput={handleInput}
      onscroll={syncScroll}
      onkeydown={handleKeydown}
      onclick={updateCursorMetrics}
      onkeyup={updateCursorMetrics}
    ></textarea>

    {#if autocompleteSuggestions.length > 0}
      <div class="autocomplete-popover" role="listbox" aria-label="Sugerencias de autocompletado">
        <div class="autocomplete-header">
          <span>Autocompletado C++17</span>
          <span class="autocomplete-hint">Toca o presiona Tab</span>
        </div>
        {#each autocompleteSuggestions as item, idx (item.label + item.kind)}
          <button
            type="button"
            role="option"
            aria-selected={idx === selectedSuggestionIndex}
            class="autocomplete-item"
            class:selected={idx === selectedSuggestionIndex}
            onmousedown={(e) => {
              e.preventDefault();
              applySuggestion(item);
            }}
          >
            <span class="ac-main">
              <span class="ac-label">{item.label}</span>
              <span class="ac-kind kind-{item.kind}">{item.kind}</span>
            </span>
            <span class="ac-detail">{item.detail}</span>
          </button>
        {/each}
      </div>
    {/if}
  </div>

  <div class="symbol-dock" role="toolbar" aria-label="Teclado rapido de simbolos C++">
    <div class="symbol-row">
      {#each SYMBOL_ROW_1 as key (key.label)}
        <button
          type="button"
          class="sym-key"
          class:sym-accent={key.accent}
          aria-label={key.ariaLabel}
          disabled={(key.action === 'undo' && undoStack.length === 0) ||
            (key.action === 'redo' && redoStack.length === 0)}
          onmousedown={(e) => e.preventDefault()}
          onclick={() => handleSymbolKeyClick(key)}
        >
          {key.label}
        </button>
      {/each}
    </div>
    <div class="symbol-row">
      {#each SYMBOL_ROW_2 as key (key.label)}
        <button
          type="button"
          class="sym-key"
          aria-label={key.ariaLabel}
          onmousedown={(e) => e.preventDefault()}
          onclick={() => handleSymbolKeyClick(key)}
        >
          {key.label}
        </button>
      {/each}
    </div>
  </div>
</section>

<style>
  .editor-pane {
    --editor-font-size: 13.5px;
    --editor-line-height: 22px;
    --editor-pad-top: 12px;
    --editor-pad-bottom: 64px;

    display: flex;
    flex-direction: column;
    border-right: 1px solid var(--border-subtle);
    min-height: 0;
    height: 100%;
    background: var(--bg-canvas);
  }

  .error-banner {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 7px 10px;
    background: var(--red-soft);
    border-bottom: 1px solid rgba(220, 38, 38, 0.45);
    flex-shrink: 0;
  }

  .error-banner-text {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
    flex: 1;
  }

  .error-badge {
    font-family: var(--font-mono);
    font-size: 11px;
    font-weight: 700;
    padding: 2px 6px;
    border-radius: var(--radius-badge);
    background: var(--red);
    color: #ffffff;
    white-space: nowrap;
    flex-shrink: 0;
  }

  .error-msg {
    font-size: 12.5px;
    color: var(--text-primary);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .error-banner-actions {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-shrink: 0;
  }

  .btn-guide-link {
    background: var(--bg-elevated);
    border-color: rgba(248, 113, 113, 0.5);
    color: var(--red-text);
    font-size: 12px;
    font-weight: 600;
    padding: 4px 9px;
    min-height: 28px;
    white-space: nowrap;
  }

  .btn-dismiss {
    background: transparent;
    border-color: transparent;
    color: var(--text-secondary);
    padding: 2px 7px;
    min-height: 28px;
    font-size: 15px;
  }

  .editor-container {
    flex: 1;
    display: flex;
    position: relative;
    overflow: hidden;
    background: var(--bg-canvas);
    min-height: 0;
  }

  .line-numbers {
    width: 44px;
    padding-top: var(--editor-pad-top);
    padding-bottom: var(--editor-pad-bottom);
    background: var(--bg-surface);
    border-right: 1px solid var(--border-subtle);
    user-select: none;
    overflow: hidden;
    flex-shrink: 0;
  }

  .line-num {
    height: var(--editor-line-height);
    line-height: var(--editor-line-height);
    padding-right: 8px;
    text-align: right;
    font-family: var(--font-mono);
    font-size: var(--editor-font-size);
    font-variant-numeric: tabular-nums;
    color: var(--text-muted);
  }

  .line-num.active {
    color: var(--accent);
    font-weight: 700;
    background: rgba(56, 189, 248, 0.08);
  }

  .line-num.error {
    color: var(--red-text);
    font-weight: 700;
    background: var(--red-soft);
  }

  .code-editor {
    flex: 1;
    width: 100%;
    height: 100%;
    padding: var(--editor-pad-top) 12px var(--editor-pad-bottom) 12px;
    background: transparent;
    color: var(--text-primary);
    border: none;
    outline: none;
    resize: none;
    font-family: var(--font-mono);
    font-size: var(--editor-font-size);
    line-height: var(--editor-line-height);
    letter-spacing: 0;
    tab-size: 4;
    white-space: pre;
    overflow: auto;
    -webkit-overflow-scrolling: touch;
  }

  .code-editor:focus-visible {
    outline: none;
  }

  .autocomplete-popover {
    position: absolute;
    left: 48px;
    right: 12px;
    bottom: 8px;
    max-width: 460px;
    background: var(--bg-surface);
    border: 1px solid var(--border-strong);
    border-radius: var(--radius-panel);
    box-shadow: 0 12px 32px rgba(0, 0, 0, 0.55);
    z-index: 20;
    overflow: hidden;
  }

  .autocomplete-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 5px 10px;
    background: var(--bg-elevated);
    border-bottom: 1px solid var(--border-subtle);
    font-size: 11px;
    font-weight: 600;
    color: var(--text-secondary);
  }

  .autocomplete-hint {
    font-family: var(--font-mono);
    font-size: 10px;
    color: var(--text-muted);
  }

  .autocomplete-item {
    width: 100%;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 7px 10px;
    border: none;
    border-bottom: 1px solid var(--border-subtle);
    border-radius: 0;
    background: transparent;
    text-align: left;
    min-height: 34px;
  }

  .autocomplete-item:last-child {
    border-bottom: none;
  }

  .autocomplete-item.selected,
  .autocomplete-item:hover {
    background: var(--accent-soft);
  }

  .ac-main {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-shrink: 0;
  }

  .ac-label {
    font-family: var(--font-mono);
    font-size: 12.5px;
    font-weight: 700;
    color: var(--text-primary);
  }

  .ac-kind {
    font-family: var(--font-mono);
    font-size: 10px;
    padding: 1px 5px;
    border-radius: var(--radius-badge);
    border: 1px solid var(--border-strong);
    color: var(--text-secondary);
  }

  .ac-kind.kind-snippet {
    color: var(--amber-text);
    border-color: rgba(217, 119, 6, 0.45);
  }

  .ac-kind.kind-std {
    color: var(--accent);
    border-color: var(--accent-border);
  }

  .ac-kind.kind-local {
    color: var(--green-text);
    border-color: rgba(22, 163, 74, 0.45);
  }

  .ac-detail {
    font-size: 11.5px;
    color: var(--text-secondary);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .symbol-dock {
    display: flex;
    flex-direction: column;
    gap: 5px;
    padding: 6px 8px;
    background: var(--bg-surface);
    border-top: 1px solid var(--border-subtle);
    flex-shrink: 0;
  }

  .symbol-row {
    display: flex;
    overflow-x: auto;
    gap: 5px;
    -webkit-overflow-scrolling: touch;
    scrollbar-width: none;
  }

  .symbol-row::-webkit-scrollbar {
    display: none;
  }

  .sym-key {
    font-family: var(--font-mono);
    font-size: 13px;
    font-weight: 600;
    padding: 5px 10px;
    min-width: 38px;
    min-height: 34px;
    background: var(--bg-elevated);
    border: 1px solid var(--border-strong);
    color: var(--text-primary);
    flex-shrink: 0;
    display: inline-flex;
    align-items: center;
    justify-content: center;
  }

  .sym-key.sym-accent {
    background: var(--accent-soft);
    border-color: var(--accent-border);
    color: var(--accent);
  }

  @media (max-width: 860px) {
    .editor-pane {
      border-right: none;
    }

    .line-numbers {
      width: 36px;
    }

    .line-num {
      padding-right: 6px;
    }

    .code-editor {
      padding-left: 8px;
      padding-right: 8px;
    }

    .autocomplete-popover {
      left: 8px;
      right: 8px;
      max-width: none;
    }

    .sym-key {
      min-width: 40px;
      min-height: 36px;
      padding: 6px 11px;
      font-size: 13.5px;
    }
  }
</style>
