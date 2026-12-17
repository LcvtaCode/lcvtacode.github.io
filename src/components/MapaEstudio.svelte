<script>
  // Mapa de estudio: dibuja los temas y sus relaciones con Cytoscape.js (D-017).
  // Recibe el JSON que genera scripts/generar_mapa.py (D-013). Se carga solo en
  // el navegador (client:only), porque Cytoscape dibuja en un <canvas>.
  import { onDestroy, onMount } from 'svelte';
  import cytoscape from 'cytoscape';
  import { calcularPosiciones } from '../lib/mapa.js';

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

    // Si el usuario cambia entre tema claro y oscuro, se recalculan los colores.
    observador = new MutationObserver(() => cy.style(estilos()));
    observador.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  });

  onDestroy(() => {
    observador?.disconnect();
    cy?.destroy();
  });
</script>

<div class="mapa">
  <ul class="leyenda" aria-label="Ramas">
    {#each mapa.ramas as rama (rama.id)}
      <li><span class="punto" style:background={COLORES[rama.id] ?? COLOR_POR_DEFECTO}></span>{rama.nombre}</li>
    {/each}
    <li><span class="flecha" aria-hidden="true">→</span>conviene saber antes</li>
    <li><span class="punteada" aria-hidden="true"></span>tema relacionado</li>
  </ul>
  <!-- El grafo es un dibujo: la lista de temas en HTML está en la página (D-017). -->
  <div class="lienzo" bind:this={contenedor} role="img" aria-label="Mapa de temas y sus dependencias"></div>
  <button type="button" class="centrar" onclick={() => cy?.fit(undefined, 30)}>Centrar mapa</button>
</div>

<style>
  .mapa {
    border: 1px solid var(--sl-color-gray-5);
    border-radius: 0.5rem;
    padding: 1rem;
    margin-block: 1.5rem;
    background: var(--sl-color-bg-nav);
  }
  .leyenda {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem 1.25rem;
    list-style: none;
    margin: 0 0 0.75rem;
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
  .centrar {
    margin-top: 0.75rem;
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
