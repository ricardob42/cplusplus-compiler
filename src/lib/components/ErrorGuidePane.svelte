<script lang="ts">
  import { ERROR_GUIDE_ENTRIES, diagnoseError } from '../errorGuideData';
  import type { ActiveErrorInfo, ErrorCategory } from '../types';

  interface Props {
    activeError: ActiveErrorInfo | null;
    onJumpToLine: (line: number) => void;
    onLoadExampleCode: (code: string, title: string) => void;
  }

  let { activeError, onJumpToLine, onLoadExampleCode }: Props = $props();

  let selectedCategory = $state<'todos' | ErrorCategory>('todos');
  let searchQuery = $state<string>('');

  const CATEGORIES: ReadonlyArray<{ id: 'todos' | ErrorCategory; label: string }> = [
    { id: 'todos', label: 'Todos' },
    { id: 'sintaxis', label: 'Sintaxis' },
    { id: 'variables', label: 'Variables' },
    { id: 'arreglos', label: 'Arreglos' },
    { id: 'poo', label: 'POO' },
    { id: 'ejecucion', label: 'Ejecucion' }
  ];

  let matchedDiagnosis = $derived(diagnoseError(activeError));

  let filteredEntries = $derived.by(() => {
    const q = searchQuery.trim().toLowerCase();
    return ERROR_GUIDE_ENTRIES.filter((entry) => {
      const catOk = selectedCategory === 'todos' || entry.category === selectedCategory;
      if (!catOk) return false;
      if (!q) return true;
      return (
        entry.title.toLowerCase().includes(q) ||
        entry.typicalError.toLowerCase().includes(q) ||
        entry.cause.toLowerCase().includes(q)
      );
    });
  });
</script>

