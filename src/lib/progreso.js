// Progreso del usuario guardado en el navegador con IndexedDB (D-018, D-024).
// Sin servidor ni cuentas: los datos quedan solo en este navegador.
// Base `lcvtacode`:
// - versión 1 (H3): almacén `temas`, un registro por tema: {id, estado, actualizado}.
// - versión 2 (H5): almacén `ejercicios`, un registro por ejercicio, con índice `tema`:
//   {id, tema, resuelto, intentos, fallos, ultimoFallo, respuesta, actualizado}.

export const ESTADOS = ['sin-empezar', 'en-curso', 'dominado'];
export const ESTADO_INICIAL = 'sin-empezar';
export const NOMBRES_DE_ESTADO = {
  'sin-empezar': 'Sin empezar',
  'en-curso': 'En curso',
  dominado: 'Dominado',
};

// Evento de `window` que avisa que se guardó un intento, para que otras partes
// de la página (el resumen de la práctica) se actualicen sin volver a leer todo.
export const EVENTO_INTENTO = 'lcvtacode:intento';

const NOMBRE_BASE = 'lcvtacode';
const VERSION_BASE = 2;
const ALMACEN_TEMAS = 'temas';
const ALMACEN_EJERCICIOS = 'ejercicios';

export function esEstado(valor) {
  return typeof valor === 'string' && ESTADOS.includes(valor);
}

// Convierte los registros guardados en un Map id → estado. Ignora los que
// vienen rotos (otra versión del sitio, datos editados a mano): mejor perder
// un estado que romper el mapa (misma idea que E-007).
export function estadosDesdeRegistros(registros) {
  const estados = new Map();
  for (const registro of registros ?? []) {
    if (registro && typeof registro.id === 'string' && esEstado(registro.estado)) {
      estados.set(registro.id, registro.estado);
    }
  }
  return estados;
}

// --- Ejercicios (H5) ---

const esContador = (valor) => Number.isInteger(valor) && valor >= 0;
// Las fechas se guardan como texto ISO y se comparan como texto: una que no
// se pueda leer como fecha cuenta como si faltara.
const esFecha = (valor) => typeof valor === 'string' && !Number.isNaN(Date.parse(valor));

// Devuelve una copia limpia del registro de un ejercicio, o null si está roto.
// Los campos opcionales que vengan mal se reemplazan por su valor vacío.
export function normalizarEjercicio(registro) {
  if (!registro || typeof registro !== 'object') return null;
  if (typeof registro.id !== 'string' || typeof registro.tema !== 'string') return null;
  const intentos = esContador(registro.intentos) ? registro.intentos : 0;
  const fallos = esContador(registro.fallos) ? Math.min(registro.fallos, intentos) : 0;
  return {
    id: registro.id,
    tema: registro.tema,
    resuelto: registro.resuelto === true,
    intentos,
    fallos,
    ultimoFallo: esFecha(registro.ultimoFallo) ? registro.ultimoFallo : null,
    respuesta: typeof registro.respuesta === 'string' ? registro.respuesta : null,
    actualizado: esFecha(registro.actualizado) ? registro.actualizado : null,
  };
}

// Map id del ejercicio → registro limpio; ignora los rotos.
export function ejerciciosDesdeRegistros(registros) {
  const ejercicios = new Map();
  for (const registro of registros ?? []) {
    const limpio = normalizarEjercicio(registro);
    if (limpio) ejercicios.set(limpio.id, limpio);
  }
  return ejercicios;
}

// Suma un intento al registro anterior (o a uno vacío) y devuelve el nuevo.
// Una vez resuelto queda resuelto: fallar después no lo borra, pero sí cuenta
// como fallo (sirve para el repaso). `respuesta` es el código o el texto probado.
export function sumarIntento(anterior, { id, tema, correcto, respuesta, ahora }) {
  const base = normalizarEjercicio(anterior) ?? normalizarEjercicio({ id, tema });
  return {
    ...base,
    id,
    tema,
    resuelto: base.resuelto || correcto,
    intentos: base.intentos + 1,
    fallos: base.fallos + (correcto ? 0 : 1),
    ultimoFallo: correcto ? base.ultimoFallo : ahora,
    respuesta: typeof respuesta === 'string' ? respuesta : base.respuesta,
    actualizado: ahora,
  };
}

// Estado del tema después de un intento (D-024): el primero lo pasa a "en curso";
// "dominado" lo marca la persona, nunca un intento.
export function estadoTrasIntento(estadoActual) {
  return esEstado(estadoActual) && estadoActual !== ESTADO_INICIAL ? estadoActual : 'en-curso';
}

// Cuántos de los ejercicios dados (sus ids) están resueltos. Los registros de
// ejercicios que ya no existen en el contenido no cuentan.
export function contarResueltos(ejercicios, ids) {
  return ids.filter((id) => ejercicios.get(id)?.resuelto).length;
}

// --- Archivo de progreso: exportar e importar (H5, D-025) ---

export const FORMATO_ARCHIVO = 'lcvtacode-progreso';
export const VERSION_ARCHIVO = 1;

