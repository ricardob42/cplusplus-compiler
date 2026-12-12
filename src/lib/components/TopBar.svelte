<script lang="ts">
  import type { TemplateKey } from '../types';

  interface Props {
    fileNames: string[];
    activeFile: string;
    isOnline: boolean;
    isRunning: boolean;
    needRefresh: boolean;
    offlineReady: boolean;
    onSelectFile: (name: string) => void;
    onOpenNewFileModal: () => void;
    onDeleteFile: () => void;
    onSelectTemplate: (key: TemplateKey) => void;
    onOpenTemplateModal: () => void;
    onExportCpp: () => void;
    onRun: () => void;
    onStop: () => void;
    onApplyUpdate: () => void;
  }

  let {
    fileNames,
    activeFile,
    isOnline,
    isRunning,
    needRefresh,
    offlineReady,
    onSelectFile,
    onOpenNewFileModal,
    onDeleteFile,
    onSelectTemplate,
    onOpenTemplateModal,
    onExportCpp,
    onRun,
    onStop,
    onApplyUpdate
  }: Props = $props();

  let selectedTemplate = $state<string>('');

  function handleTemplateChange(e: Event): void {
    const target = e.currentTarget as HTMLSelectElement;
    const val = target.value as TemplateKey | '';
    if (!val) return;
    onSelectTemplate(val);
    selectedTemplate = '';
  }

  function handleFileChange(e: Event): void {
    const target = e.currentTarget as HTMLSelectElement;
    onSelectFile(target.value);
  }
</script>

