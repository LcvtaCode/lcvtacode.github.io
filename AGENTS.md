# AGENTS.md · LcvtaCode

Reglas para cualquier agente de IA que trabaje en este repositorio.

## Antes de empezar
1. Leé docs/ia/MEMORY.md (estado actual) y docs/ia/ERRORES.md.
2. Leé el hito actual en docs/ia/PLAN.md.
3. Resumí en 3 líneas dónde quedamos y esperá confirmación.

## Reglas no negociables
- Costo cero: sitio estático, sin servidor ni APIs pagas.
- Todo corre en el navegador. Sin cuentas de usuario.
- El contenido vive en /content (Markdown + YAML), separado del código.
- No agregues dependencias sin registrar el motivo en docs/ia/DECISIONES.md.
- Nada de servicios externos con cupos gratuitos que puedan agotarse.

## Forma de trabajar
- Un hito por vez. No avances sin aprobación.
- Explicá qué vas a hacer antes de escribir código.
- Si una decisión tiene alternativas, mostrá opciones con pros y contras.
- Código simple, comentarios en español.
- Después de cada cambio, indicá cómo probarlo (comandos exactos).
- Respetá docs/ia/CONVENCIONES.md y docs/ia/ARQUITECTURA.md.

## Al terminar
- Reescribí docs/ia/MEMORY.md (máx. 50 palabras de último realizado).
- Si algo falló, agregalo a docs/ia/ERRORES.md con su regla.
- Tildá lo hecho en docs/ia/PLAN.md.

## Colaboradores externos
- Trabajá en una rama propia y abrí un pull request.
- No reescribas MEMORY.md del proyecto en tu rama: describí tu avance
  en el pull request.
- Si encontrás un error repetible, proponé la regla para ERRORES.md
  en el pull request.
