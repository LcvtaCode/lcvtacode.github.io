// Tests de src/lib/correccion.js. Correr con: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  compararSalida,
  contarHuecos,
  describirDiferencia,
  describirPrueba,
  puedeVerSolucion,
  resumirPruebas,
} from '../src/lib/correccion.js';

test('compararSalida ignora espacios al final, CRLF y líneas vacías al final', () => {
  assert.deepEqual(compararSalida('3 \r\n5\n\n', '3\n5\n'), { correcto: true });
});

test('compararSalida marca la primera línea distinta, la que falta o la que sobra', () => {
  assert.deepEqual(compararSalida('3\n4\n', '3\n5\n'), { correcto: false, linea: 2, escrito: '4', esperado: '5' });
  assert.deepEqual(compararSalida('3', '3\n5\n'), { correcto: false, linea: 2, escrito: null, esperado: '5' });
  assert.deepEqual(compararSalida('3\n5\n6', '3\n5\n'), { correcto: false, linea: 3, escrito: '6', esperado: null });
  // Los espacios al principio sí cuentan (la indentación es parte de la salida).
  assert.equal(compararSalida('  3', '3').correcto, false);
});

test('describirDiferencia explica cada caso', () => {
  assert.equal(describirDiferencia({ linea: 2, escrito: '4', esperado: '5' }), 'Línea 2: pusiste `4`, el programa imprime `5`.');
  assert.equal(describirDiferencia({ linea: 2, escrito: null, esperado: '5' }), 'Falta la línea 2: el programa imprime `5`.');
  assert.equal(
    describirDiferencia({ linea: 3, escrito: '6', esperado: null }),
    'Sobra la línea 3 (`6`): el programa imprime menos líneas.',
  );
});

test('contarHuecos cuenta los ___ que quedan', () => {
  assert.equal(contarHuecos('for i in range(1, ___):\n    x = ___'), 2);
  assert.equal(contarHuecos('for i in range(1, n + 1):'), 0);
});

test('describirPrueba y resumirPruebas arman los mensajes', () => {
  const bien = { llamada: 'sumar_hasta(3)', esperado: '6', ok: true, obtenido: '6' };
  const mal = { llamada: 'sumar_hasta(0)', esperado: '0', ok: false, obtenido: '1' };
  const error = { llamada: 'maximo([-5, -2])', esperado: '-2', error: "NameError: name 'mayr' is not defined (línea 4)" };
  assert.equal(describirPrueba(bien), 'sumar_hasta(3) devolvió 6');
  assert.equal(describirPrueba(mal), 'sumar_hasta(0) devolvió 1, se esperaba 0');
  assert.equal(describirPrueba(error), "maximo([-5, -2]) dio error: NameError: name 'mayr' is not defined (línea 4)");
  assert.equal(resumirPruebas([bien, mal, error]), 'Pasaste 1 de 3 pruebas.');
  assert.equal(resumirPruebas([bien, bien]), '¡Pasaste las 2 pruebas!');
  assert.equal(resumirPruebas([bien]), '¡Pasaste la prueba!');
});

test('puedeVerSolucion: después de todas las pistas, de resolverlo o del primer intento sin pistas', () => {
  const base = { pistasVistas: 0, totalPistas: 2, intentos: 0, resuelto: false };
  assert.equal(puedeVerSolucion(base), false);
  assert.equal(puedeVerSolucion({ ...base, pistasVistas: 1, intentos: 5 }), false);
  assert.equal(puedeVerSolucion({ ...base, pistasVistas: 2 }), true);
  assert.equal(puedeVerSolucion({ ...base, resuelto: true }), true);
  assert.equal(puedeVerSolucion({ ...base, totalPistas: 0 }), false);
  assert.equal(puedeVerSolucion({ ...base, totalPistas: 0, intentos: 1 }), true);
});

