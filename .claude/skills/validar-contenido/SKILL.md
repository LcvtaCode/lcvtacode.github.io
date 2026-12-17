---
name: validar-contenido
description: Valida el contenido de LcvtaCode (content/) y explica cada error con su arreglo. Usar cuando el usuario escribe /validar-contenido, pide revisar o validar temas o ejercicios, antes de commitear cambios en content/, o antes de abrir un pull request de contenido.
---

# Validar contenido

Objetivo: saber si `content/` cumple el esquema y, si no, qué arreglar y
cómo. El esquema está en `docs/ia/ARQUITECTURA.md` ("Formato del
contenido"); no lo repitas acá ni lo cambies desde esta skill.

## Pasos

1. Corré el validador desde la raíz del repo:
   ```
   python scripts/validar_contenido.py
   ```
   - Si falla con `ModuleNotFoundError: No module named 'yaml'`, indicá
     `python -m pip install -r requirements.txt` y volvé a correrlo.
   - En Windows, si `python` no existe, probá con `py`.
2. Corré la verificación de ejercicios y teorías (ejecuta el código Python
   de cada `predecir`, cada `solucion` contra sus pruebas y los bloques
   ```python de las teorías):
   ```
   python scripts/verificar_ejercicios.py
   ```
   El validador revisa la **forma**; este script revisa que el contenido
   **dé bien**. Los dos tienen que pasar.
3. Si los dos pasan, corré `python scripts/generar_mapa.py` y mostrá el
   resumen (temas y puentes).
4. Si hay errores, respondé con una tabla:

   | Archivo | Problema | Arreglo propuesto |
   |---|---|---|

   - Explicá el problema en palabras simples, no repitas el mensaje tal cual.
   - Agrupá los errores que tienen la misma causa (por ejemplo, varias
     dependencias a un tema que no existe).
   - Si un error tiene más de un arreglo posible (crear el tema que falta o
     sacar la dependencia), mostrá las opciones.
5. **No modifiques archivos** sin confirmación: proponé los arreglos y
   preguntá si los aplicás. Después de aplicarlos, volvé al paso 1.

## Si tocaste los scripts
Si cambiaste `scripts/validar_contenido.py` o `scripts/generar_mapa.py`,
corré también `python -m unittest discover tests`.
