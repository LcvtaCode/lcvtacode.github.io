// Ejecuta un programa de Python o JavaScript en su Web Worker (D-021) y avisa
// lo que pasa. Lo usan el comparador (src/components/Comparador.astro) y los
// ejercicios (src/components/Ejercicio.svelte, que además corre pruebas, D-022).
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
//   alSalida([{ texto, esError, sistema? }]) cada vez que el programa imprime
//                                        (sistema: true en los avisos propios, como el corte por tiempo).
// Devuelve una promesa que se cumple al terminar (también si se cortó).
export function ejecutarCodigo(lenguaje, codigo, { alEstado = () => {}, alSalida = () => {} } = {}) {
  if (!LENGUAJES_EJECUTABLES.includes(lenguaje)) {
    return Promise.reject(new Error(`No se puede ejecutar ${lenguaje} en el navegador`));
  }
  const mensaje = { tipo: 'ejecutar', codigo };
  if (lenguaje === 'javascript') {
    return correr(crearWorker.javascript(), mensaje, alEstado, alSalida, { descartar: true }).then(() => {});
  }
  return enFilaPython(mensaje, alEstado, alSalida).then(() => {});
}

// Corre las pruebas de un ejercicio de Python (mensaje 'probar' de python-worker.js).
// Se cumple con los datos del worker: { pruebas: [...] }, { error }, { falta_funcion: true },
// o { cortado: true } si tardó demasiado o el worker falló.
export function probarCodigo(codigo, funcion, pruebas, { alEstado = () => {}, alSalida = () => {} } = {}) {
  return enFilaPython({ tipo: 'probar', codigo, funcion, pruebas }, alEstado, alSalida);
}

// Python: en fila, sobre el mismo worker.
function enFilaPython(mensaje, alEstado, alSalida) {
  const turno = colaPython.then(() => {
    if (!workerPython) workerPython = crearWorker.python();
    return correr(workerPython, mensaje, alEstado, alSalida, { descartar: false });
  });
  colaPython = turno.catch(() => {});
  return turno;
}

function correr(worker, mensaje, alEstado, alSalida, { descartar }) {
  return new Promise((resolver) => {
    let resultado = { cortado: true }; // si llega 'resultado', se reemplaza
    let temporizador = null;
    const esPython = worker === workerPython;

    // El límite de tiempo cuenta desde que el programa empieza, no durante la carga de Pyodide.
    function iniciarReloj() {
      clearTimeout(temporizador);
      temporizador = setTimeout(() => {
        olvidarWorker();
        alSalida([{ texto: `Se cortó: tardó más de ${LIMITE_SEGUNDOS} s (¿un bucle infinito?)\n`, esError: true, sistema: true }]);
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
      resolver(resultado);
    }

    worker.onmessage = ({ data }) => {
      if (data.tipo === 'cargando') alEstado('cargando');
      else if (data.tipo === 'listo') {
        if (esPython) pyodideCargado = true;
        alEstado('ejecutando');
        iniciarReloj();
      } else if (data.tipo === 'salida') alSalida(data.partes);
      else if (data.tipo === 'resultado') resultado = data.datos;
      else if (data.tipo === 'fin') terminar();
    };
    worker.onerror = () => {
      olvidarWorker();
      alSalida([{ texto: 'No se pudo ejecutar. Recargá la página e intentá de nuevo.\n', esError: true, sistema: true }]);
      terminar();
    };
    alEstado('ejecutando');
    if (!esPython || pyodideCargado) iniciarReloj();
    try {
      worker.postMessage(mensaje);
    } catch (error) {
      // Por ejemplo, un dato que el navegador no sabe copiar al worker (DataCloneError):
      // se avisa y se termina, en vez de quedar "ejecutando" para siempre.
      console.error(error);
      alSalida([{ texto: 'No se pudo ejecutar. Recargá la página e intentá de nuevo.\n', esError: true, sistema: true }]);
      resultado = { error: 'No se pudo enviar el código a Python. Recargá la página e intentá de nuevo.' };
      terminar();
    }
  });
}
