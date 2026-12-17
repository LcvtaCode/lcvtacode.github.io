<script>
  // Editor de Python: CodeMirror para escribir, Pyodide (en un Web Worker) para ejecutar.
  import { onMount, onDestroy, tick } from 'svelte';
  import { EditorView, basicSetup } from 'codemirror';
  import { keymap } from '@codemirror/view';
  import { EditorState } from '@codemirror/state';
  import { indentWithTab } from '@codemirror/commands';
  import { python } from '@codemirror/lang-python';
  import { HighlightStyle, syntaxHighlighting, indentUnit } from '@codemirror/language';
  import { tags } from '@lezer/highlight';

  // Código inicial que muestra el editor.
  let { codigo = 'print("¡Hola, LcvtaCode!")' } = $props();

  // Máximo de caracteres que se muestran; si un programa imprime más, se ven los últimos (BUG-001).
  const MAX_CARACTERES = 20000;

  let contenedor;          // div donde se monta CodeMirror
  let panelSalida;         // <pre> de la salida (para bajar el scroll)
  let editor;              // instancia de EditorView
  let worker = null;       // Web Worker con Pyodide (se crea en la primera ejecución)
  let yaCargoUnaVez = false;

  // Estado visible: 'inactivo' | 'cargando' | 'ejecutando'
  let estado = $state('inactivo');
  let salida = $state([]);        // lista de { texto, esError }
  let recortada = $state(false);  // true si se descartó el principio de la salida
  let ejecutado = $state(false);  // true después de la primera ejecución

  // Colores del resaltado usando variables de Starlight, así sirve en modo claro y oscuro.
  const resaltado = HighlightStyle.define([
    { tag: tags.keyword, color: 'var(--cm-palabra)' },
    { tag: [tags.string, tags.special(tags.string)], color: 'var(--cm-texto)' },
    { tag: [tags.number, tags.bool, tags.null], color: 'var(--cm-numero)' },
    { tag: tags.comment, color: 'var(--sl-color-gray-3)', fontStyle: 'italic' },
    { tag: [tags.function(tags.variableName), tags.definition(tags.variableName)], color: 'var(--cm-funcion)' },
  ]);

  const tema = EditorView.theme({
    '&': { backgroundColor: 'var(--sl-color-bg-nav)', color: 'var(--sl-color-white)', fontSize: '0.9rem' },
    '.cm-content': { fontFamily: 'var(--__sl-font-mono, monospace)', caretColor: 'var(--sl-color-white)' },
    '.cm-gutters': { backgroundColor: 'var(--sl-color-bg-nav)', color: 'var(--sl-color-gray-3)', border: 'none' },
    '.cm-activeLine, .cm-activeLineGutter': { backgroundColor: 'var(--sl-color-gray-6)' },
    '&.cm-focused .cm-selectionBackground, .cm-selectionBackground': { backgroundColor: 'var(--sl-color-accent-low)' },
    '&.cm-focused': { outline: 'none' },
  });

  onMount(() => {
    editor = new EditorView({
      doc: codigo.trim(),
      parent: contenedor,
      extensions: [
        // Ctrl+Enter (o Cmd+Enter) ejecuta; va antes de basicSetup para tener prioridad.
        keymap.of([{ key: 'Mod-Enter', run: () => { ejecutar(); return true; } }]),
        basicSetup,
        // Tab indenta (BUG-004). Para salir del editor con teclado: Esc y después Tab.
        keymap.of([indentWithTab]),
        // Indentación de 4 espacios, como pide PEP 8 (BUG-003).
        indentUnit.of('    '),
        EditorState.tabSize.of(4),
        python(),
        syntaxHighlighting(resaltado),
        tema,
      ],
    });
  });

  onDestroy(() => {
    editor?.destroy();
    worker?.terminate();
  });

  // Agrega partes de salida, junta las del mismo tipo y recorta si se pasa del máximo.
  async function agregarSalida(partes) {
    const cercaDelFinal = panelSalida &&
      panelSalida.scrollHeight - panelSalida.scrollTop - panelSalida.clientHeight < 40;

    const nueva = salida.map((p) => ({ ...p }));
    for (const parte of partes) {
      const ultima = nueva[nueva.length - 1];
      if (ultima && ultima.esError === parte.esError) ultima.texto += parte.texto;
      else nueva.push({ ...parte });
    }
    let total = nueva.reduce((suma, p) => suma + p.texto.length, 0);
    while (total > MAX_CARACTERES) {
      const sobra = total - MAX_CARACTERES;
      if (nueva[0].texto.length <= sobra) {
        total -= nueva.shift().texto.length;
      } else {
        // Corta desde el siguiente salto de línea, para no mostrar media línea.
        let corte = nueva[0].texto.indexOf('\n', sobra);
        corte = corte === -1 ? sobra : corte + 1;
        nueva[0].texto = nueva[0].texto.slice(corte);
        total -= corte;
      }
      recortada = true;
    }
    salida = nueva;

    // Si el usuario estaba mirando el final, lo sigue mostrando.
    if (cercaDelFinal) {
      await tick();
      panelSalida.scrollTop = panelSalida.scrollHeight;
    }
  }

  function crearWorker() {
    worker = new Worker(new URL('../lib/python-worker.js', import.meta.url), { type: 'module' });
    worker.onmessage = ({ data }) => {
      if (data.tipo === 'cargando') estado = 'cargando';
      else if (data.tipo === 'listo') { estado = 'ejecutando'; yaCargoUnaVez = true; }
      else if (data.tipo === 'salida') agregarSalida(data.partes);
      else if (data.tipo === 'fin') estado = 'inactivo';
    };
    worker.onerror = () => {
      agregarSalida([{ texto: 'No se pudo iniciar Python. Recargá la página e intentá de nuevo.\n', esError: true }]);
      estado = 'inactivo';
    };
  }

  function ejecutar() {
    if (estado !== 'inactivo') return;
    if (!worker) crearWorker();
    salida = [];
    recortada = false;
    ejecutado = true;
    estado = 'ejecutando';
    worker.postMessage({ tipo: 'ejecutar', codigo: editor.state.doc.toString() });
  }

  // Corta la ejecución matando el worker; el próximo "Ejecutar" crea uno nuevo.
  function detener() {
    worker?.terminate();
    worker = null;
    agregarSalida([{ texto: 'Ejecución detenida.\n', esError: true }]);
    estado = 'inactivo';
  }
