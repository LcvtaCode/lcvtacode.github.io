// Editor de código con CodeMirror, compartido por EditorPython.svelte y
// Ejercicio.svelte (D-022). Solo arma el editor; ejecutar es tarea de cada componente.
import { EditorView, basicSetup } from 'codemirror';
import { keymap } from '@codemirror/view';
import { EditorState } from '@codemirror/state';
import { indentWithTab } from '@codemirror/commands';
import { python } from '@codemirror/lang-python';
import { HighlightStyle, syntaxHighlighting, indentUnit } from '@codemirror/language';
import { tags } from '@lezer/highlight';
import '../styles/editor.css';

// Colores del resaltado: variables de src/styles/editor.css (modo claro y oscuro).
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

// Crea un editor de Python dentro de `contenedor`.
// alEjecutar: se llama con Ctrl+Enter (o Cmd+Enter).
// etiqueta: nombre accesible del área de texto (lectores de pantalla).
export function crearEditorPython({ contenedor, codigo = '', alEjecutar = () => {}, etiqueta = 'Código en Python' }) {
  return new EditorView({
    doc: codigo,
    parent: contenedor,
    extensions: [
      // Ctrl+Enter ejecuta; va antes de basicSetup para tener prioridad.
      keymap.of([{ key: 'Mod-Enter', run: () => { alEjecutar(); return true; } }]),
      basicSetup,
      // Tab indenta (BUG-004). Para salir del editor con teclado: Esc y después Tab.
      keymap.of([indentWithTab]),
      // Indentación de 4 espacios, como pide PEP 8 (BUG-003).
      indentUnit.of('    '),
      EditorState.tabSize.of(4),
      python(),
      syntaxHighlighting(resaltado),
      tema,
      EditorView.contentAttributes.of({ 'aria-label': etiqueta }),
    ],
  });
}
