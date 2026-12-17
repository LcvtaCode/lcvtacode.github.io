// Tests de src/lib/progreso.js (la parte que no necesita un navegador).
// La lectura y escritura reales en IndexedDB se prueban en la vista previa.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  ESTADOS,
  FORMATO_ARCHIVO,
  VERSION_ARCHIVO,
  abrirProgreso,
  armarArchivo,
  combinarEjercicio,
  combinarTema,
  contarResueltos,
  ejerciciosDesdeRegistros,
  leerArchivo,
  normalizarTema,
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

// --- Archivo de progreso (H5, D-025) ---

const ejercicio = (cambios) => normalizarEjercicio({ id: 'e', tema: 't', ...cambios });

test('armarArchivo pone la etiqueta, la versión y solo registros limpios', () => {
  const archivo = armarArchivo({
    temas: [{ id: 'bucles', estado: 'dominado', actualizado: HORA_1 }, { id: 'x', estado: 'raro' }],
    ejercicios: [{ id: 'e', tema: 't', resuelto: true, intentos: 1 }, { id: 'sin-tema' }],
  }, HORA_2);
  assert.equal(archivo.formato, FORMATO_ARCHIVO);
  assert.equal(archivo.version, VERSION_ARCHIVO);
  assert.equal(archivo.exportado, HORA_2);
  assert.deepEqual(archivo.temas, [{ id: 'bucles', estado: 'dominado', actualizado: HORA_1 }]);
  assert.deepEqual(archivo.ejercicios.map((e) => e.id), ['e']);
});

test('leerArchivo acepta lo que arma armarArchivo, pasado por JSON', () => {
  const archivo = armarArchivo({
    temas: [{ id: 'bucles', estado: 'en-curso', actualizado: HORA_1 }],
    ejercicios: [{ id: 'e', tema: 't', resuelto: false, intentos: 2, fallos: 2, respuesta: 'x' }],
  }, HORA_2);
  const leido = leerArchivo(JSON.parse(JSON.stringify(archivo)));
  assert.deepEqual(leido.temas, archivo.temas);
  assert.deepEqual(leido.ejercicios, archivo.ejercicios);
  assert.equal(leido.ignorados, 0);
});

test('leerArchivo cuenta e ignora los registros rotos', () => {
  const leido = leerArchivo({
    formato: FORMATO_ARCHIVO,
    version: 1,
    temas: [{ id: 'a', estado: 'dominado' }, { id: 'b', estado: 'casi' }, null],
    ejercicios: [{ id: 'e', tema: 't' }, 'basura'],
  });
  assert.equal(leido.temas.length, 1);
  assert.equal(leido.ejercicios.length, 1);
  assert.equal(leido.ignorados, 3);
});

test('leerArchivo tolera listas que faltan o no son listas', () => {
  const leido = leerArchivo({ formato: FORMATO_ARCHIVO, version: 1, temas: 'nada' });
  assert.deepEqual(leido, { temas: [], ejercicios: [], ignorados: 0 });
});

test('leerArchivo rechaza lo que no es un progreso de LcvtaCode', () => {
  for (const datos of [null, [], 'hola', { temas: [] }, { formato: 'otra-app', version: 1 }]) {
    assert.throws(() => leerArchivo(datos), /no es un progreso exportado/);
  }
});

test('leerArchivo rechaza versiones sin número o más nuevas', () => {
  assert.throws(() => leerArchivo({ formato: FORMATO_ARCHIVO }), /versión/);
  assert.throws(() => leerArchivo({ formato: FORMATO_ARCHIVO, version: '1' }), /versión/);
  assert.throws(() => leerArchivo({ formato: FORMATO_ARCHIVO, version: VERSION_ARCHIVO + 1 }), /más nueva/);
});

test('las fechas que no se pueden leer cuentan como si faltaran', () => {
  assert.equal(normalizarTema({ id: 'a', estado: 'dominado', actualizado: 'x' }).actualizado, null);
  const e = normalizarEjercicio({ id: 'e', tema: 't', ultimoFallo: 'ayer', actualizado: 42 });
  assert.equal(e.ultimoFallo, null);
  assert.equal(e.actualizado, null);
  // Con eso, una fecha real le gana a una rota al combinar.
  const roto = normalizarTema({ id: 'a', estado: 'dominado', actualizado: 'x' });
  const real = { id: 'a', estado: 'en-curso', actualizado: HORA_1 };
  assert.equal(combinarTema(roto, real), real);
});

test('normalizarTema descarta registros rotos', () => {
  assert.equal(normalizarTema({ id: 'a' }), null);
  assert.deepEqual(normalizarTema({ id: 'a', estado: 'en-curso', extra: 1 }), {
    id: 'a', estado: 'en-curso', actualizado: null,
  });
});

test('combinarTema: gana el estado más reciente, aunque sea "menos avanzado"', () => {
  const viejo = { id: 'a', estado: 'dominado', actualizado: HORA_1 };
  const nuevo = { id: 'a', estado: 'en-curso', actualizado: HORA_2 };
  assert.equal(combinarTema(viejo, nuevo), nuevo);
  assert.equal(combinarTema(nuevo, viejo), nuevo);
  assert.equal(combinarTema(undefined, viejo), viejo);
  // Sin fecha en lo importado, se queda lo actual.
  assert.equal(combinarTema(viejo, { id: 'a', estado: 'sin-empezar', actualizado: null }), viejo);
});

test('combinarEjercicio: resuelto en cualquiera de los dos queda resuelto', () => {
  const actual = ejercicio({ resuelto: true, intentos: 1, fallos: 0, actualizado: HORA_1, respuesta: 'vieja' });
  const importado = ejercicio({ resuelto: false, intentos: 3, fallos: 3, ultimoFallo: HORA_2, actualizado: HORA_2, respuesta: 'nueva' });
  const combinado = combinarEjercicio(actual, importado);
  assert.equal(combinado.resuelto, true);
  assert.equal(combinado.intentos, 3);
  assert.equal(combinado.fallos, 3);
  assert.equal(combinado.ultimoFallo, HORA_2);
  assert.equal(combinado.respuesta, 'nueva');
  assert.equal(combinado.actualizado, HORA_2);
});

test('combinarEjercicio: importar un archivo viejo no pisa la respuesta nueva', () => {
  const actual = ejercicio({ intentos: 2, fallos: 1, ultimoFallo: HORA_2, actualizado: HORA_2, respuesta: 'nueva' });
  const viejo = ejercicio({ intentos: 1, fallos: 1, ultimoFallo: HORA_1, actualizado: HORA_1, respuesta: 'vieja' });
  assert.deepEqual(combinarEjercicio(actual, viejo), actual);
});

test('combinarEjercicio sin registro actual devuelve lo importado', () => {
  const importado = ejercicio({ intentos: 1 });
  assert.equal(combinarEjercicio(undefined, importado), importado);
});
