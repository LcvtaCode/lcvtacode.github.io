// Lógica del mapa de estudio, sin interfaz (la dibuja MapaEstudio.svelte).

// Nivel de cada tema: 0 si no tiene requisitos; si no, uno más que su
// requisito más profundo. Así cada tema queda debajo de TODOS sus requisitos.
// El validador garantiza que no hay ciclos (D-011).
export function calcularNiveles(temas) {
  const porId = new Map(temas.map((tema) => [tema.id, tema]));
  const niveles = new Map();

  function nivelDe(id) {
    if (niveles.has(id)) return niveles.get(id);
    const requisitos = porId.get(id)?.depende_de ?? [];
    const nivel = requisitos.length === 0 ? 0 : 1 + Math.max(...requisitos.map(nivelDe));
    niveles.set(id, nivel);
    return nivel;
  }

  for (const tema of temas) nivelDe(tema.id);
  return niveles;
}

// Posición {x, y} de cada tema: una fila por nivel, de arriba hacia abajo.
// Dentro de una fila, cada tema se ordena según dónde están sus requisitos
// (promedio de sus x), para que las flechas se crucen lo menos posible.
export function calcularPosiciones(temas, { separacionX = 180, separacionY = 130 } = {}) {
  const niveles = calcularNiveles(temas);
  const filas = [];
  for (const tema of temas) {
    const nivel = niveles.get(tema.id);
    (filas[nivel] ??= []).push(tema);
  }

  const posiciones = new Map();
  filas.forEach((fila, nivel) => {
    const promedioX = (tema) => {
      const xs = tema.depende_de.map((id) => posiciones.get(id).x);
      return xs.length === 0 ? 0 : xs.reduce((a, b) => a + b, 0) / xs.length;
    };
    // Mismo orden en cada build: por promedio, después por rama y por id.
    fila.sort(
      (a, b) => promedioX(a) - promedioX(b) || a.rama.localeCompare(b.rama) || a.id.localeCompare(b.id),
    );
    fila.forEach((tema, i) => {
      posiciones.set(tema.id, {
        x: (i - (fila.length - 1) / 2) * separacionX,
        y: nivel * separacionY,
      });
    });
  });
  return posiciones;
}

// Nombre visible de cada lenguaje, en el orden en que se muestran.
export const NOMBRES_DE_LENGUAJE = { python: 'Python', javascript: 'JavaScript', c: 'C' };

// Lenguajes que usa al menos un tema, en el orden de NOMBRES_DE_LENGUAJE.
export function lenguajesUsados(temas) {
  const usados = new Set(temas.flatMap((tema) => tema.lenguajes));
  return Object.keys(NOMBRES_DE_LENGUAJE).filter((lenguaje) => usados.has(lenguaje));
}

// ¿El tema coincide con el filtro? `ramas` es la lista de ramas activas;
// `lenguaje` es un id de lenguaje o 'todos'. Un tema coincide con un
// lenguaje si tiene ejemplos o ejercicios en él (campo `lenguajes`).
export function coincideConFiltro(tema, { ramas, lenguaje }) {
  if (!ramas.includes(tema.rama)) return false;
  return lenguaje === 'todos' || tema.lenguajes.includes(lenguaje);
}

// Todo lo que conviene saber antes de un tema: sus requisitos y los
// requisitos de esos, sin repetir. Vienen en orden de estudio (primero los de
// nivel más bajo; a igual nivel, por id) y marcan cuáles son directos.
export function requisitosDe(temas, id) {
  const porId = new Map(temas.map((tema) => [tema.id, tema]));
  const directos = new Set(porId.get(id)?.depende_de ?? []);
  const vistos = new Set();
  const pendientes = [...directos];
  while (pendientes.length > 0) {
    const actual = pendientes.pop();
    if (vistos.has(actual) || !porId.has(actual)) continue;
    vistos.add(actual);
    pendientes.push(...porId.get(actual).depende_de);
  }

  const niveles = calcularNiveles(temas);
  return [...vistos]
    .sort((a, b) => niveles.get(a) - niveles.get(b) || a.localeCompare(b))
    .map((requisito) => ({ id: requisito, directo: directos.has(requisito) }));
}

// Temas relacionados con uno (puentes, sin dirección): [{id, motivo}].
export function puentesDe(puentes, id) {
  return puentes
    .filter((puente) => puente.a === id || puente.b === id)
    .map((puente) => ({ id: puente.a === id ? puente.b : puente.a, motivo: puente.motivo }));
}
