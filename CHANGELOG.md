# Changelog

Qué cambió en cada hito.

## H4 · Teoría, comparador y ejercicios (2026-12-17)
- Página de cada tema en `/temas/<id>/`, armada desde `content/` con
  pestañas Teoría, Visualizador y Práctica; el sidebar sale del mapa.
- Comparador lado a lado: el mismo programa en Python, JavaScript y C;
  Python y JavaScript se ejecutan en el navegador y C muestra su salida
  verificada con `gcc` en el CI.
- Ejercicios resolubles: predecir, completar, bug, implementar y traducir,
  corregidos en el navegador con Pyodide, con un mensaje por caso de prueba,
  errores con su línea y corte de bucles infinitos.
- Pistas de a una y solución al final, servidas aparte (`ayuda.json`) para
  que no aparezcan en la página ni en la búsqueda.
- Skill `/nuevo-ejercicio`.
- QA: rondas 7 y 8 en `docs/ia/QA.md`; 1 defecto corregido y verificado.

## H3 · Mapa de estudio interactivo (2026-12-17)
- Página `/mapa/` con Cytoscape.js generada desde `content/`: cada tema
  debajo de sus requisitos, color por rama, dependencias y puentes.
- Filtros por rama y por lenguaje (atenúan lo que no coincide).
- Estado de cada tema (sin empezar, en curso, dominado) guardado en
  IndexedDB y dibujado con el relleno del punto.
- Panel del tema con todo lo que conviene saber antes, en orden de estudio.
- Ruta personalizada en `/mapa/?ruta=`, con link para compartir.
- El mapa se genera con Python antes de `dev` y `build`; `npm test` y el
  build corren en el CI de cada pull request.
- QA: rondas 5 y 6 en `docs/ia/QA.md`; 6 defectos corregidos y verificados.

## H2 · Formato del contenido (2026-12-17)
- Esquema de un tema en `content/<rama>/<id>/`: `tema.yaml`, `teoria.md`
  en Markdown puro y un archivo por ejercicio (5 tipos).
- Scripts de Python: validador del contenido, generador del JSON del mapa
  y verificador que ejecuta el código de teorías y ejercicios.
- 5 temas de ejemplo (bucles, listas, logaritmos, búsqueda binaria y
  tokenización) con 12 ejercicios.
- Guía `CONTRIBUIR.md`, licencias (MIT para el código, CC BY-SA 4.0 para el
  contenido) y skills `/validar-contenido` y `/nuevo-tema`.
- CI de contenido en cada pull request: tests, validador y verificador con
  Python 3.10 y 3.14.
- QA: rondas 3 y 4 en `docs/ia/QA.md`; 10 defectos corregidos y verificados.

## H1 · Prototipo para validar el stack (2026-12-17)
- Sitio Astro + Starlight en español, publicado en https://lcvtacode.github.io.
- Página de teoría de búsqueda binaria con animación interactiva (Svelte).
- Editor de Python en el navegador: CodeMirror + Pyodide en un Web Worker,
  con Detener para bucles infinitos.
- Deploy automático con GitHub Actions en cada push a `main`.
- QA: `docs/ia/QA.md` con el rol de QA senior; 13 defectos corregidos y
  verificados en producción.

## H0 · Preparación (2026-12-17)
- Archivos de contexto para agentes de IA (`CLAUDE.md`, `AGENTS.md`, `docs/ia/`).
- Skills `/inicio-sesion` y `/cierre-sesion`.
- Repositorio público en la organización LcvtaCode.
