// Ayudas para armar las páginas de tema desde content/ (D-020), sin interfaz.
// Las usan src/content.config.ts, src/pages/temas/[id].astro y astro.config.mjs.
import { calcularNiveles } from './mapa.js';

// Nombre visible de cada tipo de ejercicio (los mismos que acepta el validador).
export const NOMBRES_DE_TIPO = {
  predecir: 'Predecir la salida',
  completar: 'Completar el código',
  bug: 'Encontrar el bug',
  traducir: 'Traducir',
  implementar: 'Implementar',
};

// Id del tema al que pertenece un archivo de content/, a partir de su ruta
// relativa: "algoritmos/busqueda-binaria/ejercicios/01-predecir.yaml" → "busqueda-binaria".
// El id de un tema es igual al nombre de su carpeta (CONVENCIONES.md).
export function temaDeRuta(ruta) {
  const partes = ruta.replaceAll('\\', '/').split('/').filter(Boolean);
  return partes[1];
}

// Código del primer bloque ```<lenguaje> de un texto en Markdown, o null si no hay.
export function primerBloque(markdown, lenguaje = 'python') {
  const lineas = markdown.replaceAll('\r\n', '\n').split('\n');
  const inicio = lineas.findIndex((linea) => linea.trim() === '```' + lenguaje);
  if (inicio === -1) return null;
  const fin = lineas.findIndex((linea, i) => i > inicio && linea.trim() === '```');
  if (fin === -1) return null;
  return lineas.slice(inicio + 1, fin).join('\n');
}

// Grupos del menú lateral: uno por rama (en el orden del mapa) con sus temas
// en orden de estudio (primero los que no tienen requisitos) y, a igual nivel,
// por título. Recibe el contenido de src/generated/mapa.json.
export function sidebarDeTemas(mapa) {
  const niveles = calcularNiveles(mapa.temas);
  return mapa.ramas
    .map((rama) => ({
      label: rama.nombre,
      items: mapa.temas
        .filter((tema) => tema.rama === rama.id)
        .sort((a, b) => niveles.get(a.id) - niveles.get(b.id) || a.titulo.localeCompare(b.titulo, 'es'))
        .map((tema) => ({ label: tema.titulo, link: `/temas/${tema.id}/` })),
    }))
    .filter((grupo) => grupo.items.length > 0);
}
