# Memoria (se reescribe en cada sesión)

Actualizado: 2026-12-17 · Hito actual: H4

## Último realizado (máx. 50 palabras)
H4 completo en la rama `h4-teoria-ejercicios`: página de tema con
pestañas desde `content/`, comparador Python/JS/C, ejercicios corregidos
en el navegador con Pyodide, pistas y solución en `ayuda.json` (D-023) y
skill `/nuevo-ejercicio`. QA rondas 7 y 8: 1 defecto corregido y
verificado. PR de H4 abierto.

## Próximo paso
Que el autor apruebe H4 y mergee el PR; revisar que el deploy salga en
verde. Después, mover 👉 a H5 y proponer cómo guardar el progreso de los
ejercicios en IndexedDB (base `lcvtacode`, D-018).

## Info clave vigente
- Node 24 LTS, npm 11. Usar npm, no yarn.
- Python 3.14, accesible como `python`. Una vez:
  `python -m pip install -r requirements.txt` (PyYAML, D-012). `npm run dev`
  y `npm run build` también lo necesitan (D-016).
- Repo: github.com/LcvtaCode/lcvtacode.github.io (público). Cuenta activa
  en `gh`: LautaroLacivitaDev (dueña de la organización).
- Sitio: https://lcvtacode.github.io. Cada push a `main` lo publica.
- CI: `contenido.yml` corre en cada pull request, push a `main` y a mano
  (`gh workflow run`): tests de Python, validador y verificador
  `--estricto` (3.10 y 3.14; ejecuta JS con node y C con gcc) y el job
  "Sitio" (`npm test` + `npm run build`). No hay `gcc` local.
- Vista previa en la app: `astro-dev` (4321) y `astro-preview` (4322,
  build de producción) en `.claude/launch.json`.
- Progreso del mapa en IndexedDB (base `lcvtacode`, D-018); ruta en
  `/mapa/?ruta=` (D-019). Los ejercicios todavía no guardan nada.
- Pendientes: `astro check` en el workflow (QA ronda 1) y 7 avisos
  moderados de `npm audit` (QA ronda 7).

## Bloqueos
Ninguno.
