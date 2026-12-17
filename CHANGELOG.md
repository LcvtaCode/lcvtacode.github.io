# Changelog

Qué cambió en cada hito.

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
