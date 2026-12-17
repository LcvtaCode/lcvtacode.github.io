// Tests de src/lib/js-formato.js. Correr con: npm test
// Se compara con lo que imprime Node, que es lo que usa el verificador (D-021).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { inspect } from 'node:util';
import { formatearArgumentos } from '../src/lib/js-formato.js';

test('textos y números se imprimen como en Node', () => {
  assert.equal(formatearArgumentos(['Promedio:', 7.5]), 'Promedio: 7.5');
  assert.equal(formatearArgumentos([1, -1, 0.1 + 0.2]), '1 -1 0.30000000000000004');
  assert.equal(formatearArgumentos([null, undefined, true]), 'null undefined true');
});

test('arreglos y objetos se imprimen como en Node', () => {
  const casos = [[1, 2, 3], [], ['a', 'b'], { a: 1, b: 'x' }, {}, [[1], { c: [2] }]];
  for (const caso of casos) {
    assert.equal(formatearArgumentos([caso]), inspect(caso), JSON.stringify(caso));
  }
});

test('referencias circulares no cuelgan', () => {
  const lista = [1];
  lista.push(lista);
  assert.equal(formatearArgumentos([lista]), '[ 1, [Circular] ]');
});
