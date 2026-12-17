---
name: nuevo-tema
description: Crea un tema nuevo de LcvtaCode en content/ (tema.yaml, teoria.md y ejercicios), verificado y validado. Usar cuando el usuario escribe /nuevo-tema, pide agregar, escribir o crear un tema, o quiere sumar contenido a una rama (lenguajes, algoritmos, matemática, IA).
---

# Nuevo tema

Objetivo: sumar un tema completo que pase el validador y cuyo código dé
bien, con el mismo tono que los temas existentes.

Fuentes (no copies sus reglas acá; leelas):
- `CONTRIBUIR.md`: pasos, pautas de la teoría y cuidados de los ejercicios.
- `docs/ia/ARQUITECTURA.md`, "Formato del contenido": todos los campos.
- `docs/ia/GLOSARIO.md`: rama, dependencia, puente, tipos de ejercicio.

## Pasos

1. **Leé las fuentes** y uno o dos temas existentes de `content/` como
   modelo de tono y largo (`content/lenguajes/bucles/` es el más completo).
2. **Listá los temas que ya existen** (id, rama, depende_de) para elegir
   dependencias y puentes reales. Comprobá que el id nuevo no exista.
3. **Proponé el plan y esperá confirmación** (no escribas archivos antes):
   - id, título, rama, nivel y duración;
   - `depende_de` y `puentes` (con su motivo), solo hacia temas existentes;
     si hace falta un tema que no existe, decilo y ofrecé alternativas;
   - las secciones de la teoría, en una línea cada una;
   - 2 o 3 ejercicios: tipo y qué se practica en cada uno. Variá los tipos.
   - si `lenguajes` tiene dos o más, 1 a 3 ejemplos para `comparacion.yaml`
     (D-021): el mismo programa en cada lenguaje, con su salida.
4. **Trabajá en una rama** `tema-<id>` (E-003), salvo que ya estés en la
   rama del hito y el usuario diga lo contrario.
5. **Escribí los archivos** en `content/<rama>/<id>/`.
6. **Verificá que el código dé bien:**
   ```
   python scripts/verificar_ejercicios.py <id>
   ```
   Si algo falla, corregí el contenido (no el script) y repetí. Revisá
   además, a ojo, que los comentarios de la teoría ("# imprime 55") digan
   lo que el script mostró que pasa.
7. **Validá todo el contenido** con la skill `/validar-contenido` (o
   `python scripts/validar_contenido.py`) y generá el mapa con
   `python scripts/generar_mapa.py`.
8. **Informá**: archivos creados, qué verificaste y qué conviene que revise
   una persona (nivel, tono, claridad: el script no lo evalúa). Proponé el
   commit `contenido: agrega tema <título>` y hacelo solo con aprobación.

## Reglas
- Cada afirmación de la teoría tiene que ser correcta; si no estás seguro de
  un dato, no lo pongas o marcalo para que el usuario lo revise.
- No copies texto de libros ni de sitios con licencias incompatibles con
  CC BY-SA 4.0 (ver `content/LICENSE.md`).
- Solo los ejercicios en Python se pueden verificar con el script; si hacés
  uno en otro lenguaje, avisá que quedó sin verificar.
- En `comparacion.yaml`, el script corre JavaScript con `node` y C con `gcc`
  si están instalados; si alguno se salteó, avisá que lo va a comprobar el CI.