<section class="guide-pane" aria-label="Guia de solucion de errores C++">
  <div class="guide-header">
    <div>
      <h2 class="guide-title">Guia de Solucion de Errores C++</h2>
      <p class="guide-subtitle">Diagnostico rapido y ejemplos corregidos para compilacion y ejecucion.</p>
    </div>
  </div>

  <div class="guide-scroll">
    {#if activeError}
      <article class="diagnosis-card">
        <div class="diagnosis-top">
          <span class="diag-tag">
            {activeError.kind === 'compile' ? 'Error de compilacion' : 'Error en ejecucion'} - Linea {activeError.line}
          </span>
          <button
            type="button"
            class="btn-jump"
            onclick={() => onJumpToLine(activeError.line)}
          >
            Ir a linea {activeError.line}
          </button>
        </div>

        <p class="diag-raw">{activeError.message}</p>

        {#if matchedDiagnosis}
          <div class="diag-solution">
            <h3>{matchedDiagnosis.title}</h3>
            <p class="diag-cause">{matchedDiagnosis.cause}</p>
            <ol class="diag-steps">
              {#each matchedDiagnosis.solutionSteps as step (step)}
                <li>{step}</li>
              {/each}
            </ol>
          </div>
        {:else}
          <p class="diag-cause">
            Revisa la linea {activeError.line} y la linea anterior en busca de punto y coma faltante, llaves sin cerrar o variables sin declarar.
          </p>
        {/if}
      </article>
    {/if}

    <div class="filter-bar">
      <input
        type="search"
        class="search-input"
        placeholder="Buscar error (ej. punto y coma, rango, division, cin)..."
        bind:value={searchQuery}
      />
      <div class="category-pills" role="tablist" aria-label="Filtrar categoria de error">
        {#each CATEGORIES as cat (cat.id)}
          <button
            type="button"
            class="cat-pill"
            class:active={selectedCategory === cat.id}
            onclick={() => (selectedCategory = cat.id)}
          >
            {cat.label}
          </button>
        {/each}
      </div>
    </div>

    <div class="entries-list">
      {#each filteredEntries as entry (entry.id)}
        <article class="guide-card">
          <div class="card-head">
            <span class="cat-badge">{entry.category.toUpperCase()}</span>
            <h3>{entry.title}</h3>
          </div>

          <div class="typical-box">{entry.typicalError}</div>
          <p class="card-cause">{entry.cause}</p>

          <ol class="card-steps">
            {#each entry.solutionSteps as step (step)}
              <li>{step}</li>
            {/each}
          </ol>

          <div class="code-compare">
            <div class="code-box bad">
              <span class="code-label">Incorrecto</span>
              <pre>{entry.badCode}</pre>
            </div>
            <div class="code-box good">
              <span class="code-label">Correcto</span>
              <pre>{entry.fixedCode}</pre>
            </div>
          </div>

          <div class="card-actions">
            <button
              type="button"
              class="btn-try"
              onclick={() => onLoadExampleCode(entry.fixedCode, entry.id)}
            >
              Insertar ejemplo corregido en nuevo archivo
            </button>
          </div>
        </article>
      {/each}
    </div>
  </div>
</section>

<style>
  .guide-pane {
    display: flex;
    flex-direction: column;
    background: var(--bg-canvas);
    min-height: 0;
    height: 100%;
  }

  .guide-header {
    padding: 10px 12px;
    background: var(--bg-surface);
    border-bottom: 1px solid var(--border-subtle);
    flex-shrink: 0;
  }

  .guide-title {
    font-size: 13.5px;
    font-weight: 700;
    color: var(--text-primary);
  }

  .guide-subtitle {
    font-size: 12px;
    color: var(--text-secondary);
    margin-top: 2px;
  }

  .guide-scroll {
    flex: 1;
    overflow-y: auto;
    padding: 12px;
    display: flex;
    flex-direction: column;
    gap: 12px;
    -webkit-overflow-scrolling: touch;
  }

  .diagnosis-card {
    background: var(--red-soft);
    border: 1px solid rgba(220, 38, 38, 0.45);
    border-radius: var(--radius-panel);
    padding: 12px;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .diagnosis-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    flex-wrap: wrap;
  }

  .diag-tag {
    font-family: var(--font-mono);
    font-size: 11px;
    font-weight: 700;
    color: var(--red-text);
  }

  .btn-jump {
    background: var(--red);
    border-color: var(--red);
    color: #ffffff;
    font-size: 12px;
    font-weight: 600;
    padding: 4px 10px;
    min-height: 30px;
  }

  .diag-raw {
    font-family: var(--font-mono);
    font-size: 12.5px;
    color: var(--text-primary);
    background: var(--bg-inset);
    padding: 8px;
    border-radius: var(--radius-control);
    border: 1px solid var(--border-subtle);
  }

  .diag-solution h3 {
    font-size: 13.5px;
    color: var(--text-primary);
    margin-bottom: 4px;
  }

  .diag-cause {
    font-size: 12.5px;
    line-height: 1.5;
    color: var(--text-secondary);
  }

  .diag-steps,
  .card-steps {
    padding-left: 18px;
    display: flex;
    flex-direction: column;
    gap: 4px;
    font-size: 12.5px;
    line-height: 1.45;
    color: var(--text-primary);
  }

  .filter-bar {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .search-input {
    width: 100%;
    background: var(--bg-surface);
  }

  .category-pills {
    display: flex;
    overflow-x: auto;
    gap: 6px;
    scrollbar-width: none;
  }

  .category-pills::-webkit-scrollbar {
    display: none;
  }

  .cat-pill {
    font-size: 12px;
    padding: 4px 10px;
    min-height: 30px;
    background: var(--bg-surface);
    color: var(--text-secondary);
    white-space: nowrap;
    flex-shrink: 0;
  }

  .cat-pill.active {
    background: var(--accent-soft);
    border-color: var(--accent-border);
    color: var(--accent);
    font-weight: 600;
  }

  .entries-list {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .guide-card {
    background: var(--bg-surface);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-panel);
    padding: 12px;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .card-head {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
  }

  .cat-badge {
    font-family: var(--font-mono);
    font-size: 10px;
    font-weight: 700;
    padding: 2px 6px;
    border-radius: var(--radius-badge);
    background: var(--accent-soft);
    color: var(--accent);
  }

  .card-head h3 {
    font-size: 13.5px;
    font-weight: 700;
    color: var(--text-primary);
  }

  .typical-box {
    font-family: var(--font-mono);
    font-size: 11.5px;
    color: var(--amber-text);
    background: var(--bg-inset);
    border: 1px solid var(--border-subtle);
    padding: 6px 8px;
    border-radius: var(--radius-control);
  }

  .card-cause {
    font-size: 12.5px;
    line-height: 1.5;
    color: var(--text-secondary);
  }

  .code-compare {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
  }

  .code-box {
    background: var(--bg-inset);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-control);
    padding: 8px;
    overflow-x: auto;
  }

  .code-box.bad {
    border-left: 3px solid var(--red);
  }

  .code-box.good {
    border-left: 3px solid var(--green);
  }

  .code-label {
    display: block;
    font-size: 10.5px;
    font-weight: 700;
    margin-bottom: 4px;
    color: var(--text-secondary);
  }

  .code-box pre {
    font-family: var(--font-mono);
    font-size: 11.5px;
    line-height: 1.45;
    color: var(--text-primary);
  }

  .card-actions {
    display: flex;
    justify-content: flex-end;
  }

  .btn-try {
    font-size: 12px;
    padding: 5px 10px;
    min-height: 32px;
    background: var(--bg-elevated);
    color: var(--accent);
    border-color: var(--accent-border);
  }

  @media (max-width: 640px) {
    .code-compare {
      grid-template-columns: 1fr;
    }
  }
</style>
