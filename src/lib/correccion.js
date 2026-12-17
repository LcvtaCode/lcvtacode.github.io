// Corrección de ejercicios (D-022), sin interfaz: la usa Ejercicio.svelte.
// Las pruebas las corre python-worker.js (mensaje 'probar'); acá se comparan
// respuestas y se arman los mensajes que ve el usuario.

export const HUECO = '___';

// Líneas de un texto sin espacios al final de cada una ni líneas vacías al final.
function lineasNormalizadas(texto) {
  const lineas = texto.replaceAll('\r\n', '\n').split('\n').map((linea) => linea.trimEnd());
  while (lineas.length > 0 && lineas[lineas.length - 1] === '') lineas.pop();
  return lineas;
}

// Compara la respuesta de "predecir" con la salida esperada.
// Devuelve { correcto: true } o { correcto: false, linea, escrito, esperado }
// con la primera línea distinta (contada desde 1; null si falta o sobra).
export function compararSalida(respuesta, esperada) {
  const escritas = lineasNormalizadas(respuesta);
  const esperadas = lineasNormalizadas(esperada);
  const largo = Math.max(escritas.length, esperadas.length);
  for (let i = 0; i < largo; i++) {
    if (escritas[i] !== esperadas[i]) {
      return { correcto: false, linea: i + 1, escrito: escritas[i] ?? null, esperado: esperadas[i] ?? null };
    }
  }
  return { correcto: true };
}

// Mensaje para una respuesta de "predecir" que no coincide.
export function describirDiferencia({ linea, escrito, esperado }) {
  if (escrito === null) return `Falta la línea ${linea}: el programa imprime \`${esperado}\`.`;
  if (esperado === null) return `Sobra la línea ${linea} (\`${escrito}\`): el programa imprime menos líneas.`;
  return `Línea ${linea}: pusiste \`${escrito}\`, el programa imprime \`${esperado}\`.`;
}

// Cuántos huecos ___ quedan sin completar en el código.
export function contarHuecos(codigo) {
  return codigo.split(HUECO).length - 1;
}

// Mensaje de una prueba. `resultado` viene de python-worker.js:
// { llamada, esperado, ok, obtenido } o { llamada, esperado, error }.
export function describirPrueba(resultado) {
  if (resultado.error) return `${resultado.llamada} dio error: ${resultado.error}`;
  if (resultado.ok) return `${resultado.llamada} devolvió ${resultado.obtenido}`;
  return `${resultado.llamada} devolvió ${resultado.obtenido}, se esperaba ${resultado.esperado}`;
}

// Resumen al final de las pruebas.
export function resumirPruebas(resultados) {
  const total = resultados.length;
  const bien = resultados.filter((r) => r.ok).length;
  if (bien === total) return `¡Pasaste ${total === 1 ? 'la prueba' : `las ${total} pruebas`}!`;
  return `Pasaste ${bien} de ${total} pruebas.`;
}

// ¿Ya se puede ofrecer la solución? (D-023) Después de ver todas las pistas,
// de resolver el ejercicio o, si no tiene pistas, del primer intento.
export function puedeVerSolucion({ pistasVistas, totalPistas, intentos, resuelto }) {
  if (resuelto) return true;
  if (totalPistas > 0) return pistasVistas >= totalPistas;
  return intentos > 0;
}

