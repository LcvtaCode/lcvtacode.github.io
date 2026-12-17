# Memoria (se reescribe en cada sesión)

Actualizado: 2026-12-17 · Hito actual: H2

## Último realizado (máx. 50 palabras)
H2 completo en la rama `h2-formato-contenido` (PR #1): esquema de temas
(D-011), validador, generador del mapa y verificador en Python, 5 temas,
CONTRIBUIR, licencias, skills y CI de contenido. QA rondas 3 y 4: 10
defectos corregidos y verificados.

## Próximo paso
Que el autor apruebe H2 y mergee el PR #1 (publica la portada nueva).
Después, mover 👉 a H3 y proponer cómo conectar `mapa.json` al build
(`prebuild` + Python en `deploy.yml`, D-013).

## Info clave vigente
- Node 24 LTS, npm 11. Usar npm, no yarn.
- Python 3.14, accesible como `python`. Scripts de contenido: una vez
  `python -m pip install -r requirements.txt` (PyYAML, D-012).
- Repo: github.com/LcvtaCode/lcvtacode.github.io (público). Cuenta activa
  en `gh`: LautaroLacivitaDev (dueña de la organización).
- Sitio: https://lcvtacode.github.io. Cada push a `main` lo publica.
- CI: `contenido.yml` corre tests, validador y verificador en cada pull
  request y push a `main` (Python 3.10 y 3.14).
- Vista previa en la app: `astro-dev` (4321) y `astro-preview` (4322,
  build de producción) en `.claude/launch.json`.
- La teoría de búsqueda binaria está en dos lugares hasta H4:
  `src/content/docs/` (publicada) y `content/` (fuente nueva).
- Pendiente de QA ronda 1: `astro check` en el workflow.

## Bloqueos
Ninguno.
