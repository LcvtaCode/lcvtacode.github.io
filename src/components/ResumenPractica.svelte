<script>
  // Resumen de la práctica de un tema (D-024): cuántos ejercicios están resueltos
  // y el estado del tema. "Dominado" no se marca solo: cuando están todos
  // resueltos, se ofrece un botón para marcarlo.
  import { onMount } from 'svelte';
  import {
    ESTADO_INICIAL,
    EVENTO_INTENTO,
    NOMBRES_DE_ESTADO,
    contarResueltos,
    progresoCompartido,
  } from '../lib/progreso.js';

  let { tema, ids } = $props();

  let ejercicios = $state(new Map()); // id → registro guardado
  let estadoTema = $state(ESTADO_INICIAL);
  let cargado = $state(false);
  let aviso = $state('');

  let resueltos = $derived(contarResueltos(ejercicios, ids));
  let todos = $derived(ids.length > 0 && resueltos === ids.length);

  async function cargar() {
    try {
      const almacen = await progresoCompartido();
      ejercicios = await almacen.leerEjercicios(tema);
      estadoTema = (await almacen.leerEstados()).get(tema) ?? ESTADO_INICIAL;
      cargado = true;
    } catch {
      aviso = 'Este navegador no deja guardar el progreso: se pierde al cerrar la página.';
    }
  }

  // Un ejercicio de esta página guardó un intento.
  function alIntento(evento) {
    const { registro, estadoTema: nuevoEstado } = evento.detail ?? {};
    if (registro?.tema !== tema) return;
    ejercicios = new Map(ejercicios).set(registro.id, registro);
    estadoTema = nuevoEstado;
  }

  async function marcarDominado() {
    try {
      const almacen = await progresoCompartido();
      await almacen.guardarEstado(tema, 'dominado');
      estadoTema = 'dominado';
    } catch {
      aviso = 'No se pudo guardar el progreso en este navegador.';
    }
  }

  onMount(() => {
    cargar();
    window.addEventListener(EVENTO_INTENTO, alIntento);
    return () => window.removeEventListener(EVENTO_INTENTO, alIntento);
  });
</script>

<div class="resumen-practica not-content" role="status">
  {#if aviso}
    <p class="aviso">{aviso}</p>
  {:else if cargado}
    <p>
      <strong>{resueltos} de {ids.length}</strong> {ids.length === 1 ? 'ejercicio resuelto' : 'ejercicios resueltos'}
      · Tema: {NOMBRES_DE_ESTADO[estadoTema]}
      · <a href="/mapa/">Ver el mapa</a>
    </p>
    {#if todos && estadoTema !== 'dominado'}
      <p class="sugerencia">
        Resolviste todos los ejercicios.
        <button onclick={marcarDominado}>Marcar el tema como dominado</button>
      </p>
    {/if}
  {/if}
</div>

<style>
  .resumen-practica {
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
    font-size: 0.9rem;
  }
  .resumen-practica:empty {
    display: none;
  }
  p {
    margin: 0;
  }
  .sugerencia {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem 0.75rem;
    color: var(--sl-color-green-high);
  }
  button {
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
  .aviso {
    color: var(--sl-color-gray-2);
  }
</style>
