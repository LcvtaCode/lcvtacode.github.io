// Tests de src/lib/progreso.js (la parte que no necesita un navegador).
// La lectura y escritura reales en IndexedDB se prueban en la vista previa.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  ESTADOS,
  abrirProgreso,
  contarResueltos,
  ejerciciosDesdeRegistros,
  esEstado,
  estadoTrasIntento,
  estadosDesdeRegistros,
  normalizarEjercicio,
  sumarIntento,
} from '../src/lib/progreso.js';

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

// --- Ejercicios (H5, D-024) ---

const HORA_1 = '2026-12-17T10:00:00.000Z';
const HORA_2 = '2026-12-17T11:00:00.000Z';

test('sumarIntento arma el primer registro de un ejercicio', () => {
  const registro = sumarIntento(undefined, {
    id: 'bucles-suma', tema: 'bucles', correcto: false, respuesta: 'def f(): pass', ahora: HORA_1,
  });
  assert.deepEqual(registro, {
    id: 'bucles-suma',
    tema: 'bucles',
    resuelto: false,
    intentos: 1,
    fallos: 1,
    ultimoFallo: HORA_1,
    respuesta: 'def f(): pass',
    actualizado: HORA_1,
  });
});

test('sumarIntento: un acierto no borra el último fallo y lo deja resuelto', () => {
  const primero = sumarIntento(undefined, { id: 'e', tema: 't', correcto: false, respuesta: 'a', ahora: HORA_1 });
  const segundo = sumarIntento(primero, { id: 'e', tema: 't', correcto: true, respuesta: 'b', ahora: HORA_2 });
  assert.equal(segundo.resuelto, true);
  assert.equal(segundo.intentos, 2);
  assert.equal(segundo.fallos, 1);
  assert.equal(segundo.ultimoFallo, HORA_1);
  assert.equal(segundo.respuesta, 'b');
  assert.equal(segundo.actualizado, HORA_2);
});

test('sumarIntento: fallar después de resolver cuenta el fallo pero sigue resuelto', () => {
  const resuelto = sumarIntento(undefined, { id: 'e', tema: 't', correcto: true, respuesta: 'a', ahora: HORA_1 });
  const despues = sumarIntento(resuelto, { id: 'e', tema: 't', correcto: false, respuesta: 'b', ahora: HORA_2 });
  assert.equal(despues.resuelto, true);
  assert.equal(despues.fallos, 1);
  assert.equal(despues.ultimoFallo, HORA_2);
});

test('sumarIntento parte de cero si el registro anterior está roto', () => {
  const registro = sumarIntento({ id: 'e', tema: 't', intentos: 'muchos', resuelto: 'sí' }, {
    id: 'e', tema: 't', correcto: true, respuesta: 'x', ahora: HORA_1,
  });
  assert.equal(registro.intentos, 1);
  assert.equal(registro.fallos, 0);
  assert.equal(registro.resuelto, true);
});

test('normalizarEjercicio descarta registros sin id o sin tema y limpia el resto', () => {
  assert.equal(normalizarEjercicio(null), null);
  assert.equal(normalizarEjercicio({ id: 'e' }), null);
  assert.equal(normalizarEjercicio({ id: ['e'], tema: 't' }), null);
  assert.deepEqual(normalizarEjercicio({ id: 'e', tema: 't', intentos: 2, fallos: 5, respuesta: 3 }), {
    id: 'e',
    tema: 't',
    resuelto: false,
    intentos: 2,
    fallos: 2, // nunca más fallos que intentos
    ultimoFallo: null,
    respuesta: null,
    actualizado: null,
  });
});

test('ejerciciosDesdeRegistros arma el Map e ignora registros rotos', () => {
  const ejercicios = ejerciciosDesdeRegistros([
    { id: 'a', tema: 't', resuelto: true, intentos: 1, fallos: 0 },
    { id: 'b' },
    'basura',
  ]);
  assert.deepEqual([...ejercicios.keys()], ['a']);
  assert.equal(ejerciciosDesdeRegistros(undefined).size, 0);
});

test('estadoTrasIntento: el primer intento pasa el tema a en curso, nunca a dominado', () => {
  assert.equal(estadoTrasIntento('sin-empezar'), 'en-curso');
  assert.equal(estadoTrasIntento(undefined), 'en-curso');
  assert.equal(estadoTrasIntento('en-curso'), 'en-curso');
  assert.equal(estadoTrasIntento('dominado'), 'dominado');
});

test('contarResueltos solo cuenta los ejercicios que siguen en el contenido', () => {
  const ejercicios = ejerciciosDesdeRegistros([
    { id: 'a', tema: 't', resuelto: true },
    { id: 'b', tema: 't', resuelto: false },
    { id: 'viejo', tema: 't', resuelto: true },
  ]);
  assert.equal(contarResueltos(ejercicios, ['a', 'b', 'c']), 1);
});
