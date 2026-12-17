<script>
  // Mapa de estudio: dibuja los temas y sus relaciones con Cytoscape.js (D-017).
  // Recibe el JSON que genera scripts/generar_mapa.py (D-013). Se carga solo en
  // el navegador (client:only), porque Cytoscape dibuja en un <canvas>.
  import { onDestroy, onMount } from 'svelte';
  import cytoscape from 'cytoscape';
  import {
    NOMBRES_DE_LENGUAJE,
    calcularPosiciones,
    coincideConFiltro,
    lenguajesUsados,
    puentesDe,
    requisitosDe,
  } from '../lib/mapa.js';
  import { ESTADOS, ESTADO_INICIAL, NOMBRES_DE_ESTADO, abrirProgreso } from '../lib/progreso.js';
  import { armarRuta, escribirRutaEnUrl, leerRutaDeUrl } from '../lib/ruta.js';

  let { mapa, paginas = {} } = $props(); // paginas: id del tema → URL de su página, si existe

  // Un color por rama y por tema de Starlight: todos dan 3:1 o más contra el
  // fondo del mapa (WCAG 1.4.11, BUG-024). En el claro, tonos más oscuros.
  const COLORES = {
    oscuro: { lenguajes: '#3b82f6', algoritmos: '#f59e0b', matematica: '#10b981', ia: '#a855f7' },
    claro: { lenguajes: '#2563eb', algoritmos: '#b45309', matematica: '#047857', ia: '#9333ea' },
  };
  const COLOR_POR_DEFECTO = { oscuro: '#94a3b8', claro: '#64748b' };

  const esTemaClaro = () => document.documentElement.dataset.theme === 'light';
  let temaClaro = $state(esTemaClaro());
  const colorDe = (rama, claro = temaClaro) => {
    const tema = claro ? 'claro' : 'oscuro';
    return COLORES[tema][rama] ?? COLOR_POR_DEFECTO[tema];
  };

  // Tilde de los temas dominados, del color del fondo: contrasta con el relleno.
  const iconoDominado = (color) =>
    'data:image/svg+xml;utf8,' +
    encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" ' +
        `fill="none" stroke="${color}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    );

  let contenedor;
  let cy = null;
  let observador = null;

  // --- Zoom y encuadre (BUG-025, BUG-026) ---
  // La rueda sola mueve la página; el zoom pide Ctrl + rueda (o el pellizco
  // del trackpad, que llega igual), pellizcar en el celular o los botones.
  let usuarioMovio = false; // si movió o acercó el mapa, no se reencuadra solo
  let vistaAlTocar = null;

  function alGirarRueda(evento) {
    // Fase de captura en el marco: si no hay Ctrl, Cytoscape no se entera y
    // el navegador baja la página como siempre.
    if (evento.ctrlKey) usuarioMovio = true;
    else evento.stopPropagation();
  }

  const vistaActual = () => (cy ? `${cy.zoom()}|${cy.pan().x}|${cy.pan().y}` : '');
  const alApretar = () => (vistaAlTocar = vistaActual());
  function alSoltar() {
    if (vistaAlTocar !== null && vistaAlTocar !== vistaActual()) usuarioMovio = true;
    vistaAlTocar = null;
  }

  function acercar(factor) {
    if (!cy) return;
    const nivel = Math.min(cy.maxZoom(), Math.max(cy.minZoom(), cy.zoom() * factor));
    cy.zoom({ level: nivel, renderedPosition: { x: cy.width() / 2, y: cy.height() / 2 } });
    usuarioMovio = true;
  }

  function centrar() {
    cy?.fit(undefined, 30);
    usuarioMovio = false;
  }

  // --- Filtros: los temas que no coinciden se atenúan, no se ocultan, para
  // seguir viendo sus requisitos de otras ramas. ---
  const todasLasRamas = mapa.ramas.map((rama) => rama.id);
  const lenguajes = lenguajesUsados(mapa.temas);
  let ramasActivas = $state([...todasLasRamas]);
  let lenguaje = $state('todos');

  const coincidentes = $derived(
    new Set(
      mapa.temas
        .filter((tema) => coincideConFiltro(tema, { ramas: ramasActivas, lenguaje }))
        .map((tema) => tema.id),
    ),
  );
  const hayFiltro = $derived(ramasActivas.length < todasLasRamas.length || lenguaje !== 'todos');

  function alternarRama(id) {
    ramasActivas = ramasActivas.includes(id)
      ? ramasActivas.filter((rama) => rama !== id)
      : [...ramasActivas, id];
  }

  function quitarFiltros() {
    ramasActivas = [...todasLasRamas];
    lenguaje = 'todos';
  }

  // Atenúa en el mapa lo que no coincide (una línea se atenúa si alguno de sus
  // extremos lo está) y oculta esos temas en la lista de la página.
  function aplicarFiltro(ids) {
    if (!cy) return;
    cy.batch(() => {
      cy.nodes().forEach((nodo) => nodo.toggleClass('atenuado', !ids.has(nodo.id())));
      cy.edges().forEach((linea) =>
        linea.toggleClass('atenuado', !ids.has(linea.source().id()) || !ids.has(linea.target().id())),
      );
    });
    for (const item of document.querySelectorAll('[data-tema]')) {
      item.hidden = !ids.has(item.dataset.tema);
    }
    const sinTemas = document.querySelector('[data-sin-temas]');
    if (sinTemas) sinTemas.hidden = ids.size > 0; // BUG-029
  }

  $effect(() => aplicarFiltro(coincidentes));

  // --- Progreso: estado de cada tema, guardado en IndexedDB (D-018). ---
  let progreso = $state({}); // id del tema → estado; si falta, ESTADO_INICIAL
  let elegido = $state(''); // tema elegido en el panel (o tocado en el mapa)
  let avisoProgreso = $state('');
  let almacen = null;

  const estadoDe = (id) => progreso[id] ?? ESTADO_INICIAL;

  async function cargarProgreso() {
    try {
      almacen = await abrirProgreso();
      progreso = Object.fromEntries(await almacen.leerEstados());
    } catch {
      avisoProgreso =
        'Este navegador no deja guardar el progreso: lo que marques se pierde al cerrar la página.';
    }
  }

  async function marcar(estado) {
    const id = elegido;
    progreso[id] = estado;
    if (!almacen) return;
    try {
      await almacen.guardarEstado(id, estado);
    } catch {
      avisoProgreso = 'No se pudo guardar el progreso en este navegador.';
    }
  }

  // --- Panel del tema elegido (casilla 4). ---
  const temasPorId = new Map(mapa.temas.map((tema) => [tema.id, tema]));
  const nombreDeRama = Object.fromEntries(mapa.ramas.map((rama) => [rama.id, rama.nombre]));
  const NIVELES = { principiante: 'Principiante', intermedio: 'Intermedio', avanzado: 'Avanzado' };

  const tema = $derived(temasPorId.get(elegido));
  const requisitos = $derived(elegido ? requisitosDe(mapa.temas, elegido) : []);
  const relacionados = $derived(elegido ? puentesDe(mapa.puentes, elegido) : []);
  const faltan = $derived(requisitos.filter((r) => estadoDe(r.id) !== 'dominado').length);

  // Relleno de cada punto según su estado, marca del tema elegido y de sus requisitos.
  // Lee `progreso`, `elegido` y `requisitos` ANTES de mirar `cy`: así el $effect
  // los registra como dependencias aunque la primera vez el mapa todavía no exista.
  function aplicarProgreso() {
    const camino = new Set([elegido, ...requisitos.map((r) => r.id)]);
    const marcas = mapa.temas.map((t) => [t.id, estadoDe(t.id), t.id === elegido, camino.has(t.id)]);
    if (!cy) return;
    cy.batch(() => {
      for (const [id, estado, esElegido, enCamino] of marcas) {
        const nodo = cy.getElementById(id);
        nodo.toggleClass('en-curso', estado === 'en-curso');
        nodo.toggleClass('dominado', estado === 'dominado');
        nodo.toggleClass('elegido', esElegido);
        nodo.toggleClass('requisito', enCamino && !esElegido);
      }
      // Flechas entre el tema y sus requisitos: el camino para llegar.
      cy.edges('.dependencia').forEach((linea) =>
        linea.toggleClass(
          'camino',
          elegido !== '' && camino.has(linea.source().id()) && camino.has(linea.target().id()),
        ),
      );
    });
  }

  $effect(aplicarProgreso);

  // --- Ruta personalizada (casilla 5): vive en ?ruta= de la dirección. ---
  // El componente corre solo en el navegador (client:only), así que `location` existe.
  let metas = $state(leerRutaDeUrl(location.search, mapa.temas.map((t) => t.id)));
  const ruta = $derived(armarRuta(mapa.temas, metas));
  const pendientesDeRuta = $derived(ruta.filter((paso) => estadoDe(paso.id) !== 'dominado'));
  const minutosDeRuta = $derived(
    pendientesDeRuta.reduce((total, paso) => total + (temasPorId.get(paso.id)?.duracion_min ?? 0), 0),
  );

  // --- Compartir (casilla 6): la dirección ya tiene la ruta (D-019). ---
  // Si la página se abrió con ?ruta=, probablemente es un link de otra persona.
  let rutaCompartida = $state(metas.length > 0);
  let mensajeCopia = $state('');
  let linkManual = $state(''); // se muestra si el navegador no deja copiar
  let temporizadorCopia = null;

  async function copiarLink() {
    const link = location.href;
    try {
      await navigator.clipboard.writeText(link);
      linkManual = '';
      mensajeCopia = '¡Link copiado! Pegalo donde quieras compartir la ruta.';
    } catch {
      // Sin permiso o sin conexión segura: se muestra para copiarlo a mano.
      linkManual = link;
      mensajeCopia = 'No pude copiarlo solo: copiá el link de abajo.';
    }
    clearTimeout(temporizadorCopia);
    temporizadorCopia = setTimeout(() => (mensajeCopia = ''), 5000);
  }

  function alternarMeta(id) {
    metas = metas.includes(id) ? metas.filter((meta) => meta !== id) : [...metas, id];
  }

  // Cada cambio reescribe la dirección sin recargar ni sumar pasos al historial.
  $effect(() => {
    history.replaceState(history.state, '', escribirRutaEnUrl(location.href, metas));
  });

  // En el mapa, cada tema de la ruta muestra su número de paso ("2. Listas").
  function aplicarRuta() {
    const numeros = new Map(ruta.map((paso, i) => [paso.id, i + 1]));
    if (!cy) return;
    cy.batch(() => {
      for (const t of mapa.temas) {
        const numero = numeros.get(t.id);
        cy.getElementById(t.id).data('etiqueta', numero ? `${numero}. ${t.titulo}` : t.titulo);
      }
    });
  }

  $effect(aplicarRuta);

  // Nodos (temas), dependencias (flecha: "conviene saber antes") y puentes (punteados, sin flecha).
  function armarElementos() {
    const posiciones = calcularPosiciones(mapa.temas);
    const nodos = mapa.temas.map((tema) => ({
      data: {
        id: tema.id,
        titulo: tema.titulo,
        etiqueta: tema.titulo, // con el número de paso si está en la ruta
        rama: tema.rama, // el color sale de la rama y del tema claro u oscuro
      },
      position: posiciones.get(tema.id),
    }));
    const dependencias = mapa.temas.flatMap((tema) =>
      tema.depende_de.map((previo) => ({
        data: { id: `dep:${previo}->${tema.id}`, source: previo, target: tema.id },
        classes: 'dependencia',
      })),
    );
    const puentes = mapa.puentes.map((puente) => ({
      data: { id: `puente:${puente.a}-${puente.b}`, source: puente.a, target: puente.b },
      classes: 'puente',
    }));
    return [...nodos, ...dependencias, ...puentes];
  }

  // Colores del texto y de las líneas tomados del tema de Starlight (claro u oscuro).
  function estilos() {
    const css = getComputedStyle(document.documentElement);
    const texto = css.getPropertyValue('--sl-color-white').trim() || '#000';
    const linea = css.getPropertyValue('--sl-color-gray-3').trim() || '#888';
    const fondo = css.getPropertyValue('--sl-color-bg').trim() || '#fff';
    const claro = esTemaClaro();
    const colorDeNodo = (nodo) => colorDe(nodo.data('rama'), claro);
    return [
      {
        // Sin empezar: punto vacío con el borde del color de la rama.
        selector: 'node',
        style: {
          'background-color': fondo,
          'border-width': 3,
          'border-color': (nodo) => colorDe(nodo.data('rama'), claro),
          label: 'data(etiqueta)',
          color: texto,
          'font-size': 13,
          'text-valign': 'bottom',
          'text-margin-y': 6,
          // Fondo detrás del nombre, para que no lo tape una flecha.
          'text-background-color': fondo,
          'text-background-opacity': 0.85,
          'text-background-padding': 2,
          width: 28,
          height: 28,
        },
      },
      {
        selector: 'edge.dependencia',
        style: {
          width: 2,
          'line-color': linea,
          'target-arrow-color': linea,
          'target-arrow-shape': 'triangle',
          'curve-style': 'bezier',
        },
      },
      {
        selector: 'edge.puente',
        style: {
          width: 2,
          'line-color': linea,
          'line-style': 'dashed',
          'curve-style': 'bezier',
        },
      },
      // En curso: mitad llena. Dominado: lleno y con ✓ (D-018).
      {
        selector: 'node.en-curso',
        style: { 'pie-size': '100%', 'pie-1-background-color': colorDeNodo, 'pie-1-background-size': 50 },
      },
      {
        selector: 'node.dominado',
        style: {
          'background-color': colorDeNodo,
          'background-image': iconoDominado(fondo),
          'background-width': '70%',
          'background-height': '70%',
        },
      },
      {
        selector: 'node.elegido',
        style: { 'underlay-color': texto, 'underlay-opacity': 0.25, 'underlay-padding': 7, 'underlay-shape': 'ellipse' },
      },
      {
        selector: 'node.requisito',
        style: { 'underlay-color': texto, 'underlay-opacity': 0.12, 'underlay-padding': 6, 'underlay-shape': 'ellipse' },
      },
      {
        selector: 'edge.camino',
        style: { width: 3.5, 'line-color': texto, 'target-arrow-color': texto },
      },
      // Va al final para ganarle a los estilos de arriba.
      { selector: 'node.atenuado', style: { opacity: 0.18 } },
      { selector: 'edge.atenuado', style: { opacity: 0.2 } },
    ];
  }

  onMount(() => {
    cy = cytoscape({
      container: contenedor,
      elements: armarElementos(),
      style: estilos(),
      minZoom: 0.3,
      maxZoom: 2.5,
      // Las posiciones ya vienen calculadas por nivel (src/lib/mapa.js).
      layout: { name: 'preset', fit: true, padding: 30 },
      // La selección la maneja el componente (clase "elegido"), no Cytoscape.
      autounselectify: true,
      boxSelectionEnabled: false,
    });
    aplicarFiltro(coincidentes);
    aplicarProgreso();
    aplicarRuta();
    cargarProgreso();

    // Tocar un tema lo elige en el panel de abajo; tocar el fondo, lo suelta.
    cy.on('tap', 'node', (evento) => (elegido = evento.target.id()));
    cy.on('tap', (evento) => {
      if (evento.target === cy) elegido = '';
    });

    // Si cambia el tamaño (ventana, giro del celular), se reencuadra salvo
    // que el usuario haya movido o acercado el mapa (BUG-026).
    cy.on('resize', () => {
      if (!usuarioMovio) cy.fit(undefined, 30);
    });

    // Si el usuario cambia entre tema claro y oscuro, se recalculan los colores.
    observador = new MutationObserver(() => {
      temaClaro = esTemaClaro();
      cy.style(estilos());
    });
    observador.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  });

  onDestroy(() => {
    clearTimeout(temporizadorCopia);
    observador?.disconnect();
    cy?.destroy();
  });
</script>

<!-- not-content: Starlight no le aplica los márgenes de los textos (botones alineados). -->
<div class="mapa not-content">
  <div class="filtros">
    <!-- Los botones de rama también son la leyenda de colores. -->
    <div class="ramas" role="group" aria-label="Ramas">
      {#each mapa.ramas as rama (rama.id)}
        <button
          type="button"
          class="rama"
          aria-pressed={ramasActivas.includes(rama.id)}
          onclick={() => alternarRama(rama.id)}
        >
          <span class="punto" style:background={colorDe(rama.id)}></span>{rama.nombre}
        </button>
      {/each}
    </div>
    <label class="lenguaje">
      Lenguaje
      <select bind:value={lenguaje}>
        <option value="todos">Todos</option>
        {#each lenguajes as id (id)}
          <option value={id}>{NOMBRES_DE_LENGUAJE[id]}</option>
        {/each}
      </select>
    </label>
  </div>

  <ul class="leyenda">
    <li><span class="flecha" aria-hidden="true">→</span>conviene saber antes</li>
    <li><span class="punteada" aria-hidden="true"></span>tema relacionado</li>
    <li><span class="marca sin-empezar" aria-hidden="true"></span>sin empezar</li>
    <li><span class="marca en-curso" aria-hidden="true"></span>en curso</li>
    <li><span class="marca dominado" aria-hidden="true">✓</span>dominado</li>
  </ul>

  <!-- El grafo es un dibujo: la lista de temas en HTML está en la página (D-017). -->
  <div
    class="marco"
    onwheelcapture={alGirarRueda}
    onpointerdowncapture={alApretar}
    onpointerupcapture={alSoltar}
  >
    <div class="lienzo" bind:this={contenedor} role="img" aria-label="Mapa de temas y sus dependencias"></div>
  </div>

  <div class="pie">
    <button type="button" onclick={() => acercar(1.25)} aria-label="Acercar el mapa">+</button>
    <button type="button" onclick={() => acercar(0.8)} aria-label="Alejar el mapa">−</button>
    <button type="button" onclick={centrar}>Centrar mapa</button>
    {#if hayFiltro}
      <button type="button" onclick={quitarFiltros}>Quitar filtros</button>
    {/if}
    <p class="estado">Para acercar: Ctrl + rueda, pellizcar o + y −.</p>
    <p class="estado" aria-live="polite">
      {#if hayFiltro && coincidentes.size === 0}
        Ningún tema coincide con los filtros.
      {:else if hayFiltro}
        Se resaltan {coincidentes.size} de {mapa.temas.length} temas.
      {/if}
    </p>
  </div>

  <!-- Panel del tema elegido: también se usa sin mouse, con el selector. -->
  <section class="panel" aria-label="Tema elegido">
    <label class="lenguaje">
      Tema
      <select bind:value={elegido}>
        <option value="" disabled>Elegí un tema</option>
        {#each mapa.temas as t (t.id)}
          <option value={t.id}>{t.titulo}</option>
        {/each}
      </select>
    </label>

    {#if tema}
      <h2>{tema.titulo}</h2>
      <p class="datos">
        {nombreDeRama[tema.rama] ?? tema.rama} · {NIVELES[tema.nivel] ?? tema.nivel} · {tema.duracion_min} min
        {#if tema.ejercicios > 0}· {tema.ejercicios} ejercicio{tema.ejercicios === 1 ? '' : 's'}{/if}
      </p>
      <p>{tema.descripcion}</p>

      <div class="estados" role="group" aria-label="Estado del tema">
        {#each ESTADOS as estado (estado)}
          <button type="button" aria-pressed={estadoDe(elegido) === estado} onclick={() => marcar(estado)}>
            {NOMBRES_DE_ESTADO[estado]}
          </button>
        {/each}
      </div>

      <button type="button" class="meta" aria-pressed={metas.includes(elegido)} onclick={() => alternarMeta(elegido)}>
        {metas.includes(elegido) ? 'Quitar de mi ruta' : 'Agregar a mi ruta'}
      </button>

      <h3>Conviene saber antes</h3>
      {#if requisitos.length === 0}
        <p>Nada: es un buen punto de partida.</p>
      {:else}
        <ol class="requisitos">
          {#each requisitos as requisito (requisito.id)}
            <li>
              <span class="marca {estadoDe(requisito.id)}" aria-hidden="true">
                {estadoDe(requisito.id) === 'dominado' ? '✓' : ''}
              </span>
              <button type="button" class="enlace" onclick={() => (elegido = requisito.id)}>
                {temasPorId.get(requisito.id)?.titulo ?? requisito.id}
              </button>
              <span class="detalle">
                ({NOMBRES_DE_ESTADO[estadoDe(requisito.id)].toLowerCase()}{requisito.directo ? '' : ', indirecto'})
              </span>
            </li>
          {/each}
        </ol>
        <p class="detalle">
          {faltan === 0
            ? 'Ya dominás todo lo previo.'
            : `Te falta${faltan === 1 ? '' : 'n'} ${faltan} de ${requisitos.length} por dominar.`}
        </p>
      {/if}

      {#if relacionados.length > 0}
        <h3>Temas relacionados</h3>
        <ul class="requisitos">
          {#each relacionados as relacionado (relacionado.id)}
            <li>
              <button type="button" class="enlace" onclick={() => (elegido = relacionado.id)}>
                {temasPorId.get(relacionado.id)?.titulo ?? relacionado.id}
              </button>: {relacionado.motivo}
            </li>
          {/each}
        </ul>
      {/if}

      {#if paginas[tema.id]}
        <a class="abrir" href={paginas[tema.id]}>Abrir tema →</a>
      {:else}
        <p class="detalle">La página de este tema llega pronto.</p>
      {/if}
    {/if}
  </section>

  <!-- Ruta personalizada: las metas y todo lo que conviene saber antes, en orden. -->
  <section class="panel" aria-labelledby="titulo-ruta">
    <h2 id="titulo-ruta">Mi ruta</h2>
    {#if rutaCompartida && ruta.length > 0}
      <div class="compartida" role="note">
        <p>
          Abriste una ruta compartida. Los estados que ves (sin empezar, en curso, dominado) son los tuyos,
          guardados en este navegador, no los de quien te la pasó.
        </p>
        <button type="button" onclick={() => (rutaCompartida = false)}>Entendido</button>
      </div>
    {/if}
    {#if ruta.length === 0}
      <p class="detalle">
        Elegí un tema y tocá "Agregar a mi ruta": se suman solos los temas que conviene saber antes, en
        orden.
      </p>
    {:else}
      <p class="detalle" aria-live="polite">
        {pendientesDeRuta.length === 0
          ? '¡Dominás todos los temas de la ruta!'
          : `Te falta${pendientesDeRuta.length === 1 ? '' : 'n'} ${pendientesDeRuta.length} de ${ruta.length} temas, unos ${minutosDeRuta} min.`}
      </p>
      <ol class="requisitos">
        {#each ruta as paso (paso.id)}
          <li>
            <span class="marca {estadoDe(paso.id)}" aria-hidden="true">
              {estadoDe(paso.id) === 'dominado' ? '✓' : ''}
            </span>
            <button type="button" class="enlace" onclick={() => (elegido = paso.id)}>
              {temasPorId.get(paso.id)?.titulo ?? paso.id}
            </button>
            <span class="detalle">
              ({estadoDe(paso.id) === 'dominado' ? 'ya lo dominás' : NOMBRES_DE_ESTADO[estadoDe(paso.id)].toLowerCase()}{paso.meta
                ? ', meta de la ruta'
                : ''})
            </span>
          </li>
        {/each}
      </ol>
      <div class="acciones">
        <button type="button" onclick={copiarLink}>Copiar link de la ruta</button>
        <button type="button" onclick={() => (metas = [])}>Vaciar ruta</button>
      </div>
      <p class="detalle" aria-live="polite">{mensajeCopia}</p>
      {#if linkManual}
        <input
          class="link-manual"
          type="text"
          readonly
          value={linkManual}
          aria-label="Link de la ruta"
          onfocus={(evento) => evento.currentTarget.select()}
        />
      {/if}
    {/if}
  </section>
  {#if avisoProgreso}
    <p class="aviso" role="status">{avisoProgreso}</p>
  {/if}
</div>

<style>
  .mapa {
    border: 1px solid var(--sl-color-gray-5);
    border-radius: 0.5rem;
    padding: 1rem;
    margin-block: 1.5rem;
    background: var(--sl-color-bg-nav);
  }
  .filtros {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    font-size: 0.85rem;
  }
  .ramas {
    display: flex;
    flex-wrap: wrap;
    gap: 0.4rem;
  }
  /* Rama apagada: tenue y con borde punteado (no depende solo del color). */
  .rama[aria-pressed='false'] {
    opacity: 0.55;
    border-style: dashed;
  }
  .rama[aria-pressed='false'] .punto {
    background: transparent !important;
    outline: 2px solid var(--sl-color-gray-3);
    outline-offset: -2px;
  }
  .lenguaje {
    display: flex;
    align-items: center;
    gap: 0.4rem;
  }
  select {
    padding: 0.25rem 0.4rem;
    font: inherit;
    border: 1px solid var(--sl-color-gray-4);
    border-radius: 0.375rem;
    background: var(--sl-color-bg);
    color: var(--sl-color-white);
  }
  .leyenda {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem 1.25rem;
    list-style: none;
    margin: 0.75rem 0;
    padding: 0;
    font-size: 0.85rem;
  }
  .leyenda li {
    display: flex;
    align-items: center;
    gap: 0.4rem;
    margin: 0;
  }
  .punto {
    flex: none;
    width: 0.8rem;
    height: 0.8rem;
    border-radius: 50%;
  }
  .flecha {
    color: var(--sl-color-gray-3);
  }
  .punteada {
    width: 1.5rem;
    border-top: 2px dashed var(--sl-color-gray-3);
  }
  /* Muestras de la leyenda: el mismo relleno que en el mapa, en gris. */
  .marca {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 0.9rem;
    height: 0.9rem;
    border: 2px solid var(--sl-color-gray-3);
    border-radius: 50%;
    font-size: 0.6rem;
    line-height: 1;
  }
  .marca.en-curso {
    background: linear-gradient(90deg, transparent 50%, var(--sl-color-gray-3) 50%);
  }
  .marca.dominado {
    background: var(--sl-color-gray-3);
    color: var(--sl-color-bg);
    font-weight: bold;
  }
  .panel {
    margin-top: 1rem;
    padding-top: 1rem;
    border-top: 1px solid var(--sl-color-gray-5);
    font-size: 0.9rem;
  }
  .panel h2 {
    margin: 0.75rem 0 0.15rem;
    font-size: 1.25rem;
    color: var(--sl-color-white);
  }
  .panel h3 {
    margin: 1rem 0 0.4rem;
    font-size: 0.95rem;
    color: var(--sl-color-white);
  }
  .panel p {
    margin: 0.4rem 0;
  }
  .datos,
  .detalle {
    font-size: 0.85rem;
    color: var(--sl-color-gray-2);
  }
  .requisitos {
    margin: 0;
    padding-left: 1.25rem;
  }
  .requisitos li {
    margin: 0.3rem 0;
  }
  .requisitos .marca {
    margin-right: 0.3rem;
    vertical-align: middle;
  }
  /* Botón con aspecto de enlace: cambia el tema elegido sin salir de la página. */
  button.enlace {
    display: inline;
    padding: 0;
    border: none;
    background: none;
    color: var(--sl-color-text-accent);
    text-decoration: underline;
    font-size: inherit;
  }
  .meta {
    margin-top: 0.6rem;
  }
  .meta[aria-pressed='true'] {
    border-color: var(--sl-color-accent);
    background: var(--sl-color-accent-low);
  }
  .acciones {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
    margin-top: 0.75rem;
  }
  .compartida {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem 1rem;
    margin: 0.5rem 0 0.75rem;
    padding: 0.6rem 0.8rem;
    border-left: 3px solid var(--sl-color-accent);
    border-radius: 0.25rem;
    background: var(--sl-color-accent-low);
  }
  .compartida p {
    flex: 1 1 18rem;
    margin: 0;
  }
  .link-manual {
    width: 100%;
    margin-top: 0.25rem;
    padding: 0.3rem 0.5rem;
    font: inherit;
    font-size: 0.85rem;
    border: 1px solid var(--sl-color-gray-4);
    border-radius: 0.375rem;
    background: var(--sl-color-bg);
    color: var(--sl-color-white);
  }
  .abrir {
    display: inline-block;
    margin-top: 0.75rem;
    padding: 0.4rem 0.9rem;
    border-radius: 0.375rem;
    background: var(--sl-color-accent);
    color: var(--sl-color-black);
    font-weight: 600;
    text-decoration: none;
  }
  .estados {
    display: flex;
    flex-wrap: wrap;
    gap: 0.4rem;
  }
  .estados button[aria-pressed='true'] {
    border-color: var(--sl-color-accent);
    background: var(--sl-color-accent-low);
    font-weight: 600;
  }
  button:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
  .aviso {
    margin: 0.5rem 0 0;
    font-size: 0.8rem;
    color: var(--sl-color-orange-high);
  }
  .panel .lenguaje {
    flex-wrap: wrap;
    max-width: 100%;
  }
  .panel select {
    min-width: 0;
    max-width: 100%;
  }
  .lienzo {
    height: min(65vh, 32rem);
    border-radius: 0.375rem;
    background: var(--sl-color-bg);
  }
  .pie {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem 0.75rem;
    margin-top: 0.75rem;
  }
  .estado {
    margin: 0;
    font-size: 0.85rem;
    color: var(--sl-color-gray-2);
  }
  button {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    padding: 0.3rem 0.8rem;
    font: inherit;
    font-size: 0.85rem;
    border: 1px solid var(--sl-color-gray-4);
    border-radius: 0.375rem;
    background: var(--sl-color-bg);
    color: var(--sl-color-white);
    cursor: pointer;
  }
</style>
