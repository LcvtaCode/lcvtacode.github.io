---
name: nuevo-ejercicio
description: Agrega un ejercicio a un tema existente de LcvtaCode (content/<rama>/<id>/ejercicios/), verificado y validado. Usar cuando el usuario escribe /nuevo-ejercicio, pide agregar, escribir o crear un ejercicio, o quiere más práctica en un tema.
---

# Nuevo ejercicio

Objetivo: sumar un ejercicio a un tema que ya existe, que pase el
validador, cuyo código dé bien y que se pueda resolver y corregir en el
sitio.

Fuentes (no copies sus reglas acá; leelas):
- `CONTRIBUIR.md`, "4. Ejercicios": tipos, campos y cuidados.
- `docs/ia/ARQUITECTURA.md`, "Formato del contenido".
- D-022 y D-023 en `docs/ia/DECISIONES.md`: cómo se corrige cada tipo en el
  navegador y cuándo se muestran las pistas y la solución.

## Pasos

1. **Leé las fuentes**, la teoría del tema y sus ejercicios actuales.
   Si el tema no existe, ofrecé `/nuevo-tema` en su lugar.
2. **Proponé el plan y esperá confirmación** (no escribas archivos antes):
   - tipo, y por qué ese tipo (preferí uno que el tema todavía no tenga);
   - qué practica y qué parte de la teoría usa (nada que la teoría no
     explique ni que dependa de un tema que no está en `depende_de`);
   - para los tipos con pruebas: la función y 3 a 5 casos, con al menos
     un caso borde (lista vacía, cero, negativos);
   - 1 a 3 pistas, de la más suave a la más directa.
3. **Escribí el archivo** `ejercicios/NN-nombre.yaml` con el número
   siguiente y un `id` que empiece con el id del tema.
4. **Verificá que el código dé bien:**
   ```
   python scripts/verificar_ejercicios.py <id del tema>
   ```
   Si algo falla, corregí el contenido (no el script) y repetí.
5. **Validá** con `python scripts/validar_contenido.py`.
6. **Probalo en el sitio** (`npm run dev`, `/temas/<id del tema>/`,
   pestaña Práctica): resolvelo mal y bien, y mirá que los mensajes de la
   corrección se entiendan y que las pistas tengan sentido de a una.
7. **Informá**: archivo creado, qué verificaste y qué conviene que revise
   una persona (dificultad, claridad del enunciado). Proponé el commit
   `contenido: agrega ejercicio <tipo> a <tema>` y hacelo solo con
   aprobación.

## Reglas
- El enunciado dice qué tiene que devolver la función, no solo qué hace:
  las pruebas comparan valores con `==`.
- Las pistas no repiten el enunciado ni dan la solución entera: la
  solución ya aparece al final (D-023).
- En `predecir`, la solución es una explicación paso a paso, no la salida
  (la salida ya se ve al resolverlo).
- Solo los ejercicios en Python se corrigen en el sitio y se verifican con
  el script; si hacés uno en otro lenguaje, avisá que queda sin corrección.
