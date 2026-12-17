<script>
  // Un ejercicio que se resuelve y se corrige en el navegador (D-022).
  // - predecir: se escribe la salida y se compara con salida_esperada.
  // - completar, bug, implementar y traducir: se edita el código y se corren las pruebas.
  // El código de solo lectura (el programa de predecir, el origen de traducir) llega
  // ya resaltado por Astro en `children`. Las pistas y la solución se piden al
  // usarlas (D-023). Cada intento se guarda en IndexedDB y, al volver, se cargan la
  // última respuesta y si ya estaba resuelto (D-024).
  import { onMount, onDestroy } from 'svelte';
  import { crearEditorPython } from '../lib/editor.js';
  import { probarCodigo } from '../lib/ejecutar-codigo.js';
  import { pedirAyuda } from '../lib/ayuda.js';
  import { EVENTO_INTENTO, progresoCompartido } from '../lib/progreso.js';
  import {
    compararSalida,
    contarHuecos,
    describirDiferencia,
    describirPrueba,
    puedeVerSolucion,
    resumirPruebas,
  } from '../lib/correccion.js';

  let { ejercicio, children } = $props();

  const NOMBRES = { python: 'Python', javascript: 'JavaScript', c: 'C' };
  const conPruebas = ejercicio.tipo !== 'predecir';
  // Por ahora el corrector solo ejecuta Python (D-022).
  const corregible = !conPruebas || ejercicio.lenguaje === 'python';
  const codigoInicial = ejercicio.tipo === 'traducir'
    ? `# Escribí acá la versión en ${NOMBRES[ejercicio.lenguaje] ?? ejercicio.lenguaje}\n`
    : (ejercicio.codigo_inicial ?? '').trimEnd() + '\n';

  let contenedor = $state();
  let editor = null;
  let respuesta = $state('');

  // Estado visible: 'inactivo' | 'cargando' | 'probando'
  let estado = $state('inactivo');
  // Resultado de la última corrección:
  // { tipo: 'aviso' | 'bien' | 'mal', titulo, detalle?, pruebas? }
  let resultado = $state(null);
  let impreso = $state(''); // lo que imprimió el código del usuario al probarlo

  // Ayuda (D-023): pistas de a una y, al final, la solución.
  const totalPistas = ejercicio.total_pistas ?? 0;
  let intentos = $state(0);
  let resuelto = $state(false);
  let pistas = $state([]);         // las que ya se mostraron
  let solucion = $state(null);     // texto de la solución, cuando se muestra
  let confirmando = $state(false); // primer clic en "Ver la solución"
  let cargandoAyuda = $state(false);
  let errorAyuda = $state('');
  // Progreso guardado (D-024).
  let recuperada = $state(false); // se cargó la última respuesta guardada
  let avisoGuardado = $state('');
  let solucionDisponible = $derived(
    puedeVerSolucion({ pistasVistas: pistas.length, totalPistas, intentos, resuelto }),
  );

  async function traerAyuda() {
    cargandoAyuda = true;
    errorAyuda = '';
    try {
      const ayuda = await pedirAyuda(ejercicio.url_ayuda);
      return ayuda[ejercicio.id] ?? { pistas: [], solucion: '' };
    } catch {
      errorAyuda = 'No se pudo cargar la ayuda. Revisá la conexión e intentá de nuevo.';
      return null;
    } finally {
      cargandoAyuda = false;
    }
  }

  async function verPista() {
    const ayuda = await traerAyuda();
    if (ayuda && pistas.length < ayuda.pistas.length) pistas = ayuda.pistas.slice(0, pistas.length + 1);
  }

  async function verSolucion() {
    if (!confirmando) {
      confirmando = true;
      return;
    }
    const ayuda = await traerAyuda();
    if (ayuda) solucion = ayuda.solucion.trimEnd();
    confirmando = false;
  }

  // Cuenta un intento real (no los avisos, como "queda un hueco") y si se resolvió.
  // `probada` es la respuesta o el código que se corrigió.
  function registrar(nuevo, probada) {
    resultado = nuevo;
    if (nuevo.tipo === 'aviso') return;
    intentos += 1;
    if (nuevo.tipo === 'bien') resuelto = true;
    guardarIntento(nuevo.tipo === 'bien', probada);
  }

  async function guardarIntento(correcto, probada) {
    try {
      const almacen = await progresoCompartido();
      const guardado = await almacen.guardarIntento({
        id: ejercicio.id,
        tema: ejercicio.tema,
        correcto,
        respuesta: probada,
      });
      avisoGuardado = '';
      window.dispatchEvent(new CustomEvent(EVENTO_INTENTO, { detail: guardado }));
    } catch (error) {
      console.error(error);
      avisoGuardado = 'No se pudo guardar tu progreso en este navegador.';
    }
  }

  // Trae lo guardado de este ejercicio. Solo reemplaza la respuesta si todavía
  // no se escribió nada: si la persona ya empezó a tipear, gana lo que tipeó.
  async function cargarGuardado() {
    let registro;
    try {
      const almacen = await progresoCompartido();
      registro = (await almacen.leerEjercicios(ejercicio.tema)).get(ejercicio.id);
    } catch {
      avisoGuardado = 'Este navegador no deja guardar el progreso: se pierde al cerrar la página.';
      return;
    }
    if (!registro) return;
    intentos = Math.max(intentos, registro.intentos);
    resuelto ||= registro.resuelto;
    if (registro.respuesta === null) return;
    if (editor && editor.state.doc.toString() === codigoInicial) {
      editor.dispatch({ changes: { from: 0, to: editor.state.doc.length, insert: registro.respuesta } });
      recuperada = true;
    } else if (!conPruebas && respuesta === '') {
      respuesta = registro.respuesta;
      recuperada = true;
    }
  }

  onMount(() => {
    if (conPruebas && corregible) {
      editor = crearEditorPython({
        contenedor,
        codigo: codigoInicial,
        alEjecutar: () => corregir(),
        etiqueta: `Tu código en ${NOMBRES[ejercicio.lenguaje] ?? ejercicio.lenguaje}`,
      });
    }
    if (corregible) cargarGuardado();
  });

  onDestroy(() => editor?.destroy());

  function reiniciar() {
    editor?.dispatch({ changes: { from: 0, to: editor.state.doc.length, insert: codigoInicial } });
    resultado = null;
    impreso = '';
    recuperada = false;
  }

  async function corregir() {
    if (estado !== 'inactivo') return;

    if (!conPruebas) {
      if (respuesta.trim() === '') {
        resultado = { tipo: 'aviso', titulo: 'Escribí primero qué creés que imprime el programa.' };
        return;
      }
      const comparacion = compararSalida(respuesta, ejercicio.salida_esperada);
      registrar(
        comparacion.correcto
          ? { tipo: 'bien', titulo: '¡Correcto! Eso es exactamente lo que imprime.' }
          : { tipo: 'mal', titulo: 'Todavía no.', detalle: describirDiferencia(comparacion) },
        respuesta,
      );
      return;
    }

    const codigo = editor.state.doc.toString();
    const huecos = contarHuecos(codigo);
    if (ejercicio.tipo === 'completar' && huecos > 0) {
      resultado = {
        tipo: 'aviso',
        titulo: huecos === 1 ? 'Todavía queda 1 hueco (___) por completar.' : `Todavía quedan ${huecos} huecos (___) por completar.`,
      };
      return;
    }

    estado = 'probando';
    resultado = null;
    impreso = '';
    try {
      // Copia simple de las pruebas: los datos de las props no siempre se pueden
      // mandar al worker tal cual (DataCloneError).
      const pruebas = JSON.parse(JSON.stringify(ejercicio.pruebas));
      const datos = await probarCodigo(codigo, ejercicio.funcion, pruebas, {
        alEstado: (nuevo) => { estado = nuevo === 'cargando' ? 'cargando' : 'probando'; },
        alSalida: (partes) => {
          // Los avisos propios (corte por tiempo) ya se muestran en el resultado.
          const texto = partes.filter((p) => !p.sistema).map((p) => p.texto).join('');
          impreso = (impreso + texto).slice(-5000);
        },
      });
      registrar(interpretar(datos), codigo);
    } catch (error) {
      console.error(error);
      resultado = { tipo: 'mal', titulo: 'No se pudo probar el código. Recargá la página e intentá de nuevo.' };
    } finally {
      estado = 'inactivo';
    }
  }

  // Convierte lo que devolvió el worker en lo que se muestra.
  function interpretar(datos) {
    if (datos.cortado) {
      return { tipo: 'mal', titulo: 'Se cortó: tardó más de 5 s.', detalle: '¿Hay un bucle que nunca termina?' };
    }
    if (datos.falta_funcion) {
      return {
        tipo: 'mal',
        titulo: `No encontré la función ${ejercicio.funcion}.`,
        detalle: ejercicio.tipo === 'traducir'
          ? `Escribí una función llamada ${ejercicio.funcion}: las pruebas la llaman con ese nombre.`
          : '¿Le cambiaste el nombre o la borraste? Las pruebas la llaman con ese nombre.',
      };
    }
    if (datos.error) {
      return { tipo: 'mal', titulo: 'Tu código tiene un error antes de llegar a las pruebas.', detalle: datos.error };
    }
    const pruebas = datos.pruebas.map((p) => ({ ok: !!p.ok, texto: describirPrueba(p) }));
    return {
      tipo: pruebas.every((p) => p.ok) ? 'bien' : 'mal',
      titulo: resumirPruebas(datos.pruebas),
      pruebas,
    };
  }
