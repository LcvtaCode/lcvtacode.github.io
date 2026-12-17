<script>
  // Editor de Python: CodeMirror para escribir, Pyodide (en un Web Worker) para ejecutar.
  import { onMount, onDestroy } from 'svelte';
  import { EditorView, basicSetup } from 'codemirror';
  import { keymap } from '@codemirror/view';
  import { python } from '@codemirror/lang-python';
  import { HighlightStyle, syntaxHighlighting } from '@codemirror/language';
  import { tags } from '@lezer/highlight';

  // Código inicial que muestra el editor.
  let { codigo = 'print("¡Hola, LcvtaCode!")' } = $props();

  let contenedor;        // div donde se monta CodeMirror
  let editor;            // instancia de EditorView
  let worker = null;     // Web Worker con Pyodide (se crea en la primera ejecución)

  // Estado visible: 'inactivo' | 'cargando' | 'ejecutando'
  let estado = $state('inactivo');
  let salida = $state([]); // lista de { texto, esError }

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

  function crearWorker() {
    worker = new Worker(new URL('../lib/python-worker.js', import.meta.url), { type: 'module' });
    worker.onmessage = ({ data }) => {
      if (data.tipo === 'cargando') estado = 'cargando';
      else if (data.tipo === 'listo') estado = 'ejecutando';
      else if (data.tipo === 'salida') salida.push({ texto: data.texto, esError: false });
      else if (data.tipo === 'error') salida.push({ texto: data.texto, esError: true });
      else if (data.tipo === 'fin') estado = 'inactivo';
    };
    worker.onerror = () => {
      salida.push({ texto: 'No se pudo iniciar Python. Recargá la página e intentá de nuevo.\n', esError: true });
      estado = 'inactivo';
    };
  }

  function ejecutar() {
    if (estado !== 'inactivo') return;
    if (!worker) crearWorker();
    salida = [];
    estado = 'ejecutando';
    worker.postMessage({ tipo: 'ejecutar', codigo: editor.state.doc.toString() });
  }

  // Corta la ejecución matando el worker; el próximo "Ejecutar" crea uno nuevo.
  function detener() {
    worker?.terminate();
    worker = null;
    salida.push({ texto: 'Ejecución detenida.\n', esError: true });
    estado = 'inactivo';
  }
</script>

<div class="editor-python not-content">
  <div class="codigo" bind:this={contenedor}></div>

  <div class="barra">
    {#if estado === 'inactivo'}
      <button class="ejecutar" onclick={ejecutar} title="Ctrl+Enter">▶&#xFE0E; Ejecutar</button>
    {:else}
      <button class="detener" onclick={detener}>■&#xFE0E; Detener</button>
    {/if}
    <span class="estado" aria-live="polite">
      {#if estado === 'cargando'}Cargando Python (solo la primera vez)…{/if}
      {#if estado === 'ejecutando'}Ejecutando…{/if}
    </span>
  </div>

  <pre class="salida" aria-label="Salida del programa">{#if salida.length === 0}<span class="vacio">La salida aparece acá.</span>{/if}{#each salida as parte}<span class:error={parte.esError}>{parte.texto}</span>{/each}</pre>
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
    align-items: center;
    gap: 0.75rem;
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
  .ejecutar {
    background: var(--sl-color-accent);
    color: var(--sl-color-black);
  }
  .detener {
    background: var(--sl-color-red);
    color: var(--sl-color-white);
  }
  .estado {
    font-size: 0.8rem;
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
  .vacio {
    color: var(--sl-color-gray-3);
  }
  .error {
    color: var(--sl-color-red-high);
  }
</style>
