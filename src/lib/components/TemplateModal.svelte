<script lang="ts">
  import { DEFAULT_NEW_FILE_TEMPLATE, PRESET_TEMPLATES } from '../templates';

  interface Props {
    open: boolean;
    templateCode: string;
    onSave: (nextTemplate: string) => void;
    onClose: () => void;
  }

  let { open, templateCode, onSave, onClose }: Props = $props();

  // svelte-ignore state_referenced_locally
  let draft = $state<string>(templateCode);

  $effect(() => {
    if (open) {
      draft = templateCode;
    }
  });

  function handleSave(e: SubmitEvent): void {
    e.preventDefault();
    onSave(draft);
    onClose();
  }
</script>

{#if open}
  <div class="modal-backdrop" role="presentation" onclick={onClose}>
    <div
      class="modal-card"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tpl-modal-title"
      tabindex="-1"
      onclick={(e) => e.stopPropagation()}
      onkeydown={(e) => {
        if (e.key === 'Escape') onClose();
      }}
    >
      <div class="modal-header">
        <div>
          <h2 id="tpl-modal-title">Editar Plantilla de Nuevo Archivo</h2>
          <p class="modal-desc">Este codigo se cargara automaticamente cada vez que presiones el boton +.</p>
        </div>
        <button type="button" class="btn-close" aria-label="Cerrar ventana" onclick={onClose}>
          ×
        </button>
      </div>

      <div class="preset-strip">
        <span>Cargar base rapida:</span>
        <button type="button" class="btn-chip" onclick={() => (draft = DEFAULT_NEW_FILE_TEMPLATE)}>
          Por defecto
        </button>
        <button type="button" class="btn-chip" onclick={() => (draft = PRESET_TEMPLATES.hello)}>
          Hola Mundo + cin
        </button>
        <button type="button" class="btn-chip" onclick={() => (draft = PRESET_TEMPLATES.poo)}>
          Clase POO
        </button>
        <button type="button" class="btn-chip" onclick={() => (draft = PRESET_TEMPLATES.vectors)}>
          Vector + Sort
        </button>
      </div>

      <form class="modal-form" onsubmit={handleSave}>
        <label class="field-label" for="template-editor-area">Codigo fuente de la plantilla (.cpp)</label>
        <textarea
          id="template-editor-area"
          class="template-textarea"
          bind:value={draft}
          rows="12"
          spellcheck="false"
        ></textarea>

        <div class="modal-footer">
          <button type="button" onclick={onClose}>Cancelar</button>
          <button type="submit" class="btn-primary">Guardar Plantilla</button>
        </div>
      </form>
    </div>
  </div>
{/if}

<style>
  .modal-backdrop {
    position: fixed;
    inset: 0;
    background: rgba(8, 12, 20, 0.78);
    backdrop-filter: blur(4px);
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 16px;
    z-index: 50;
  }

  .modal-card {
    width: 100%;
    max-width: 620px;
    max-height: 90dvh;
    display: flex;
    flex-direction: column;
    background: var(--bg-surface);
    border: 1px solid var(--border-strong);
    border-radius: var(--radius-panel);
    box-shadow: 0 20px 48px rgba(0, 0, 0, 0.65);
    overflow: hidden;
  }

  .modal-header {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 12px;
    padding: 14px 16px;
    border-bottom: 1px solid var(--border-subtle);
  }

  .modal-header h2 {
    font-size: 15px;
    font-weight: 700;
    color: var(--text-primary);
  }

  .modal-desc {
    font-size: 12.5px;
    color: var(--text-secondary);
    margin-top: 3px;
  }

  .btn-close {
    padding: 4px 10px;
    min-height: 32px;
    font-size: 16px;
  }

  .preset-strip {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 6px;
    padding: 10px 16px;
    background: var(--bg-elevated);
    border-bottom: 1px solid var(--border-subtle);
    font-size: 12px;
    color: var(--text-secondary);
  }

  .btn-chip {
    font-size: 11.5px;
    padding: 4px 9px;
    min-height: 28px;
    background: var(--bg-surface);
  }

  .modal-form {
    padding: 14px 16px;
    display: flex;
    flex-direction: column;
    gap: 8px;
    overflow-y: auto;
  }

  .field-label {
    font-size: 12px;
    font-weight: 600;
    color: var(--text-secondary);
  }

  .template-textarea {
    width: 100%;
    min-height: 220px;
    padding: 12px;
    background: var(--bg-inset);
    border: 1px solid var(--border-strong);
    border-radius: var(--radius-control);
    font-family: var(--font-mono);
    font-size: 13px;
    line-height: 1.5;
    resize: vertical;
  }

  .modal-footer {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
    margin-top: 6px;
  }

  .btn-primary {
    background: var(--accent);
    border-color: var(--accent);
    color: #080c14;
    font-weight: 700;
  }
</style>