// Copia limpia del registro de un tema, o null si está roto.
export function normalizarTema(registro) {
  if (!registro || typeof registro !== 'object') return null;
  if (typeof registro.id !== 'string' || !esEstado(registro.estado)) return null;
  return {
    id: registro.id,
    estado: registro.estado,
    actualizado: esFecha(registro.actualizado) ? registro.actualizado : null,
  };
}

// Limpia una lista de registros con `normalizar` y cuenta cuántos se descartaron.
function limpiarLista(lista, normalizar) {
  if (!Array.isArray(lista)) return { registros: [], ignorados: 0 };
  const registros = lista.map(normalizar).filter(Boolean);
  return { registros, ignorados: lista.length - registros.length };
}

// Arma el contenido del archivo que se descarga.
export function armarArchivo({ temas, ejercicios }, ahora) {
  return {
    formato: FORMATO_ARCHIVO,
    version: VERSION_ARCHIVO,
    exportado: ahora,
    temas: limpiarLista(temas, normalizarTema).registros,
    ejercicios: limpiarLista(ejercicios, normalizarEjercicio).registros,
  };
}

// Revisa un archivo ya leído con JSON.parse. Si no es un archivo de progreso,
// lanza un Error con un mensaje para mostrar tal cual. Si lo es, devuelve los
// registros limpios y cuántos venían rotos (esos se ignoran).
export function leerArchivo(datos) {
  if (!datos || typeof datos !== 'object' || datos.formato !== FORMATO_ARCHIVO) {
    throw new Error('Este archivo no es un progreso exportado de LcvtaCode.');
  }
  if (!Number.isInteger(datos.version) || datos.version < 1) {
    throw new Error('El archivo no dice qué versión del formato usa.');
  }
  if (datos.version > VERSION_ARCHIVO) {
    throw new Error('Este archivo lo exportó una versión más nueva del sitio. Recargá la página e intentá de nuevo.');
  }
  const temas = limpiarLista(datos.temas, normalizarTema);
  const ejercicios = limpiarLista(datos.ejercicios, normalizarEjercicio);
  return {
    temas: temas.registros,
    ejercicios: ejercicios.registros,
    ignorados: temas.ignorados + ejercicios.ignorados,
  };
}

// ¿`a` es más reciente que `b`? Las fechas son ISO y se comparan como texto;
// una fecha que falta cuenta como la más vieja.
const masReciente = (a, b) => (a ?? '') > (b ?? '');

// Al importar se combina (D-025): gana el estado guardado más recientemente.
export function combinarTema(actual, importado) {
  if (!actual) return importado;
  return masReciente(importado.actualizado, actual.actualizado) ? importado : actual;
}

// Al importar se combina (D-025): gana lo más avanzado. Resuelto en cualquiera
// de los dos queda resuelto; intentos, fallos y último fallo toman el mayor; la
// respuesta sale del registro más reciente.
export function combinarEjercicio(actual, importado) {
  if (!actual) return importado;
  const reciente = masReciente(importado.actualizado, actual.actualizado) ? importado : actual;
  const intentos = Math.max(actual.intentos, importado.intentos);
  return {
    ...actual,
    resuelto: actual.resuelto || importado.resuelto,
    intentos,
    fallos: Math.min(Math.max(actual.fallos, importado.fallos), intentos),
    ultimoFallo: masReciente(importado.ultimoFallo, actual.ultimoFallo) ? importado.ultimoFallo : actual.ultimoFallo,
    respuesta: reciente.respuesta ?? actual.respuesta ?? importado.respuesta,
    actualizado: reciente.actualizado,
  };
}

// --- IndexedDB ---

// Espera a que una transacción termine de guardar.
function terminar(transaccion) {
  return new Promise((resolver, rechazar) => {
    transaccion.oncomplete = () => resolver();
    transaccion.onerror = () => rechazar(transaccion.error);
    transaccion.onabort = () => rechazar(transaccion.error ?? new Error('Se canceló la transacción.'));
  });
}

// Envuelve un pedido de IndexedDB en una promesa.
function esperar(pedido) {
  return new Promise((resolver, rechazar) => {
    pedido.onsuccess = () => resolver(pedido.result);
    pedido.onerror = () => rechazar(pedido.error);
  });
}

// Crea lo que falte. Sirve para una base nueva y para una de la versión 1.
function actualizarBase(base, transaccion) {
  if (!base.objectStoreNames.contains(ALMACEN_TEMAS)) {
    base.createObjectStore(ALMACEN_TEMAS, { keyPath: 'id' });
  }
  const ejercicios = base.objectStoreNames.contains(ALMACEN_EJERCICIOS)
    ? transaccion.objectStore(ALMACEN_EJERCICIOS)
    : base.createObjectStore(ALMACEN_EJERCICIOS, { keyPath: 'id' });
  if (!ejercicios.indexNames.contains('tema')) ejercicios.createIndex('tema', 'tema');
}

