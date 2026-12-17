// Web Worker que ejecuta Python con Pyodide, separado de la página.
// Así la página no se congela, y un bucle infinito se corta con worker.terminate().
//
// Mensajes que recibe:  { tipo: 'ejecutar', codigo }
// Mensajes que envía:   { tipo: 'cargando' } · { tipo: 'listo' }
//                       { tipo: 'salida', texto } · { tipo: 'error', texto } · { tipo: 'fin' }

// Pyodide se sirve desde el propio sitio (public/pyodide/, ver scripts/copiar-pyodide.mjs).
const indexURL = `${import.meta.env.BASE_URL}pyodide/`.replace(/\/+/g, '/');

let pyodideListo = null; // promesa de carga (se crea una sola vez)

function cargarPyodide() {
  if (!pyodideListo) {
    pyodideListo = (async () => {
      postMessage({ tipo: 'cargando' });
      // @vite-ignore: el archivo está en public/, Vite no debe procesarlo.
      const { loadPyodide } = await import(/* @vite-ignore */ `${indexURL}pyodide.mjs`);
      const pyodide = await loadPyodide({ indexURL });

      // Cada línea que imprime Python se manda a la página.
      pyodide.setStdout({ batched: (linea) => postMessage({ tipo: 'salida', texto: linea + '\n' }) });
      pyodide.setStderr({ batched: (linea) => postMessage({ tipo: 'error', texto: linea + '\n' }) });

      // input() necesita pedir datos a la página; por ahora avisa que no está disponible.
      pyodide.runPython(`
import builtins
def _input_no_disponible(*args, **kwargs):
    raise RuntimeError("input() todavía no está disponible en este editor")
builtins.input = _input_no_disponible
`);

      postMessage({ tipo: 'listo' });
      return pyodide;
    })();
    // Si la carga falla (por ejemplo, sin internet), se reintenta en la próxima ejecución.
    pyodideListo.catch(() => { pyodideListo = null; });
  }
  return pyodideListo;
}

// Deja solo la parte del error que corresponde al código del usuario,
// sin las líneas internas de Pyodide.
function limpiarError(mensaje) {
  const lineas = mensaje.split('\n');
  const inicio = lineas.findIndex((l) => l.includes('File "<exec>"'));
  if (inicio === -1) return mensaje;
  return [lineas[0], ...lineas.slice(inicio)].join('\n');
}

self.onmessage = async (evento) => {
  if (evento.data.tipo !== 'ejecutar') return;
  try {
    const pyodide = await cargarPyodide();
    // Diccionario nuevo en cada ejecución: no quedan variables de la vez anterior.
    const variables = pyodide.globals.get('dict')();
    try {
      await pyodide.runPythonAsync(evento.data.codigo, { globals: variables });
    } finally {
      variables.destroy();
    }
  } catch (error) {
    postMessage({ tipo: 'error', texto: limpiarError(String(error.message ?? error)) });
  }
  postMessage({ tipo: 'fin' });
};
