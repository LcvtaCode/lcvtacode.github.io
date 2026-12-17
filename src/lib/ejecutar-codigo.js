// Ejecuta un programa de Python o JavaScript en su Web Worker (D-021) y avisa
// lo que pasa. Lo usa el comparador (src/components/Comparador.astro).
//
// Python se ejecuta en un solo worker que se reutiliza (cargar Pyodide tarda);
// si ya hay una ejecución en curso, la siguiente espera su turno.
// JavaScript usa un worker nuevo por ejecución (es instantáneo de crear).

export const LENGUAJES_EJECUTABLES = ['python', 'javascript'];

// Segundos que puede tardar un programa (sin contar la carga de Pyodide).
export const LIMITE_SEGUNDOS = 5;

const crearWorker = {
  python: () => new Worker(new URL('./python-worker.js', import.meta.url), { type: 'module' }),
  javascript: () => new Worker(new URL('./js-worker.js', import.meta.url), { type: 'module' }),
};

let workerPython = null;
let pyodideCargado = false; // python-worker.js avisa 'listo' solo la primera vez
let colaPython = Promise.resolve();

// Corre `codigo` y llama a:
//   alEstado('cargando' | 'ejecutando')  cuando cambia lo que está pasando,
//   alSalida([{ texto, esError }])       cada vez que el programa imprime.
// Devuelve una promesa que se cumple al terminar (también si se cortó).
export function ejecutarCodigo(lenguaje, codigo, { alEstado = () => {}, alSalida = () => {} } = {}) {
  if (!LENGUAJES_EJECUTABLES.includes(lenguaje)) {
    return Promise.reject(new Error(`No se puede ejecutar ${lenguaje} en el navegador`));
  }
  if (lenguaje === 'javascript') {
    return correr(crearWorker.javascript(), codigo, alEstado, alSalida, { descartar: true });
  }
  // Python: en fila, sobre el mismo worker.
  const turno = colaPython.then(() => {
    if (!workerPython) workerPython = crearWorker.python();
    return correr(workerPython, codigo, alEstado, alSalida, { descartar: false });
  });
  colaPython = turno.catch(() => {});
  return turno;
}

function correr(worker, codigo, alEstado, alSalida, { descartar }) {
  return new Promise((resolver) => {
    let temporizador = null;
    const esPython = worker === workerPython;

    // El límite de tiempo cuenta desde que el programa empieza, no durante la carga de Pyodide.
    function iniciarReloj() {
      clearTimeout(temporizador);
      temporizador = setTimeout(() => {
        olvidarWorker();
        alSalida([{ texto: `Se cortó: tardó más de ${LIMITE_SEGUNDOS} s (¿un bucle infinito?)\n`, esError: true }]);
        terminar();
      }, LIMITE_SEGUNDOS * 1000);
    }

    function olvidarWorker() {
      worker.terminate();
      if (esPython) {
        workerPython = null;
        pyodideCargado = false;
      }
    }

    function terminar() {
      clearTimeout(temporizador);
      worker.onmessage = null;
      worker.onerror = null;
      if (descartar) worker.terminate();
      resolver();
    }

    worker.onmessage = ({ data }) => {
      if (data.tipo === 'cargando') alEstado('cargando');
      else if (data.tipo === 'listo') {
        if (esPython) pyodideCargado = true;
        alEstado('ejecutando');
        iniciarReloj();
      } else if (data.tipo === 'salida') alSalida(data.partes);
      else if (data.tipo === 'fin') terminar();
    };
    worker.onerror = () => {
      olvidarWorker();
      alSalida([{ texto: 'No se pudo ejecutar. Recargá la página e intentá de nuevo.\n', esError: true }]);
      terminar();
    };
    alEstado('ejecutando');
    if (!esPython || pyodideCargado) iniciarReloj();
    worker.postMessage({ tipo: 'ejecutar', codigo });
  });
}
