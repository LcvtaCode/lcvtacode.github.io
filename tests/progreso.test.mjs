// Tests de src/lib/progreso.js (la parte que no necesita un navegador).
// La lectura y escritura reales en IndexedDB se prueban en la vista previa.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ESTADOS, abrirProgreso, esEstado, estadosDesdeRegistros } from '../src/lib/progreso.js';

test('los tres estados, en orden', () => {
  assert.deepEqual(ESTADOS, ['sin-empezar', 'en-curso', 'dominado']);
});

test('esEstado solo acepta los tres textos conocidos', () => {
  assert.equal(esEstado('en-curso'), true);
  assert.equal(esEstado('terminado'), false);
  assert.equal(esEstado(['dominado']), false);
  assert.equal(esEstado(undefined), false);
});

test('estadosDesdeRegistros arma el Map e ignora registros rotos', () => {
  const estados = estadosDesdeRegistros([
    { id: 'bucles', estado: 'dominado', actualizado: '2026-12-17T10:00:00Z' },
    { id: 'listas', estado: 'en-curso' },
    { id: 'logaritmos', estado: 'aprendido' }, // estado desconocido
    { id: 42, estado: 'dominado' }, // id que no es texto
    null,
    'basura',
  ]);
  assert.deepEqual([...estados], [
    ['bucles', 'dominado'],
    ['listas', 'en-curso'],
  ]);
});

test('estadosDesdeRegistros tolera que no haya registros', () => {
  assert.equal(estadosDesdeRegistros(undefined).size, 0);
});

test('abrirProgreso falla con un aviso claro si no hay IndexedDB', async () => {
  await assert.rejects(abrirProgreso(undefined), /IndexedDB/);
});
