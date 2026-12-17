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
  } from '../lib/mapa.js';

  let { mapa } = $props();

  // Un color por rama. Tonos medios, legibles en el tema claro y en el oscuro.
  const COLORES = {
    lenguajes: '#3b82f6',
    algoritmos: '#f59e0b',
    matematica: '#10b981',
    ia: '#a855f7',
  };
  const COLOR_POR_DEFECTO = '#94a3b8';

  let contenedor;
  let cy = null;
  let observador = null;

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
  }

  $effect(() => aplicarFiltro(coincidentes));

  // Nodos (temas), dependencias (flecha: "conviene saber antes") y puentes (punteados, sin flecha).
  function armarElementos() {
    const posiciones = calcularPosiciones(mapa.temas);
    const nodos = mapa.temas.map((tema) => ({
      data: { id: tema.id, titulo: tema.titulo, color: COLORES[tema.rama] ?? COLOR_POR_DEFECTO },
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
    return [
      {
        selector: 'node',
        style: {
          'background-color': 'data(color)',
          label: 'data(titulo)',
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
    });
    aplicarFiltro(coincidentes);

    // Si el usuario cambia entre tema claro y oscuro, se recalculan los colores.
    observador = new MutationObserver(() => cy.style(estilos()));
    observador.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  });

  onDestroy(() => {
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
          <span class="punto" style:background={COLORES[rama.id] ?? COLOR_POR_DEFECTO}></span>{rama.nombre}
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
  </ul>

  <!-- El grafo es un dibujo: la lista de temas en HTML está en la página (D-017). -->
  <div class="lienzo" bind:this={contenedor} role="img" aria-label="Mapa de temas y sus dependencias"></div>

  <div class="pie">
    <button type="button" onclick={() => cy?.fit(undefined, 30)}>Centrar mapa</button>
    {#if hayFiltro}
      <button type="button" onclick={quitarFiltros}>Quitar filtros</button>
    {/if}
    <p class="estado" aria-live="polite">
      {#if hayFiltro && coincidentes.size === 0}
        Ningún tema coincide con los filtros.
      {:else if hayFiltro}
        Se resaltan {coincidentes.size} de {mapa.temas.length} temas.
      {/if}
    </p>
  </div>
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