<header class="topbar">
  <div class="row-primary">
    <div class="brand-cluster">
      <div class="brand-logo" aria-hidden="true">C++</div>
      <span class="brand-title">C++ Studio</span>
      <span class="badge-chip badge-lang">C++17</span>
      <span class="badge-chip badge-worker" title="Compilacion en Web Worker">WORKER</span>
      <span class="status-pill" class:online={isOnline} class:offline={!isOnline}>
        {isOnline ? (offlineReady ? 'CACHE' : 'ONLINE') : 'OFFLINE'}
      </span>
    </div>

    <div class="exec-cluster">
      {#if needRefresh}
        <button
          type="button"
          class="btn-update"
          title="Nueva version disponible en cache"
          onclick={onApplyUpdate}
        >
          Actualizar
        </button>
      {/if}
      <button type="button" class="btn-run" disabled={isRunning} onclick={onRun}>
        Ejecutar
      </button>
      <button type="button" class="btn-stop" disabled={!isRunning} onclick={onStop}>
        Detener
      </button>
    </div>
  </div>

  <div class="row-secondary">
    <div class="file-group">
      <select class="select-file" aria-label="Archivo activo" value={activeFile} onchange={handleFileChange}>
        {#each fileNames as name (name)}
          <option value={name}>{name}</option>
        {/each}
      </select>
      <button
        type="button"
        class="btn-icon"
        title="Crear nuevo archivo .cpp"
        aria-label="Crear nuevo archivo"
        onclick={onOpenNewFileModal}
      >
        +
      </button>
      <button
        type="button"
        class="btn-icon"
        title="Eliminar archivo activo"
        aria-label="Eliminar archivo activo"
        disabled={fileNames.length <= 1}
        onclick={onDeleteFile}
      >
        ×
      </button>
    </div>

    <div class="tools-group">
      <select
        class="select-template"
        aria-label="Cargar plantilla en el archivo actual"
        bind:value={selectedTemplate}
        onchange={handleTemplateChange}
      >
        <option value="">Plantillas...</option>
        <option value="custom">Mi Plantilla Base</option>
        <option value="hello">Hola Mundo + I/O</option>
        <option value="poo">POO: Clases</option>
        <option value="vectors">Vectores y Sort</option>
        <option value="pointers">Punteros y Ref</option>
      </select>

      <button
        type="button"
        class="btn-secondary"
        title="Editar la plantilla base para nuevos archivos"
        onclick={onOpenTemplateModal}
      >
        Editar Plantilla
      </button>

      <button
        type="button"
        class="btn-export"
        title="Descargar el archivo activo como .cpp"
        onclick={onExportCpp}
      >
        Exportar .cpp
      </button>
    </div>
  </div>
</header>

<style>
  .topbar {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: center;
    gap: 8px 12px;
    padding: 8px 12px;
    background: var(--bg-surface);
    border-bottom: 1px solid var(--border-subtle);
    flex-shrink: 0;
  }

  .row-primary,
  .row-secondary,
  .brand-cluster,
  .exec-cluster,
  .file-group,
  .tools-group {
    display: flex;
    align-items: center;
    gap: 6px;
  }

  .brand-logo {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    padding: 3px 6px;
    border-radius: var(--radius-badge);
    background: var(--accent);
    color: #080c14;
    font-family: var(--font-mono);
    font-size: 11px;
    font-weight: 800;
    letter-spacing: -0.03em;
    flex-shrink: 0;
  }

  .brand-title {
    font-size: 14px;
    font-weight: 700;
    letter-spacing: -0.02em;
    color: var(--text-primary);
    white-space: nowrap;
  }

  .badge-chip {
    padding: 3px 6px;
    border-radius: var(--radius-badge);
    font-family: var(--font-mono);
    font-size: 10.5px;
    font-weight: 700;
    white-space: nowrap;
  }

  .badge-lang {
    background: var(--accent-soft);
    color: var(--accent);
    border: 1px solid var(--accent-border);
  }

  .badge-worker {
    background: rgba(148, 163, 184, 0.12);
    color: var(--text-secondary);
    border: 1px solid var(--border-strong);
  }

  .status-pill {
    font-family: var(--font-mono);
    font-size: 10.5px;
    font-weight: 700;
    padding: 3px 7px;
    border-radius: var(--radius-badge);
    border: 1px solid var(--border-strong);
    white-space: nowrap;
  }

  .status-pill.offline {
    background: var(--amber-soft);
    color: var(--amber-text);
    border-color: rgba(217, 119, 6, 0.45);
  }

  .status-pill.online {
    background: var(--green-soft);
    color: var(--green-text);
    border-color: rgba(22, 163, 74, 0.45);
  }

  .btn-run {
    background: var(--green);
    border-color: var(--green);
    color: #ffffff;
    font-weight: 600;
    padding: 6px 14px;
    white-space: nowrap;
  }

  .btn-run:hover:not(:disabled) {
    background: var(--green-hover);
    border-color: var(--green-hover);
  }

  .btn-stop {
    background: var(--red);
    border-color: var(--red);
    color: #ffffff;
    font-weight: 600;
    padding: 6px 12px;
    white-space: nowrap;
  }

  .btn-stop:hover:not(:disabled) {
    background: var(--red-hover);
    border-color: var(--red-hover);
  }

  .btn-update {
    background: var(--accent-strong);
    border-color: var(--accent);
    color: #ffffff;
    font-weight: 600;
    font-size: 12px;
    white-space: nowrap;
  }

  .btn-icon {
    min-width: 34px;
    padding: 6px 9px;
    font-weight: 700;
    flex-shrink: 0;
  }

  .btn-secondary {
    background: var(--bg-elevated);
    color: var(--text-primary);
    white-space: nowrap;
    font-size: 12.5px;
  }

  .btn-export {
    background: var(--accent-soft);
    border-color: var(--accent-border);
    color: var(--accent);
    font-weight: 600;
    white-space: nowrap;
    font-size: 12.5px;
  }

  .btn-export:hover:not(:disabled) {
    background: rgba(56, 189, 248, 0.22);
  }

  @media (max-width: 860px) {
    .topbar {
      flex-direction: column;
      align-items: stretch;
      padding: 6px 8px;
      gap: 6px;
    }

    .row-primary {
      justify-content: space-between;
      width: 100%;
    }

    .row-secondary {
      justify-content: space-between;
      width: 100%;
      overflow-x: auto;
      scrollbar-width: none;
    }

    .row-secondary::-webkit-scrollbar {
      display: none;
    }

    .file-group {
      flex: 1;
      min-width: 130px;
    }

    .select-file {
      flex: 1;
      min-width: 92px;
    }

    .select-template {
      max-width: 118px;
    }

    .btn-icon {
      min-width: 36px;
    }
  }

  @media (max-width: 480px) {
    .badge-worker,
    .brand-title {
      display: none;
    }

    .btn-run,
    .btn-stop {
      padding: 6px 10px;
      font-size: 13px;
    }

    .btn-secondary,
    .btn-export {
      padding: 6px 9px;
      font-size: 12px;
    }
  }
</style>
