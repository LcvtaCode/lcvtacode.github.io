// Progreso del usuario guardado en el navegador con IndexedDB (D-018).
// Sin servidor ni cuentas: los datos quedan solo en este navegador.
// Base `lcvtacode`, almacén `temas`, un registro por tema: {id, estado, actualizado}.
// H5 suma almacenes (ejercicios, repaso) subiendo VERSION_BASE.

export const ESTADOS = ['sin-empezar', 'en-curso', 'dominado'];
export const ESTADO_INICIAL = 'sin-empezar';
export const NOMBRES_DE_ESTADO = {
  'sin-empezar': 'Sin empezar',
  'en-curso': 'En curso',
  dominado: 'Dominado',
};

const NOMBRE_BASE = 'lcvtacode';
const VERSION_BASE = 1;
const ALMACEN_TEMAS = 'temas';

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

// Envuelve un pedido de IndexedDB en una promesa.
function esperar(pedido) {
  return new Promise((resolver, rechazar) => {
    pedido.onsuccess = () => resolver(pedido.result);
    pedido.onerror = () => rechazar(pedido.error);
  });
}

// Abre la base. Falla (promesa rechazada) si el navegador no tiene IndexedDB
// o no deja usarlo, por ejemplo en algunos modos privados.
export async function abrirProgreso(fabrica = globalThis.indexedDB) {
  if (!fabrica) throw new Error('Este navegador no tiene IndexedDB.');

  const pedido = fabrica.open(NOMBRE_BASE, VERSION_BASE);
  pedido.onupgradeneeded = () => {
    const base = pedido.result;
    if (!base.objectStoreNames.contains(ALMACEN_TEMAS)) {
      base.createObjectStore(ALMACEN_TEMAS, { keyPath: 'id' });
    }
  };
  const base = await esperar(pedido);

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
  };
}
