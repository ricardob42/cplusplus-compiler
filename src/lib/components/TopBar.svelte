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
    onCreateFile: (name: string) => void;
    onDeleteFile: () => void;
    onSelectTemplate: (key: TemplateKey) => void;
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
    onCreateFile,
    onDeleteFile,
    onSelectTemplate,
    onRun,
    onStop,
    onApplyUpdate
  }: Props = $props();

  let selectedTemplate = $state<string>('');

  function handleNew(): void {
    const raw = prompt('Nombre del archivo (ejemplo: taller.cpp):');
    if (!raw) return;
    const trimmed = raw.trim();
    if (!trimmed) return;
    const clean = trimmed.endsWith('.cpp') ? trimmed : `${trimmed}.cpp`;
    onCreateFile(clean);
  }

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
  <div class="brand">
    <span class="badge-lang">C++17</span>
    <span class="badge-worker" title="Ejecución persistente en Web Worker">TS / WORKER</span>
    <select aria-label="Archivo activo" value={activeFile} onchange={handleFileChange}>
      {#each fileNames as name (name)}
        <option value={name}>{name}</option>
      {/each}
    </select>
    <button type="button" class="btn-icon" title="Nuevo archivo" onclick={handleNew}>+</button>
    <button
      type="button"
      class="btn-icon"
      title="Eliminar archivo"
      disabled={fileNames.length <= 1}
      onclick={onDeleteFile}
    >
      ×
    </button>
  </div>

  <div class="actions">
    {#if needRefresh}
      <button
        type="button"
        class="btn-update"
        title="Nueva versión disponible en caché"
        onclick={onApplyUpdate}
      >
        Actualizar SW
      </button>
    {/if}
    <span class="status-pill" class:online={isOnline} class:offline={!isOnline}>
      {isOnline ? (offlineReady ? 'CACHE LISTO' : 'ONLINE') : 'OFFLINE'}
    </span>
    <select aria-label="Plantillas" bind:value={selectedTemplate} onchange={handleTemplateChange}>
      <option value="">Plantillas...</option>
      <option value="hello">Hola Mundo + I/O</option>
      <option value="poo">POO: Clases y Encapsulamiento</option>
      <option value="vectors">Vectores y Algoritmos</option>
      <option value="pointers">Referencias y Punteros</option>
    </select>
    <button type="button" class="btn-run" disabled={isRunning} onclick={onRun}>
      Ejecutar
    </button>
    <button type="button" class="btn-stop" disabled={!isRunning} onclick={onStop}>
      Detener
    </button>
  </div>
</header>

<style>
  .topbar {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
    padding: 8px 12px;
    background: var(--bg-panel);
    border-bottom: 1px solid var(--border);
  }

  .brand,
  .actions {
    display: flex;
    align-items: center;
    gap: 6px;
  }

  .badge-lang {
    background: #1f6feb33;
    color: #58a6ff;
    border: 1px solid #388bfd66;
    padding: 3px 8px;
    border-radius: 4px;
    font-family: var(--font-mono);
    font-size: 12px;
    font-weight: 700;
  }

  .badge-worker {
    background: #8957e526;
    color: #bc8cff;
    border: 1px solid #8957e566;
    padding: 3px 6px;
    border-radius: 4px;
    font-family: var(--font-mono);
    font-size: 11px;
    font-weight: 600;
  }

  .btn-icon {
    padding: 4px 9px;
    font-weight: bold;
  }

  .btn-update {
    background: #1f6feb;
    border-color: #388bfd;
    color: #ffffff;
    font-weight: 600;
    font-size: 12px;
  }

  .btn-run {
    background: var(--green);
    border-color: var(--green);
    font-weight: 600;
    padding: 5px 14px;
  }

  .btn-run:hover:not(:disabled) {
    background: var(--green-hover);
  }

  .btn-stop {
    background: var(--red);
    border-color: var(--red);
    font-weight: 600;
  }

  .status-pill {
    font-family: var(--font-mono);
    font-size: 11px;
    padding: 3px 7px;
    border-radius: 4px;
    border: 1px solid var(--border);
  }

  .status-pill.offline {
    color: var(--amber);
    border-color: var(--amber);
  }

  .status-pill.online {
    color: #3fb950;
    border-color: #238636;
  }
</style>