</script>

<div class="editor-python not-content" data-pagefind-ignore>
  <div class="codigo" bind:this={contenedor}></div>

  <div class="barra">
    {#if estado === 'inactivo'}
      <button class="ejecutar" onclick={ejecutar} title="Ctrl+Enter">▶&#xFE0E; Ejecutar</button>
    {:else}
      <button class="detener" onclick={detener}>■&#xFE0E; Detener</button>
    {/if}
    <span class="estado" aria-live="polite">
      {#if estado === 'cargando'}{yaCargoUnaVez ? 'Preparando Python…' : 'Cargando Python (solo la primera vez)…'}{/if}
      {#if estado === 'ejecutando'}Ejecutando…{/if}
    </span>
    <span class="ayuda">Ctrl+Enter ejecuta · Tab indenta · Esc y Tab sale</span>
  </div>

  <pre class="salida" aria-label="Salida del programa" bind:this={panelSalida}>{#if recortada}<span class="aviso">… (salida muy larga: se muestran solo las últimas líneas)
</span>{/if}{#if salida.length === 0}<span class="vacio">{ejecutado && estado === 'inactivo' ? '(El programa terminó sin imprimir nada.)' : 'La salida aparece acá.'}</span>{/if}{#each salida as parte}<span class:error={parte.esError}>{parte.texto}</span>{/each}</pre>
</div>

<style>
  .editor-python {
    /* Colores del resaltado (modo oscuro por defecto). */
    --cm-palabra: #c792ea;
    --cm-texto: #c3e88d;
    --cm-numero: #f78c6c;
    --cm-funcion: #82aaff;
    border: 1px solid var(--sl-color-gray-5);
    border-radius: 0.5rem;
    overflow: hidden;
    margin-block: 1.5rem;
  }
  /* Modo claro de Starlight. */
  :global([data-theme='light']) .editor-python {
    --cm-palabra: #7c3aed;
    --cm-texto: #15803d;
    --cm-numero: #c2410c;
    --cm-funcion: #1d4ed8;
  }
  .barra {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem 0.75rem;
    padding: 0.5rem 0.75rem;
    border-block: 1px solid var(--sl-color-gray-5);
    background: var(--sl-color-gray-6);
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
  /* Colores "high" + texto invertido: contraste alto en modo claro y oscuro (BUG-005). */
  .ejecutar {
    background: var(--sl-color-accent-high);
    color: var(--sl-color-text-invert);
  }
  .detener {
    background: var(--sl-color-red-high);
    color: var(--sl-color-text-invert);
  }
  .estado {
    font-size: 0.8rem;
    color: var(--sl-color-gray-2);
  }
  .ayuda {
    margin-left: auto;
    font-size: 0.75rem;
    color: var(--sl-color-gray-2);
  }
  .salida {
    margin: 0;
    padding: 0.75rem;
    min-height: 4rem;
    max-height: 16rem;
    overflow: auto;
    font-family: var(--__sl-font-mono, monospace);
    font-size: 0.85rem;
    white-space: pre-wrap;
    line-height: 1.5;
    background: var(--sl-color-bg);
    color: var(--sl-color-white);
  }
  .vacio,
  .aviso {
    color: var(--sl-color-gray-3);
  }
  .error {
    color: var(--sl-color-red-high);
  }
</style>
