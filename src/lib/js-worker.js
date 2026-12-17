// Web Worker que ejecuta JavaScript del comparador (D-021), separado de la página.
// Mismo protocolo que python-worker.js, para que ejecutar-codigo.js los trate igual:
//
// Mensajes que recibe:  { tipo: 'ejecutar', codigo }
// Mensajes que envía:   { tipo: 'listo' } · { tipo: 'salida', partes: [{ texto, esError }] } · { tipo: 'fin' }
//
// Un bucle infinito no se puede cortar desde adentro: la página mata el worker
// con worker.terminate() si tarda demasiado.
import { formatearArgumentos } from './js-formato.js';

// La salida se manda en lotes, como en python-worker.js (BUG-001). Mientras el
// programa corre no se atienden temporizadores: se decide en cada escritura.
// Así, si un bucle infinito obliga a matar el worker, lo impreso antes ya llegó.
const INTERVALO_ENVIO_MS = 50;
let partes = [];
let ultimoEnvio = -Infinity; // así la primera escritura se manda enseguida

function agregarSalida(texto, esError) {
  const ultima = partes[partes.length - 1];
  if (ultima && ultima.esError === esError) ultima.texto += texto;
  else partes.push({ texto, esError });
  if (performance.now() - ultimoEnvio >= INTERVALO_ENVIO_MS) enviarSalida();
}

function enviarSalida() {
  if (partes.length > 0) postMessage({ tipo: 'salida', partes });
  partes = [];
  ultimoEnvio = performance.now();
}

// console.log y compañía escriben en la salida del comparador.
const escribir = (esError) => (...argumentos) => agregarSalida(formatearArgumentos(argumentos) + '\n', esError);
console.log = escribir(false);
console.info = escribir(false);
console.warn = escribir(true);
console.error = escribir(true);

self.onmessage = (evento) => {
  if (evento.data.tipo !== 'ejecutar') return;
  postMessage({ tipo: 'listo' });
  partes = [];
  ultimoEnvio = -Infinity;
  try {
    // El programa corre como el cuerpo de una función: sus variables no quedan
    // para la próxima ejecución (igual que el diccionario nuevo de Python).
    new Function(evento.data.codigo)();
  } catch (error) {
    agregarSalida(`${error?.name ?? 'Error'}: ${error?.message ?? error}\n`, true);
  } finally {
    enviarSalida();
    postMessage({ tipo: 'fin' });
  }
};