// Abre la base. Falla (promesa rechazada) si el navegador no tiene IndexedDB
// o no deja usarlo, por ejemplo en algunos modos privados.
export async function abrirProgreso(fabrica = globalThis.indexedDB) {
  if (!fabrica) throw new Error('Este navegador no tiene IndexedDB.');

  const pedido = fabrica.open(NOMBRE_BASE, VERSION_BASE);
  pedido.onupgradeneeded = () => actualizarBase(pedido.result, pedido.transaction);
  const base = await esperar(pedido);
  // Si otra pestaña abre una versión más nueva, esta cierra la conexión para no
  // bloquearla (la página vieja deja de guardar hasta que se recargue).
  base.onversionchange = () => base.close();

  return {
    async leerEstados() {
      const almacen = base.transaction(ALMACEN_TEMAS, 'readonly').objectStore(ALMACEN_TEMAS);
      return estadosDesdeRegistros(await esperar(almacen.getAll()));
    },
    async guardarEstado(id, estado) {
      if (!esEstado(estado)) throw new Error(`Estado desconocido: ${estado}`);
      const almacen = base.transaction(ALMACEN_TEMAS, 'readwrite').objectStore(ALMACEN_TEMAS);
      await esperar(almacen.put({ id, estado, actualizado: new Date().toISOString() }));
    },
    // Map id → registro de los ejercicios guardados de un tema.
    async leerEjercicios(tema) {
      const indice = base
        .transaction(ALMACEN_EJERCICIOS, 'readonly')
        .objectStore(ALMACEN_EJERCICIOS)
        .index('tema');
      return ejerciciosDesdeRegistros(await esperar(indice.getAll(tema)));
    },
    // Guarda un intento y, en la misma transacción, pasa el tema a "en curso"
    // si estaba sin empezar. Devuelve el registro nuevo y el estado del tema.
    async guardarIntento({ id, tema, correcto, respuesta }) {
      const transaccion = base.transaction([ALMACEN_EJERCICIOS, ALMACEN_TEMAS], 'readwrite');
      const ejercicios = transaccion.objectStore(ALMACEN_EJERCICIOS);
      const temas = transaccion.objectStore(ALMACEN_TEMAS);
      const ahora = new Date().toISOString();

      const anterior = await esperar(ejercicios.get(id));
      const registro = sumarIntento(anterior, { id, tema, correcto, respuesta, ahora });
      ejercicios.put(registro);

      const registroTema = await esperar(temas.get(tema));
      const estadoAnterior = estadosDesdeRegistros([registroTema]).get(tema) ?? ESTADO_INICIAL;
      const estadoTema = estadoTrasIntento(estadoAnterior);
      if (estadoTema !== estadoAnterior) temas.put({ id: tema, estado: estadoTema, actualizado: ahora });

      await terminar(transaccion);
      return { registro, estadoTema };
    },
    // Todos los registros, limpios, para armar el archivo de progreso.
    async exportarTodo() {
      const transaccion = base.transaction([ALMACEN_TEMAS, ALMACEN_EJERCICIOS], 'readonly');
      const temas = await esperar(transaccion.objectStore(ALMACEN_TEMAS).getAll());
      const ejercicios = await esperar(transaccion.objectStore(ALMACEN_EJERCICIOS).getAll());
      return {
        temas: limpiarLista(temas, normalizarTema).registros,
        ejercicios: limpiarLista(ejercicios, normalizarEjercicio).registros,
      };
    },
    // Combina lo que devolvió leerArchivo con lo guardado, todo en una transacción:
    // si algo falla, no se guarda nada. Devuelve cuántos registros cambiaron.
    async importar({ temas, ejercicios }) {
      const transaccion = base.transaction([ALMACEN_TEMAS, ALMACEN_EJERCICIOS], 'readwrite');
      const almacenTemas = transaccion.objectStore(ALMACEN_TEMAS);
      const almacenEjercicios = transaccion.objectStore(ALMACEN_EJERCICIOS);
      const temasActuales = new Map(
        limpiarLista(await esperar(almacenTemas.getAll()), normalizarTema).registros.map((r) => [r.id, r]),
      );
      const ejerciciosActuales = await esperar(almacenEjercicios.getAll()).then(ejerciciosDesdeRegistros);

      let cambiados = 0;
      const guardar = (almacen, actual, nuevo) => {
        if (JSON.stringify(actual) === JSON.stringify(nuevo)) return;
        almacen.put(nuevo);
        cambiados += 1;
      };
      for (const tema of temas) {
        const actual = temasActuales.get(tema.id);
        guardar(almacenTemas, actual, combinarTema(actual, tema));
      }
      for (const ejercicio of ejercicios) {
        const actual = ejerciciosActuales.get(ejercicio.id);
        guardar(almacenEjercicios, actual, combinarEjercicio(actual, ejercicio));
      }
      await terminar(transaccion);
      return { cambiados };
    },
  };
}

// Una sola conexión por página, compartida por todos los ejercicios y el resumen.
let compartida = null;
export function progresoCompartido() {
  compartida ??= abrirProgreso().catch((error) => {
    compartida = null; // permite reintentar más tarde
    throw error;
  });
  return compartida;
}
