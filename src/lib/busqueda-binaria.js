// Lógica de la animación de búsqueda binaria, sin nada visual.
// Recorre el algoritmo y guarda una "foto" de cada paso; el componente
// solo avanza o retrocede por esa lista de fotos.

/**
 * Calcula todos los pasos de una búsqueda binaria.
 * @param {number[]} lista  lista ordenada de menor a mayor
 * @param {number} objetivo valor que se busca
 * @returns {{izq:number, der:number, medio:number|null, encontrado:number|null, mensaje:string}[]}
 */
export function calcularPasos(lista, objetivo) {
  const pasos = [];
  let izq = 0;
  let der = lista.length - 1;
  let comparaciones = 0;

  pasos.push({
    izq, der, medio: null, encontrado: null,
    mensaje: `Buscamos el ${objetivo}. Al principio, todo puede contenerlo: desde la posición ${izq} hasta la ${der}.`,
  });

  while (izq <= der) {
    const medio = Math.floor((izq + der) / 2);
    const valor = lista[medio];
    comparaciones++;

    pasos.push({
      izq, der, medio, encontrado: null,
      mensaje: `Miro el medio: (${izq} + ${der}) // 2 = ${medio}. Ahí está el ${valor}.`,
    });

    if (valor === objetivo) {
      pasos.push({
        izq, der, medio, encontrado: medio,
        mensaje: `¡El ${valor} es el que buscamos! Está en la posición ${medio}. Hicieron falta ${comparaciones} ${comparaciones === 1 ? 'comparación' : 'comparaciones'}.`,
      });
      return pasos;
    }

    if (valor < objetivo) {
      izq = medio + 1;
      pasos.push({
        izq, der, medio, encontrado: null,
        mensaje: `${valor} < ${objetivo}: el ${objetivo} solo puede estar a la derecha. Descarto la mitad izquierda (izq = ${izq}).`,
      });
    } else {
      der = medio - 1;
      pasos.push({
        izq, der, medio, encontrado: null,
        mensaje: `${valor} > ${objetivo}: el ${objetivo} solo puede estar a la izquierda. Descarto la mitad derecha (der = ${der}).`,
      });
    }
  }

  pasos.push({
    izq, der, medio: null, encontrado: null,
    mensaje: `izq (${izq}) superó a der (${der}): no queda nada por revisar. El ${objetivo} no está en la lista (${comparaciones} comparaciones).`,
  });
  return pasos;
}

/** Genera una lista ordenada de `cantidad` números distintos entre 1 y 99. */
export function listaAlAzar(cantidad = 10) {
  const numeros = new Set();
  while (numeros.size < cantidad) {
    numeros.add(1 + Math.floor(Math.random() * 99));
  }
  return [...numeros].sort((a, b) => a - b);
}
