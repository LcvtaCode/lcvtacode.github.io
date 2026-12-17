# Memoria (se reescribe en cada sesión)

Actualizado: 2026-12-17 · Hito actual: H2

## Último realizado (máx. 50 palabras)
H1 cerrado: sitio Astro + Starlight con teoría, editor Python (CodeMirror
+ Pyodide en Web Worker), animación de búsqueda binaria y deploy
automático a lcvtacode.github.io. QA ronda 1 halló 13 defectos; todos
corregidos y verificados en producción (QA.md).

## Próximo paso
Arrancar H2: proponer el esquema YAML de un tema (con opciones) antes de
escribir código.

## Info clave vigente
- Node 24 LTS, npm 11. Usar npm, no yarn.
- Python 3.14, accesible como `python`.
- Repo: github.com/LcvtaCode/lcvtacode.github.io (público). Cuenta activa
  en `gh`: LautaroLacivitaDev (dueña de la organización).
- Sitio: https://lcvtacode.github.io. Cada push a `main` lo publica.
- Vista previa en la app: `astro-dev` (4321) y `astro-preview` (4322,
  build de producción) en `.claude/launch.json`.
- Pendiente sugerido por QA para H2: tests automáticos y `astro check`
  en el workflow.

## Bloqueos
Ninguno.
