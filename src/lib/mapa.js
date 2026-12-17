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
