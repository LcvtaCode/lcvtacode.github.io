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
    ultimoFallo: typeof registro.ultimoFallo === 'string' ? registro.ultimoFallo : null,
    respuesta: typeof registro.respuesta === 'string' ? registro.respuesta : null,
    actualizado: typeof registro.actualizado === 'string' ? registro.actualizado : null,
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

// --- IndexedDB ---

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

      await new Promise((resolver, rechazar) => {
        transaccion.oncomplete = () => resolver();
        transaccion.onerror = () => rechazar(transaccion.error);
        transaccion.onabort = () => rechazar(transaccion.error ?? new Error('Se canceló la transacción.'));
      });
      return { registro, estadoTema };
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