</script>

<div class="ejercicio not-content" data-pagefind-ignore>
  {#if children}
    <!-- El bloque ya trae como título el lenguaje (por ejemplo, el de origen en traducir). -->
    <div class="lectura">
      {@render children()}
    </div>
  {/if}

  {#if !corregible}
    <p class="aviso">Este ejercicio todavía no se puede corregir en el navegador.</p>
  {:else if !conPruebas}
    <label class="respuesta">
      <span>¿Qué imprime? Escribí la salida, una línea por cada <code>print</code>:</span>
      <textarea bind:value={respuesta} rows="4" spellcheck="false" autocomplete="off"></textarea>
    </label>
  {:else}
    {#if ejercicio.tipo === 'traducir'}
      <p class="rotulo">Tu versión en {NOMBRES[ejercicio.lenguaje] ?? ejercicio.lenguaje}:</p>
    {/if}
    <div class="editor" bind:this={contenedor}></div>
  {/if}

  {#if corregible}
    <div class="barra">
      <button class="comprobar" onclick={corregir} disabled={estado !== 'inactivo'} title={conPruebas ? 'Ctrl+Enter' : undefined}>
        {conPruebas ? '▶︎ Probar' : 'Comprobar'}
      </button>
      {#if conPruebas}
        <button class="secundario" onclick={reiniciar} disabled={estado !== 'inactivo'}>Reiniciar</button>
      {/if}
      <span class="estado">
        {#if estado === 'cargando'}Cargando Python (solo la primera vez)…{/if}
        {#if estado === 'probando'}Probando…{/if}
      </span>
      {#if conPruebas}
        <!-- Tab indenta dentro del editor: hay que decir cómo salir (BUG-030, WCAG 2.1.2). -->
        <span class="atajos">Ctrl+Enter prueba · Tab indenta · Esc y Tab sale</span>
      {/if}
    </div>

    {#if resuelto || intentos > 0 || recuperada || avisoGuardado}
      <p class="guardado" role="status">
        {#if resuelto}<span class="hecho">✓ Resuelto</span>{/if}
        {#if intentos > 0}<span>{intentos === 1 ? '1 intento' : `${intentos} intentos`}</span>{/if}
        {#if recuperada}<span>Se cargó tu última respuesta{conPruebas ? ' (Reiniciar vuelve al código inicial)' : ''}.</span>{/if}
        {#if avisoGuardado}<span class="error-ayuda">{avisoGuardado}</span>{/if}
      </p>
    {/if}

    <div class="resultado" aria-live="polite">
      {#if resultado}
        <p class="titulo {resultado.tipo}">
          {resultado.tipo === 'bien' ? '✓' : resultado.tipo === 'mal' ? '✗' : 'ℹ'}
          {resultado.titulo}
        </p>
        {#if resultado.detalle}<p class="detalle">{resultado.detalle}</p>{/if}
        {#if resultado.pruebas}
          <ul class="pruebas">
            {#each resultado.pruebas as prueba}
              <li class:ok={prueba.ok}><span aria-hidden="true">{prueba.ok ? '✓' : '✗'}</span> <code>{prueba.texto}</code></li>
            {/each}
          </ul>
        {/if}
      {/if}
      {#if impreso.trim()}
        <details class="impreso">
          <summary>Lo que imprimió tu código</summary>
          <pre>{impreso}</pre>
        </details>
      {/if}
    </div>
  {/if}

  {#if totalPistas > 0 || corregible}
    <div class="ayuda">
      {#each pistas as pista, i}
        <p class="pista"><strong>Pista {i + 1}:</strong> {pista}</p>
      {/each}

      {#if solucion !== null}
        <div class="solucion">
          <p class="rotulo">{ejercicio.tipo === 'predecir' ? 'Explicación' : 'Una solución posible'}:</p>
          {#if ejercicio.tipo === 'predecir'}
            <p>{solucion}</p>
          {:else}
            <pre>{solucion}</pre>
          {/if}
        </div>
      {/if}

      <div class="barra" aria-live="polite">
        {#if pistas.length < totalPistas}
          <button class="secundario" onclick={verPista} disabled={cargandoAyuda}>
            💡 Ver una pista ({pistas.length + 1} de {totalPistas})
          </button>
        {/if}
        {#if solucion === null}
          {#if solucionDisponible}
            <button class="secundario" class:confirmar={confirmando} onclick={verSolucion} disabled={cargandoAyuda}>
              {confirmando ? '¿Seguro? Tocá de nuevo para verla' : 'Ver la solución'}
            </button>
          {:else}
            <span class="estado">
              {totalPistas > 0 ? 'La solución se habilita después de ver todas las pistas.' : 'La solución se habilita después del primer intento.'}
            </span>
          {/if}
        {/if}
        {#if cargandoAyuda}<span class="estado">Cargando…</span>{/if}
        {#if errorAyuda}<span class="estado error-ayuda">{errorAyuda}</span>{/if}
      </div>
    </div>
  {/if}
</div>

<style>
  .ejercicio {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
    margin-top: 0.75rem;
  }
  .lectura :global(.expressive-code) {
    margin: 0;
  }
  .rotulo {
    margin: 0;
    font-size: 0.875rem;
    color: var(--sl-color-gray-2);
  }
  .editor {
    border: 1px solid var(--sl-color-gray-5);
    border-radius: 0.5rem;
    overflow: hidden;
  }
  .respuesta {
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
    font-size: 0.9rem;
  }
  textarea {
    font-family: var(--__sl-font-mono, monospace);
    font-size: 0.9rem;
    padding: 0.5rem 0.75rem;
    border-radius: 0.5rem;
    border: 1px solid var(--sl-color-gray-4);
    background: var(--sl-color-bg-nav);
    color: var(--sl-color-white);
    resize: vertical;
  }
  .barra {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem 0.75rem;
  }
  button {
    font: inherit;
    font-size: 0.875rem;
    font-weight: 600;
    padding: 0.3rem 0.9rem;
    border-radius: 0.375rem;
    border: none;
    cursor: pointer;
  }
  button:disabled {
    opacity: 0.6;
    cursor: progress;
  }
  /* Contraste alto en modo claro y oscuro, como el editor (BUG-005). */
  .comprobar {
    background: var(--sl-color-accent-high);
    color: var(--sl-color-text-invert);
  }
  .secundario {
    background: var(--sl-color-gray-5);
    color: var(--sl-color-white);
  }
  .estado {
    font-size: 0.8rem;
    color: var(--sl-color-gray-2);
  }
  .guardado {
    display: flex;
    flex-wrap: wrap;
    gap: 0 0.75rem;
    margin: 0;
    font-size: 0.8rem;
    color: var(--sl-color-gray-2);
  }
  .guardado .hecho {
    font-weight: 600;
    color: var(--sl-color-green-high);
  }
  .resultado:empty {
    display: none;
  }
  .titulo {
    margin: 0;
    font-weight: 600;
  }
  .titulo.bien {
    color: var(--sl-color-green-high);
  }
  .titulo.mal {
    color: var(--sl-color-red-high);
  }
  .detalle {
    margin: 0.25rem 0 0;
  }
  .pruebas {
    list-style: none;
    padding: 0;
    margin: 0.5rem 0 0;
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
  }
  .pruebas li {
    color: var(--sl-color-red-high);
    overflow-wrap: anywhere;
  }
  .pruebas li.ok {
    color: var(--sl-color-green-high);
  }
  .pruebas code {
    color: var(--sl-color-white);
    font-size: 0.85rem;
  }
  .atajos {
    margin-left: auto;
    font-size: 0.75rem;
    color: var(--sl-color-gray-2);
  }
  .ayuda {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    padding-top: 0.75rem;
    border-top: 1px dashed var(--sl-color-gray-5);
  }
  .pista {
    margin: 0;
    padding: 0.5rem 0.75rem;
    border-left: 3px solid var(--sl-color-accent);
    background: var(--sl-color-accent-low);
    border-radius: 0 0.375rem 0.375rem 0;
  }
  .solucion p {
    margin: 0.25rem 0 0;
  }
  .solucion pre {
    margin: 0.25rem 0 0;
    padding: 0.5rem 0.75rem;
    border-radius: 0.375rem;
    background: var(--sl-color-bg-nav);
    font-family: var(--__sl-font-mono, monospace);
    font-size: 0.85rem;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }
  .confirmar {
    outline: 2px solid var(--sl-color-orange-high);
  }
  .error-ayuda {
    color: var(--sl-color-red-high);
  }
  .impreso {
    margin-top: 0.5rem;
    font-size: 0.875rem;
  }
  .impreso pre {
    margin: 0.25rem 0 0;
    padding: 0.5rem 0.75rem;
    max-height: 10rem;
    overflow: auto;
    border-radius: 0.375rem;
    background: var(--sl-color-bg-nav);
    font-family: var(--__sl-font-mono, monospace);
    white-space: pre-wrap;
  }
</style>
