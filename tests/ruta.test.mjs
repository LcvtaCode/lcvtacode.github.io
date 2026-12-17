// Tests de src/lib/ruta.js. Correr con: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { armarRuta, escribirRutaEnUrl, leerRutaDeUrl } from '../src/lib/ruta.js';

const tema = (id, depende_de = []) => ({ id, rama: 'lenguajes', depende_de, lenguajes: [] });
const TEMAS = [
  tema('bucles'),
  tema('listas', ['bucles']),
  tema('busqueda-binaria', ['bucles', 'listas']),
  tema('logaritmos', ['bucles']),
  tema('tokenizacion', ['listas']),
];
const IDS = TEMAS.map((t) => t.id);

test('la ruta suma los requisitos de cada meta, sin repetir y en orden', () => {
  assert.deepEqual(armarRuta(TEMAS, ['tokenizacion', 'busqueda-binaria', 'logaritmos']), [
    { id: 'bucles', meta: false },
    { id: 'listas', meta: false },
    { id: 'logaritmos', meta: true },
    { id: 'busqueda-binaria', meta: true },
    { id: 'tokenizacion', meta: true },
  ]);
});

test('una meta que es requisito de otra sigue marcada como meta', () => {
  assert.deepEqual(armarRuta(TEMAS, ['busqueda-binaria', 'listas']), [
    { id: 'bucles', meta: false },
    { id: 'listas', meta: true },
    { id: 'busqueda-binaria', meta: true },
  ]);
});

test('sin metas o con ids que no existen, la ruta queda vacía', () => {
  assert.deepEqual(armarRuta(TEMAS, []), []);
  assert.deepEqual(armarRuta(TEMAS, ['no-existe']), []);
});

test('leerRutaDeUrl limpia ids desconocidos, vacíos y repetidos', () => {
  assert.deepEqual(leerRutaDeUrl('?ruta=listas,no-existe,,listas, bucles', IDS), ['listas', 'bucles']);
  assert.deepEqual(leerRutaDeUrl('?otra=1', IDS), []);
  assert.deepEqual(leerRutaDeUrl('', IDS), []);
});

test('escribirRutaEnUrl pone o saca ?ruta= y respeta lo demás', () => {
  assert.equal(
    escribirRutaEnUrl('https://lcvtacode.github.io/mapa/', ['busqueda-binaria', 'logaritmos']),
    'https://lcvtacode.github.io/mapa/?ruta=busqueda-binaria,logaritmos',
  );
  assert.equal(
    escribirRutaEnUrl('https://lcvtacode.github.io/mapa/?x=1&ruta=listas#todos-los-temas', []),
    'https://lcvtacode.github.io/mapa/?x=1#todos-los-temas',
  );
});

test('lo que se escribe en la dirección se vuelve a leer igual', () => {
  const metas = ['tokenizacion', 'bucles'];
  const url = new URL(escribirRutaEnUrl('http://localhost:4321/mapa/', metas));
  assert.deepEqual(leerRutaDeUrl(url.search, IDS), metas);
});
