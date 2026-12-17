<script>
  // Exportar e importar el progreso en un archivo JSON (D-025).
  // Todo pasa en el navegador: el archivo se arma y se lee acá, sin subirlo a ningún lado.
  import { armarArchivo, leerArchivo, progresoCompartido } from '../lib/progreso.js';

  // Un progreso real pesa unos pocos KB; un archivo enorme no es nuestro.
  const TAMANO_MAXIMO = 5 * 1024 * 1024;

  let mensajeExportar = $state('');
  let leido = $state(null);    // resultado de leerArchivo, esperando confirmación
  let nombreArchivo = $state('');
  let mensajeImportar = $state('');
  let error = $state('');
  let ocupado = $state(false);
  let selector = $state();

  const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
  const describir = ({ temas, ejercicios }) =>
    `${plural(temas.length, 'tema', 'temas')} y ${plural(ejercicios.length, 'ejercicio', 'ejercicios')}`;

  async function exportar() {
    ocupado = true;
    error = '';
    mensajeExportar = '';
    try {
      const almacen = await progresoCompartido();
      const ahora = new Date().toISOString();
      const archivo = armarArchivo(await almacen.exportarTodo(), ahora);
      const blob = new Blob([JSON.stringify(archivo, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const enlace = document.createElement('a');
      enlace.href = url;
      enlace.download = `lcvtacode-progreso-${ahora.slice(0, 10)}.json`;
      enlace.click();
      // Se libera después: algunos navegadores todavía están leyendo el blob.
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      mensajeExportar = archivo.temas.length + archivo.ejercicios.length === 0
        ? 'Se descargó el archivo, pero todavía no tenías progreso guardado.'
        : `Se descargó el archivo con ${describir(archivo)}.`;
    } catch (e) {
      console.error(e);
      error = 'No se pudo leer el progreso de este navegador.';
    } finally {
      ocupado = false;
    }
  }

  function cancelar() {
    leido = null;
    nombreArchivo = '';
    if (selector) selector.value = '';
  }

  // Lee el archivo elegido y muestra qué trae, sin guardar nada todavía.
  async function alElegir(evento) {
    const archivo = evento.currentTarget.files?.[0];
    error = '';
    mensajeImportar = '';
    leido = null;
    if (!archivo) return;
    if (archivo.size > TAMANO_MAXIMO) {
      error = 'El archivo es demasiado grande para ser un progreso de LcvtaCode.';
      cancelar();
      return;
    }
    let datos;
    try {
      datos = JSON.parse(await archivo.text());
    } catch {
      error = 'El archivo no se pudo leer: no es un JSON válido.';
      cancelar();
      return;
    }
    try {
      leido = leerArchivo(datos);
      nombreArchivo = archivo.name;
    } catch (e) {
      error = e.message;
      cancelar();
    }
  }

  async function importar() {
    if (!leido) return;
    ocupado = true;
    error = '';
    try {
      const almacen = await progresoCompartido();
      // Copia simple: IndexedDB no sabe copiar el estado de Svelte (E-011).
      const { cambiados } = await almacen.importar($state.snapshot(leido));
      mensajeImportar = cambiados === 0
        ? 'Listo. No había nada nuevo: tu progreso ya tenía todo lo del archivo.'
        : `Listo: se actualizaron ${plural(cambiados, 'registro', 'registros')}. Lo vas a ver en el mapa y en cada tema.`;
      cancelar();
    } catch (e) {
      console.error(e);
      error = 'No se pudo guardar el progreso en este navegador. No se cambió nada.';
    } finally {
      ocupado = false;
    }
  }
</script>

<div class="archivo-progreso not-content">
  <section>
    <h2>Descargar una copia</h2>
    <p>
      Guarda en un archivo los estados de los temas y tus ejercicios (intentos y última respuesta).
    </p>
    <div class="barra">
      <button onclick={exportar} disabled={ocupado}>Descargar mi progreso</button>
      {#if mensajeExportar}<span class="ok" role="status">{mensajeExportar}</span>{/if}
    </div>
  </section>

  <section>
    <h2>Cargar una copia</h2>
    <p>
      Se combina con lo que ya tenés: nada se borra. Si un ejercicio está resuelto en alguno de los
      dos, queda resuelto; de cada tema queda el estado marcado más recientemente.
    </p>
    <label class="elegir">
      <span>Elegí el archivo <code>.json</code> que descargaste:</span>
      <input
        bind:this={selector}
        type="file"
        accept=".json,application/json"
        onchange={alElegir}
        disabled={ocupado}
      />
    </label>

    {#if leido}
      <div class="confirmar" role="status">
        <p>
          <strong>{nombreArchivo}</strong> trae {describir(leido)}.
          {#if leido.ignorados > 0}
            {plural(leido.ignorados, 'registro roto se va a ignorar', 'registros rotos se van a ignorar')}.
          {/if}
        </p>
        <div class="barra">
          <button onclick={importar} disabled={ocupado}>Importar</button>
          <button class="secundario" onclick={cancelar} disabled={ocupado}>Cancelar</button>
        </div>
      </div>
    {/if}
    {#if mensajeImportar}<p class="ok" role="status">{mensajeImportar}</p>{/if}
  </section>

  {#if error}<p class="error" role="alert">{error}</p>{/if}
</div>

<style>
  .archivo-progreso {
    display: flex;
    flex-direction: column;
    gap: 1.5rem;
  }
  section {
    display: flex;
    flex-direction: column;
    gap: 0.6rem;
  }
  h2 {
    margin: 0;
    font-size: var(--sl-text-h3);
  }
  p {
    margin: 0;
  }
  .barra {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem 0.75rem;
  }
  .elegir {
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
    font-size: 0.9rem;
  }
  .confirmar {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    padding: 0.75rem;
    border: 1px solid var(--sl-color-gray-5);
    border-radius: 0.5rem;
  }
  button {
    align-self: flex-start;
    font: inherit;
    font-size: 0.875rem;
    font-weight: 600;
    padding: 0.3rem 0.9rem;
    border-radius: 0.375rem;
    border: none;
    cursor: pointer;
    background: var(--sl-color-accent-high);
    color: var(--sl-color-text-invert);
  }
  button.secundario {
    background: var(--sl-color-gray-5);
    color: var(--sl-color-white);
  }
  button:disabled {
    opacity: 0.6;
    cursor: progress;
  }
  .ok {
    font-size: 0.9rem;
    color: var(--sl-color-green-high);
  }
  .error {
    color: var(--sl-color-red-high);
  }
</style>
