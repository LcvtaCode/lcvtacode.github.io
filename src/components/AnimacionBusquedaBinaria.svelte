<script>
  // Animación de búsqueda binaria: muestra paso a paso cómo se mueven izq, medio y der.
  // La lógica está en src/lib/busqueda-binaria.js; acá solo se dibuja.
  import { onDestroy, tick } from 'svelte';
  import { calcularPasos, listaAlAzar } from '../lib/busqueda-binaria.js';

  // Lista y objetivo iniciales (fijos, para que el HTML del servidor y el del navegador coincidan).
  let {
    listaInicial = [2, 5, 8, 12, 16, 23, 38, 45, 56, 72],
    objetivoInicial = 23,
    velocidad = 1300, // milisegundos entre pasos al reproducir
  } = $props();

  let lista = $state([...listaInicial]);
  let objetivo = $state(objetivoInicial);
  let indice = $state(0);           // paso que se está mostrando
  let reproduciendo = $state(false);
  let aviso = $state('');           // mensaje de validación del campo "Buscar el"
  let temporizador = null;
  let botonPrincipal;               // Reproducir / Pausa (recibe el foco si otro botón se deshabilita)

  const pasos = $derived(calcularPasos(lista, objetivo));
  const paso = $derived(pasos[indice]);
  const esUltimo = $derived(indice === pasos.length - 1);

  // Estado visual de cada casillero según el paso actual.
  function claseDe(i) {
    if (paso.encontrado === i) return 'encontrado';
    if (i < paso.izq || i > paso.der) return 'descartado';
    if (paso.medio === i) return 'medio';
    return '';
  }

  // --- Controles ---
  function anterior() { pausar(); if (indice > 0) indice--; }
  function siguiente() { if (!esUltimo) indice++; else pausar(); }
  function reiniciar() { pausar(); indice = 0; }

  function reproducir() {
    if (esUltimo) indice = 0;
    reproduciendo = true;
    temporizador = setInterval(siguiente, velocidad);
  }
  function pausar() {
    reproduciendo = false;
    clearInterval(temporizador);
  }
  function alternar() {
    if (reproduciendo) pausar();
    else reproducir();
  }

  // Si el botón que se acaba de tocar queda deshabilitado, el foco de teclado
  // pasa a Reproducir en vez de perderse (BUG-013).
  async function cuidarFoco(evento) {
    const boton = evento.currentTarget;
    await tick();
    if (boton.disabled) botonPrincipal?.focus();
  }

  // Solo acepta enteros de 1 a 99; si no, avisa y vuelve a mostrar el valor anterior (BUG-008).
  function cambiarObjetivo(evento) {
    const campo = evento.currentTarget;
    const texto = campo.value.trim();
    const valor = Number(texto);
    if (texto === '' || !Number.isInteger(valor) || valor < 1 || valor > 99) {
      aviso = `Elegí un número entero entre 1 y 99. Sigo buscando el ${objetivo}.`;
      campo.value = String(objetivo);
      return;
    }
    aviso = '';
    objetivo = valor;
    reiniciar();
  }

  // Lista nueva al azar; busca uno de sus números (a veces, uno que no está).
  function nuevaLista() {
    lista = listaAlAzar(lista.length);
    objetivo = Math.random() < 0.8
      ? lista[Math.floor(Math.random() * lista.length)]
      : 1 + Math.floor(Math.random() * 99);
    aviso = '';
    reiniciar();
  }

  onDestroy(pausar);
</script>

