---
name: cierre-sesion
description: Protocolo de cierre de sesión de LcvtaCode. Usar al terminar una sesión de trabajo, cuando el usuario escribe /cierre-sesion, "cerremos", "terminamos por hoy", o antes de proponer un commit de fin de sesión.
---

# Cierre de sesión

Objetivo: dejar el repositorio listo para que la próxima sesión arranque sin perder nada.

## Pasos (en orden)

1. **Reescribí `docs/ia/MEMORY.md`** completo (no agregues al final):
   - `Actualizado: AAAA-MM-DD · Hito actual: Hn`
   - Último realizado: **máximo 50 palabras**. Contalas.
   - Próximo paso: una acción concreta.
   - Info clave vigente: solo lo que sigue siendo cierto. Lo viejo pero importante
     se mueve a `DECISIONES.md` o `ARQUITECTURA.md`.
   - Bloqueos: o "Ninguno".
2. **Si algo falló** en la sesión, agregá una entrada a `docs/ia/ERRORES.md`
   con el formato `E-NNN · fecha · título` + Qué pasó / Causa / Regla.
   Guardá reglas, no relatos. Si ya hay más de 30, agrupá las parecidas.
3. **Tildá en `docs/ia/PLAN.md`** las casillas terminadas. Si el hito quedó
   completo, no muevas el 👉 al siguiente: preguntá al usuario.
4. **Si se tomó una decisión técnica**, registrala en `docs/ia/DECISIONES.md`
   (D-NNN · fecha · título + Contexto / Opciones / Decisión / Consecuencias).
5. **Si cambió la estructura** de carpetas o componentes, actualizá
   `docs/ia/ARQUITECTURA.md`.
6. Si se cerró un hito, agregá la entrada en `CHANGELOG.md`.
7. Mostrá `git status` y **proponé un mensaje de commit** según
   `docs/ia/CONVENCIONES.md`. Hacé el commit solo con aprobación del usuario.

## Reglas
- Ninguna regla se repite en dos archivos.
- No inventes avances: si algo quedó a medias, decilo en MEMORY.md.
