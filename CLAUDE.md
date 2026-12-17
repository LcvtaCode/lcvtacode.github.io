# LcvtaCode

Plataforma web gratuita para estudiar programación, algoritmos,
matemática e IA. Sitio estático, sin servidor, costo cero.

## Contexto que se carga siempre
@AGENTS.md
@docs/ia/MEMORY.md
@docs/ia/ERRORES.md

## Leer según la tarea
- Hito actual: docs/ia/PLAN.md (siempre al iniciar)
- Antes de crear archivos o componentes: docs/ia/ARQUITECTURA.md
- Antes de cambiar dependencias o diseño: docs/ia/DECISIONES.md
- Antes de escribir código: docs/ia/CONVENCIONES.md
- Término dudoso: docs/ia/GLOSARIO.md
- Al testear o antes de aprobar un hito: docs/ia/QA.md (rol QA senior)

## Comandos
- npm run dev          # servidor local (desde H1)
- npm run build        # build de producción (desde H1)
- npm test             # tests de src/lib/ con node:test (desde H3)
- python scripts/validar_contenido.py   # (desde H2; en Windows también `py`)
- python scripts/generar_mapa.py        # valida y escribe src/generated/mapa.json
- python scripts/verificar_ejercicios.py [id]   # ejecuta el código del contenido
- python -m unittest discover tests     # tests de los scripts de Python
- python -m pip install -r requirements.txt   # una vez: PyYAML

## Protocolo
- Al iniciar: /inicio-sesion. No escribas código sin mi confirmación.
- Al terminar: /cierre-sesion. Nunca cierres sin actualizar MEMORY.md.