<div class="animacion not-content" data-pagefind-ignore>
  <div class="opciones">
    <label>
      Buscar el
      <input type="number" min="1" max="99" step="1" value={objetivo} onchange={cambiarObjetivo} />
    </label>
    <button class="secundario" onclick={nuevaLista}>🎲 Lista nueva</button>
  </div>
  <p class="aviso" aria-live="polite">{aviso}</p>

  <!-- Casilleros con punteros: medio arriba, izq y der abajo. -->
  <div class="tablero" style="--n: {lista.length}">
    <div class="fila-punteros">
      <span class="puntero p-medio" class:oculto={paso.medio === null} style="--i: {paso.medio ?? 0}">medio<br />▼</span>
    </div>

    <ol class="casilleros" aria-label="Lista ordenada">
      {#each lista as valor, i}
        <li class={claseDe(i)}>
          <span class="valor">{valor}</span>
          <span class="posicion">{i}</span>
        </li>
      {/each}
    </ol>

    <div class="fila-punteros">
      <span class="puntero p-izq" class:oculto={paso.izq >= lista.length} style="--i: {Math.min(paso.izq, lista.length - 1)}">▲<br />izq</span>
    </div>
    <div class="fila-punteros">
      <span class="puntero p-der" class:oculto={paso.der < 0} style="--i: {Math.max(paso.der, 0)}">▲<br />der</span>
    </div>
  </div>

  <p class="mensaje" aria-live="polite">{paso.mensaje}</p>

  <div class="controles">
    <button onclick={(e) => { anterior(); cuidarFoco(e); }} disabled={indice === 0} aria-label="Paso anterior">◀&#xFE0E;</button>
    <!-- Un solo botón que cambia de texto: así no se pierde el foco al alternar. -->
    <button class="principal" bind:this={botonPrincipal} onclick={alternar}>
      {#if reproduciendo}⏸&#xFE0E; Pausa{:else}▶&#xFE0E; {esUltimo ? 'Otra vez' : 'Reproducir'}{/if}
    </button>
    <button onclick={(e) => { siguiente(); cuidarFoco(e); }} disabled={esUltimo} aria-label="Paso siguiente">▶&#xFE0E;</button>
    <button onclick={(e) => { reiniciar(); cuidarFoco(e); }} disabled={indice === 0} aria-label="Reiniciar">↺</button>
    <span class="contador">Paso {indice + 1} de {pasos.length}</span>
  </div>
</div>

<style>
  .animacion {
    --gap: 0.375rem;
    border: 1px solid var(--sl-color-gray-5);
    border-radius: 0.5rem;
    padding: 1rem;
    margin-block: 1.5rem;
    background: var(--sl-color-bg-nav);
  }

  .opciones,
  .controles {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem;
  }
  .opciones {
    justify-content: space-between;
    font-size: 0.9rem;
  }
  .aviso {
    min-height: 1.25rem;
    margin: 0.25rem 0 0.5rem;
    font-size: 0.8rem;
    color: var(--sl-color-orange-high);
  }
  input {
    width: 4rem;
    margin-left: 0.25rem;
    padding: 0.2rem 0.4rem;
    font: inherit;
    border: 1px solid var(--sl-color-gray-4);
    border-radius: 0.375rem;
    background: var(--sl-color-bg);
    color: var(--sl-color-white);
  }

  /* --- Tablero --- */
  .tablero {
    max-width: calc(var(--n) * 3.5rem);
    margin-inline: auto;
  }
  .casilleros {
    display: grid;
    grid-template-columns: repeat(var(--n), 1fr);
    gap: var(--gap);
    list-style: none;
    margin: 0.25rem 0;
    padding: 0;
  }
  .casilleros li {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 0.4rem 0 0.2rem;
    border: 2px solid var(--sl-color-gray-5);
    border-radius: 0.375rem;
    background: var(--sl-color-gray-6);
    transition: opacity 0.4s, background-color 0.4s, border-color 0.4s, transform 0.4s;
  }
  .valor {
    font-weight: 700;
    font-size: clamp(0.8rem, 3vw, 1.05rem);
    color: var(--sl-color-white);
  }
  .posicion {
    font-size: 0.65rem;
    color: var(--sl-color-gray-3);
  }
  .casilleros li.medio {
    border-color: var(--sl-color-accent);
    background: var(--sl-color-accent-low);
    transform: translateY(-3px);
  }
  .casilleros li.descartado {
    opacity: 0.3;
  }
  .casilleros li.encontrado {
    border-color: var(--sl-color-green);
    background: var(--sl-color-green-low);
    transform: translateY(-3px);
  }

  /* Punteros: se ubican en la columna --i y se deslizan con transición. */
  .fila-punteros {
    position: relative;
    height: 2.1rem;
  }
  .puntero {
    position: absolute;
    top: 0;
    left: calc(var(--i) * (100% + var(--gap)) / var(--n));
    width: calc((100% - (var(--n) - 1) * var(--gap)) / var(--n));
    text-align: center;
    font-family: var(--__sl-font-mono, monospace);
    font-size: 0.7rem;
    font-weight: 700;
    line-height: 1.1;
    transition: left 0.45s ease, opacity 0.3s;
  }
  .p-medio { color: var(--sl-color-accent-high); }
  .p-izq { color: var(--sl-color-orange-high); }
  .p-der { color: var(--sl-color-blue-high); }
  .oculto { opacity: 0; }

  .mensaje {
    min-height: 3em;
    margin: 0.5rem 0 0.75rem;
    font-size: 0.95rem;
    color: var(--sl-color-white);
  }

  /* --- Botones --- */
  button {
    font: inherit;
    font-size: 0.875rem;
    font-weight: 600;
    min-width: 2.25rem;
    padding: 0.3rem 0.7rem;
    border-radius: 0.375rem;
    border: 1px solid var(--sl-color-gray-4);
    background: var(--sl-color-gray-6);
    color: var(--sl-color-white);
    cursor: pointer;
  }
  button:disabled {
    opacity: 0.4;
    cursor: default;
  }
  /* Color "high" + texto invertido: contraste alto en modo claro y oscuro (BUG-005). */
  button.principal {
    border-color: transparent;
    background: var(--sl-color-accent-high);
    color: var(--sl-color-text-invert);
  }
  .contador {
    margin-left: auto;
    font-size: 0.8rem;
    color: var(--sl-color-gray-2);
  }

  /* Si el sistema pide menos movimiento, sin animaciones. */
  @media (prefers-reduced-motion: reduce) {
    .casilleros li,
    .puntero {
      transition: none;
    }
  }
</style>
