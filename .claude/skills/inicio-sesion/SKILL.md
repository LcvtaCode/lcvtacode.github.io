---
name: inicio-sesion
description: Protocolo de inicio de sesión de LcvtaCode. Usar al comenzar cualquier sesión de trabajo en este repositorio, o cuando el usuario escribe /inicio-sesion, "comencemos", "arranquemos" o pregunta dónde quedamos.
---

# Inicio de sesión

Objetivo: arrancar sabiendo dónde quedó la sesión anterior, sin tocar código todavía.

## Pasos

1. Leé (si no están ya en contexto por CLAUDE.md):
   - `docs/ia/MEMORY.md`
   - `docs/ia/ERRORES.md`
2. Leé `docs/ia/PLAN.md` y ubicá el hito marcado con 👉. Anotá qué casillas faltan.
3. Si la tarea pedida toca estructura de carpetas o dependencias, leé también
   `docs/ia/ARQUITECTURA.md` y `docs/ia/DECISIONES.md`.
4. Respondé con este formato exacto, en español:

   ```
   **Dónde quedamos:** <1 línea, según MEMORY.md>
   **Qué propongo hacer:** <1 línea, la próxima casilla del hito actual o lo que pidió el usuario>
   **Errores previos que aplican:** <ids de ERRORES.md relevantes, o "ninguno">
   ```

5. Terminá preguntando si confirma. **No escribas ni modifiques código** hasta
   recibir la confirmación.

## Notas
- Si falta alguno de los archivos de `docs/ia/`, avisalo y ofrecé crearlo con su plantilla.
- Si MEMORY.md tiene fecha vieja o contradice PLAN.md, señalalo en vez de adivinar.
