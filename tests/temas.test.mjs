// Tests de src/lib/temas.js. Correr con: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { primerBloque, sidebarDeTemas, temaDeRuta } from '../src/lib/temas.js';

test('temaDeRuta saca el id de la carpeta del tema', () => {
  assert.equal(temaDeRuta('algoritmos/busqueda-binaria/teoria.md'), 'busqueda-binaria');
  assert.equal(temaDeRuta('lenguajes/listas/ejercicios/02-bug.yaml'), 'listas');
  assert.equal(temaDeRuta('ia\\tokenizacion\\tema.yaml'), 'tokenizacion');
});

test('primerBloque devuelve solo el código del primer bloque del lenguaje pedido', () => {
  const md = [
    '## Idea',
    '```javascript',
    'console.log(1)',
    '```',
    '```python',
    'x = 1',
    '',
    'print(x)',
    '```',
    '```python',
    'print(2)',
    '```',
  ].join('\n');
  assert.equal(primerBloque(md), 'x = 1\n\nprint(x)');
  assert.equal(primerBloque(md, 'javascript'), 'console.log(1)');
});

test('primerBloque acepta finales CRLF y devuelve null si no hay bloque o no se cierra', () => {
  assert.equal(primerBloque('```python\r\nprint(1)\r\n```\r\n'), 'print(1)');
  assert.equal(primerBloque('sin código'), null);
  assert.equal(primerBloque('```python\nprint(1)'), null);
});

test('sidebarDeTemas agrupa por rama y ordena por nivel y después por título', () => {
  const mapa = {
    ramas: [
      { id: 'lenguajes', nombre: 'Lenguajes' },
      { id: 'vacia', nombre: 'Vacía' },
      { id: 'algoritmos', nombre: 'Algoritmos' },
    ],
    temas: [
      { id: 'listas', titulo: 'Listas', rama: 'lenguajes', depende_de: ['bucles'] },
      { id: 'busqueda', titulo: 'Búsqueda', rama: 'algoritmos', depende_de: ['listas'] },
      { id: 'bucles', titulo: 'Bucles', rama: 'lenguajes', depende_de: [] },
      { id: 'arreglos', titulo: 'Arreglos', rama: 'lenguajes', depende_de: ['bucles'] },
    ],
  };
  assert.deepEqual(sidebarDeTemas(mapa), [
    {
      label: 'Lenguajes',
      items: [
        { label: 'Bucles', link: '/temas/bucles/' },
        { label: 'Arreglos', link: '/temas/arreglos/' },
        { label: 'Listas', link: '/temas/listas/' },
      ],
    },
    { label: 'Algoritmos', items: [{ label: 'Búsqueda', link: '/temas/busqueda/' }] },
  ]);
});
