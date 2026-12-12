<script lang="ts">
  interface Props {
    open: boolean;
    existingNames: string[];
    onCreate: (fileName: string) => void;
    onClose: () => void;
  }

  let { open, existingNames, onCreate, onClose }: Props = $props();

  let rawName = $state<string>('');
  let validationError = $state<string>('');
  let inputEl = $state<HTMLInputElement | null>(null);

  $effect(() => {
    if (open) {
      rawName = '';
      validationError = '';
      requestAnimationFrame(() => {
        inputEl?.focus();
      });
    }
  });

  function handleSubmit(e: SubmitEvent): void {
    e.preventDefault();
    const trimmed = rawName.trim();
    if (!trimmed) {
      validationError = 'Escribe un nombre para el archivo.';
      return;
    }
    const cleanName = trimmed.endsWith('.cpp') ? trimmed : `${trimmed}.cpp`;
    if (existingNames.includes(cleanName)) {
      validationError = `Ya existe un archivo llamado ${cleanName}.`;
      return;
    }
    onCreate(cleanName);
    onClose();
  }
</script>

{#if open}
  <div class="modal-backdrop" role="presentation" onclick={onClose}>
    <div
      class="modal-card"
      role="dialog"
      aria-modal="true"
      aria-labelledby="new-file-title"
      tabindex="-1"
      onclick={(e) => e.stopPropagation()}
      onkeydown={(e) => {
        if (e.key === 'Escape') onClose();
      }}
    >
      <div class="modal-header">
        <h2 id="new-file-title">Nuevo archivo C++</h2>
        <button type="button" class="btn-close" aria-label="Cerrar" onclick={onClose}>×</button>
      </div>

      <form class="modal-form" onsubmit={handleSubmit}>
        <label class="field-label" for="new-file-input">Nombre del archivo (.cpp)</label>
        <input
          id="new-file-input"
          bind:this={inputEl}
          bind:value={rawName}
          type="text"
          placeholder="ejemplo: ejercicio_6.cpp"
          autocomplete="off"
        />
        <span class="helper-text">Se creara usando tu plantilla base guardada.</span>

        {#if validationError}
          <p class="error-text" role="alert">{validationError}</p>
        {/if}

        <div class="modal-footer">
          <button type="button" onclick={onClose}>Cancelar</button>
          <button type="submit" class="btn-primary">Crear archivo</button>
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
    max-width: 420px;
    background: var(--bg-surface);
    border: 1px solid var(--border-strong);
    border-radius: var(--radius-panel);
    box-shadow: 0 20px 48px rgba(0, 0, 0, 0.65);
    overflow: hidden;
  }

  .modal-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 12px 16px;
    border-bottom: 1px solid var(--border-subtle);
  }

  .modal-header h2 {
    font-size: 15px;
    font-weight: 700;
    color: var(--text-primary);
  }

  .btn-close {
    padding: 4px 10px;
    min-height: 30px;
  }

  .modal-form {
    padding: 14px 16px;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .field-label {
    font-size: 12.5px;
    font-weight: 600;
    color: var(--text-secondary);
  }

  input {
    width: 100%;
    font-family: var(--font-mono);
    background: var(--bg-inset);
    min-height: 40px;
  }

  .helper-text {
    font-size: 12px;
    color: var(--text-muted);
  }

  .error-text {
    font-size: 12px;
    color: var(--red-text);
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
