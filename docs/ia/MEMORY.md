# Memoria (se reescribe en cada sesión)

Actualizado: 2026-12-17 · Hito actual: H3

## Último realizado (máx. 50 palabras)
H3 completo en la rama `h3-mapa-interactivo` (PR #2, Auto-fix activo):
página /mapa/ con Cytoscape, filtros, estados en IndexedDB, panel con
requisitos y ruta compartible por ?ruta=. Mapa generado con Python en
predev/prebuild; npm test en CI. QA rondas 5 y 6: 6 defectos corregidos y
verificados.

## Próximo paso
Que el autor apruebe H3 y mergee el PR #2; revisar que el primer deploy
con Python (D-016) salga en verde. Después, mover 👉 a H4 y proponer cómo
armar las páginas de tema desde `content/` (pendiente de D-013).

## Info clave vigente
- Node 24 LTS, npm 11. Usar npm, no yarn.
- Python 3.14, accesible como `python`. Una vez:
  `python -m pip install -r requirements.txt` (PyYAML, D-012). Desde H3,
  `npm run dev` y `npm run build` también lo necesitan (D-016).
- Repo: github.com/LcvtaCode/lcvtacode.github.io (público). Cuenta activa
  en `gh`: LautaroLacivitaDev (dueña de la organización).
- Sitio: https://lcvtacode.github.io. Cada push a `main` lo publica.
- CI: `contenido.yml` corre en cada pull request y push a `main`: tests de
  Python, validador y verificador (3.10 y 3.14) y el job "Sitio" (`npm test`
  + `npm run build`).
- Vista previa en la app: `astro-dev` (4321) y `astro-preview` (4322,
  build de producción) en `.claude/launch.json`.
- El progreso vive en IndexedDB (base `lcvtacode`, D-018) y la ruta en
  `/mapa/?ruta=` (D-019). Solo Búsqueda binaria tiene página de tema.
- La teoría de búsqueda binaria está en dos lugares hasta H4:
  `src/content/docs/` (publicada) y `content/` (fuente nueva).
- Pendiente de QA ronda 1: `astro check` en el workflow.

## Bloqueos
Ninguno.
