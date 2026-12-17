// Ruta personalizada: los temas que el usuario quiere aprender ("metas") más
// todo lo que conviene saber antes, en orden de estudio. La ruta vive en la
// dirección de la página (`/mapa/?ruta=a,b`), así sobrevive a una recarga y se
// puede compartir sin guardar nada (casillas 5 y 6 de H3).
import { calcularNiveles } from './mapa.js';

const PARAMETRO = 'ruta';

// Pasos de la ruta, sin repetir: [{id, meta}]. `meta` es true si el usuario
// eligió ese tema (los demás son requisitos). Mismo orden que requisitosDe:
// primero los de nivel más bajo; a igual nivel, por id. Ignora ids que no existen.
export function armarRuta(temas, metas) {
  const porId = new Map(temas.map((tema) => [tema.id, tema]));
  const metasValidas = new Set(metas.filter((id) => porId.has(id)));
  const incluidos = new Set();
  const pendientes = [...metasValidas];
  while (pendientes.length > 0) {
    const actual = pendientes.pop();
    if (incluidos.has(actual) || !porId.has(actual)) continue;
    incluidos.add(actual);
    pendientes.push(...porId.get(actual).depende_de);
  }

  const niveles = calcularNiveles(temas);
  return [...incluidos]
    .sort((a, b) => niveles.get(a) - niveles.get(b) || a.localeCompare(b))
    .map((id) => ({ id, meta: metasValidas.has(id) }));
}

// Metas guardadas en `?ruta=a,b` (o un texto como "?ruta=a,b"). Descarta las
// que no son temas y las repetidas, y mantiene el orden en que se eligieron.
export function leerRutaDeUrl(busqueda, idsValidos) {
  const valor = new URLSearchParams(busqueda).get(PARAMETRO) ?? '';
  const validos = new Set(idsValidos);
  const metas = [];
  for (const id of valor.split(',').map((parte) => parte.trim())) {
    if (validos.has(id) && !metas.includes(id)) metas.push(id);
  }
  return metas;
}

// La misma dirección con `?ruta=` actualizado (o sin él, si no hay metas).
// Respeta los demás parámetros y el #ancla.
export function escribirRutaEnUrl(direccion, metas) {
  const url = new URL(direccion);
  if (metas.length > 0) url.searchParams.set(PARAMETRO, metas.join(','));
  else url.searchParams.delete(PARAMETRO);
  // Las comas quedan legibles: los ids de los temas no las usan (son kebab-case).
  return url.toString().replaceAll('%2C', ',');
}
