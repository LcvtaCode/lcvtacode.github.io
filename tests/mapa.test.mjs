// Tests de src/lib/mapa.js con el runner que trae Node (sin dependencias).
// Correr con: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  calcularNiveles,
  calcularPosiciones,
  coincideConFiltro,
  lenguajesUsados,
} from '../src/lib/mapa.js';

// Datos chicos con la misma forma que src/generated/mapa.json.
const tema = (id, rama, depende_de = [], lenguajes = ['python']) => ({ id, rama, depende_de, lenguajes });
const TEMAS = [
  tema('bucles', 'lenguajes', [], ['c', 'javascript', 'python']),
  tema('listas', 'lenguajes', ['bucles'], ['c', 'javascript', 'python']),
  tema('busqueda-binaria', 'algoritmos', ['bucles', 'listas'], ['c', 'javascript', 'python']),
  tema('logaritmos', 'matematica', ['bucles']),
];

test('cada tema queda un nivel debajo de su requisito más profundo', () => {
  const niveles = calcularNiveles(TEMAS);
  assert.equal(niveles.get('bucles'), 0);
  assert.equal(niveles.get('listas'), 1);
  assert.equal(niveles.get('logaritmos'), 1);
  // Depende de bucles (0) y de listas (1): va en el 2, no en el 1.
  assert.equal(niveles.get('busqueda-binaria'), 2);
});

test('las posiciones ponen una fila por nivel, centrada', () => {
  const posiciones = calcularPosiciones(TEMAS, { separacionX: 100, separacionY: 50 });
  assert.deepEqual(posiciones.get('bucles'), { x: 0, y: 0 });
  assert.equal(posiciones.get('listas').y, 50);
  assert.equal(posiciones.get('busqueda-binaria').y, 100);
  // Dos temas en el nivel 1: uno a cada lado del centro.
  assert.equal(posiciones.get('listas').x + posiciones.get('logaritmos').x, 0);
});

test('las posiciones no dependen del orden de entrada', () => {
  const alReves = calcularPosiciones([...TEMAS].reverse());
  assert.deepEqual(alReves, calcularPosiciones(TEMAS));
});

test('lenguajesUsados respeta el orden Python, JavaScript, C', () => {
  assert.deepEqual(lenguajesUsados(TEMAS), ['python', 'javascript', 'c']);
  assert.deepEqual(lenguajesUsados([tema('x', 'ia', [], ['c'])]), ['c']);
});

test('el filtro exige rama activa y, si se elige, el lenguaje', () => {
  const todas = ['lenguajes', 'algoritmos', 'matematica', 'ia'];
  const logaritmos = TEMAS[3];
  assert.equal(coincideConFiltro(logaritmos, { ramas: todas, lenguaje: 'todos' }), true);
  assert.equal(coincideConFiltro(logaritmos, { ramas: todas, lenguaje: 'python' }), true);
  assert.equal(coincideConFiltro(logaritmos, { ramas: todas, lenguaje: 'c' }), false);
  assert.equal(coincideConFiltro(logaritmos, { ramas: ['lenguajes'], lenguaje: 'todos' }), false);
  assert.equal(coincideConFiltro(logaritmos, { ramas: [], lenguaje: 'todos' }), false);
});
