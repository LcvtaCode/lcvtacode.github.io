// Web Worker que ejecuta Python con Pyodide, separado de la página.
// Así la página no se congela, y un bucle infinito se corta con worker.terminate().
//
// Mensajes que recibe:  { tipo: 'ejecutar', codigo }
// Mensajes que envía:   { tipo: 'cargando' } · { tipo: 'listo' }
//                       { tipo: 'salida', partes: [{ texto, esError }] } · { tipo: 'fin' }

// Pyodide se sirve desde el propio sitio (public/pyodide/, ver scripts/copiar-pyodide.mjs).
const indexURL = `${import.meta.env.BASE_URL}pyodide/`.replace(/\/+/g, '/');

// La salida se junta y se manda en lotes: mandar un mensaje por cada print
// congelaba la página con programas que imprimen miles de líneas (BUG-001).
const INTERVALO_ENVIO_MS = 50;
let pendientes = [];      // partes de salida que todavía no se mandaron
let ultimoEnvio = 0;

function agregarSalida(texto, esError) {
  const ultima = pendientes[pendientes.length - 1];
  if (ultima && ultima.esError === esError) ultima.texto += texto;
  else pendientes.push({ texto, esError });
  // Mientras Python corre, el worker no atiende temporizadores: se decide acá si toca mandar.
  if (performance.now() - ultimoEnvio >= INTERVALO_ENVIO_MS) enviarSalida();
}

function enviarSalida() {
  if (pendientes.length > 0) postMessage({ tipo: 'salida', partes: pendientes });
  pendientes = [];
  ultimoEnvio = performance.now();
}

// Recibe los bytes que escribe Python y los pasa a texto (respetando tildes y emojis).
function crearEscritor(esError) {
  const decodificador = new TextDecoder();
  return {
    isatty: true, // así Python vacía la salida en cada línea, como en una terminal
    write(bytes) {
      agregarSalida(decodificador.decode(bytes, { stream: true }), esError);
      return bytes.length;
    },
  };
}

let pyodideListo = null; // promesa de carga (se crea una sola vez)

function cargarPyodide() {
  if (!pyodideListo) {
    pyodideListo = (async () => {
      postMessage({ tipo: 'cargando' });
      // @vite-ignore: el archivo está en public/, Vite no debe procesarlo.
      const { loadPyodide } = await import(/* @vite-ignore */ `${indexURL}pyodide.mjs`);
      const pyodide = await loadPyodide({ indexURL });

      pyodide.setStdout(crearEscritor(false));
      pyodide.setStderr(crearEscritor(true));

      // input() necesita pedir datos a la página; por ahora avisa que no está disponible.
      // Se define con otro nombre de archivo para que no aparezca en los errores (BUG-007).
      pyodide.runPython(`
import builtins
def _input_no_disponible(*args, **kwargs):
    raise RuntimeError("input() todavía no está disponible en este editor")
builtins.input = _input_no_disponible
`, { filename: '<lcvtacode>' });

      postMessage({ tipo: 'listo' });
      return pyodide;
    })();
    // Si la carga falla (por ejemplo, sin internet), se reintenta en la próxima ejecución.
    pyodideListo.catch(() => { pyodideListo = null; });
  }
  return pyodideListo;
}

// Deja solo la parte del error que corresponde al código del usuario:
// saca las líneas internas de Pyodide y traduce los casos más comunes.
function limpiarError(mensaje) {
  const lineas = mensaje.trimEnd().split('\n');
  const resultado = [];
  let saltando = false;
  for (const linea of lineas) {
    if (linea.startsWith('  File "')) {
      // Solo se muestran los pasos por el código del usuario (<exec>).
      saltando = !linea.startsWith('  File "<exec>"');
      if (!saltando) resultado.push(linea);
    } else if (linea.startsWith('    ') && saltando) {
      // Línea de código de un paso interno: se omite.
    } else {
      saltando = false;
      resultado.push(linea);
    }
  }

  // Módulo que no está en el editor (BUG-006): mensaje en español, sin instrucciones de Pyodide.
  const iModulo = resultado.findIndex((l) => l.startsWith('ModuleNotFoundError: '));
  if (iModulo !== -1) {
    const nombre = resultado[iModulo].match(/'([^']+)'/)?.[1] ?? 'ese módulo';
    resultado.splice(iModulo, resultado.length - iModulo,
      `ModuleNotFoundError: el módulo '${nombre}' no está disponible en este editor.`,
      'Por ahora podés usar la biblioteca estándar de Python (math, random, json, ...).');
  }
  return resultado.join('\n') + '\n';
}

self.onmessage = async (evento) => {
  if (evento.data.tipo !== 'ejecutar') return;
  let pyodide = null;
  try {
    pyodide = await cargarPyodide();
    // Diccionario nuevo en cada ejecución: no quedan variables de la vez anterior.
    const variables = pyodide.globals.get('dict')();
    try {
      await pyodide.runPythonAsync(evento.data.codigo, { globals: variables });
    } finally {
      variables.destroy();
    }
  } catch (error) {
    agregarSalida(limpiarError(String(error.message ?? error)), true);
  } finally {
    // Vacía lo que Python haya dejado sin salto de línea final (BUG-002).
    try { pyodide?.runPython('import sys\nsys.stdout.flush()\nsys.stderr.flush()'); } catch { /* sin salida pendiente */ }
    enviarSalida();
    postMessage({ tipo: 'fin' });
  }
};
