"""Ejecuta el código del contenido para comprobar que "da bien".

Complementa a scripts/validar_contenido.py, que revisa solo la forma.
Para los ejercicios en Python comprueba que:
- en `predecir`, `codigo` imprima exactamente `salida_esperada`;
- la `solucion` pase todas las `pruebas`;
- en `completar`, `bug` e `implementar`, el `codigo_inicial` NO pase todas
  las pruebas (si no, no hay nada que resolver).
Además ejecuta, en orden, los bloques ```python de cada teoria.md.

Uso (desde la raíz del repo):
    python scripts/verificar_ejercicios.py              # todo content/
    python scripts/verificar_ejercicios.py recursion    # un tema
    python scripts/verificar_ejercicios.py --contenido otra/carpeta

Solo corre contenido del propio repositorio: no lo uses con archivos de
fuentes desconocidas, porque ejecuta su código.
"""

import argparse
import contextlib
import io
import re
import sys
from pathlib import Path

import yaml

RAIZ_PROYECTO = Path(__file__).resolve().parent.parent


def ejecutar_con_salida(codigo, espacio):
    """Ejecuta código y devuelve lo que imprimió."""
    salida = io.StringIO()
    with contextlib.redirect_stdout(salida):
        exec(codigo, espacio)
    return salida.getvalue()


def resultados_de_pruebas(codigo, ejercicio):
    """Lista de True/False por prueba, o un texto si el código falla al cargar."""
    espacio = {}
    try:
        ejecutar_con_salida(codigo, espacio)
        funcion = espacio[ejercicio["funcion"]]
    except Exception as error:
        return f"{type(error).__name__}: {error}"
    resultados = []
    for prueba in ejercicio["pruebas"]:
        try:
            with contextlib.redirect_stdout(io.StringIO()):
                resultados.append(funcion(*prueba["entrada"]) == prueba["salida"])
        except Exception:
            resultados.append(False)
    return resultados


def verificar_ejercicio(ruta):
    """Devuelve (ok, detalle)."""
    ejercicio = yaml.safe_load(ruta.read_text(encoding="utf-8"))
    if ejercicio.get("lenguaje") != "python":
        return True, f"se saltea: lenguaje {ejercicio.get('lenguaje')}"

    if ejercicio["tipo"] == "predecir":
        try:
            salida = ejecutar_con_salida(ejercicio["codigo"], {})
        except Exception as error:
            return False, f"el código falla: {type(error).__name__}: {error}"
        if salida == ejercicio["salida_esperada"]:
            return True, "la salida coincide"
        return False, f"imprime {salida!r}, se esperaba {ejercicio['salida_esperada']!r}"

    solucion = resultados_de_pruebas(ejercicio["solucion"], ejercicio)
    if solucion != [True] * len(ejercicio["pruebas"]):
        return False, f"la solución no pasa las pruebas: {solucion}"
    if ejercicio["tipo"] == "traducir":
        return True, "la solución pasa todas las pruebas"
    inicial = resultados_de_pruebas(ejercicio["codigo_inicial"], ejercicio)
    if inicial == [True] * len(ejercicio["pruebas"]):
        return False, "el código inicial ya pasa todas las pruebas: no hay nada que resolver"
    return True, f"la solución pasa todo; el código inicial falla ({inicial})"


def verificar_teoria(ruta):
    """Ejecuta los bloques ```python en orden, compartiendo variables."""
    bloques = re.findall(r"```python\n(.*?)```", ruta.read_text(encoding="utf-8"), re.S)
    if not bloques:
        return True, "sin bloques de Python"
    espacio = {}
    for numero, bloque in enumerate(bloques, start=1):
        try:
            ejecutar_con_salida(bloque, espacio)
        except Exception as error:
            return False, f"el bloque {numero} falla: {type(error).__name__}: {error}"
    return True, f"{len(bloques)} bloque(s) corren sin errores"


def main(argumentos):
    # Si la salida está redirigida (por ejemplo, en los tests) no hay reconfigure.
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    lector = argparse.ArgumentParser(description="Ejecuta el código del contenido.")
    lector.add_argument("tema", nargs="?", default="*", help="id de un tema (por defecto, todos)")
    lector.add_argument("--contenido", type=Path, default=RAIZ_PROYECTO / "content",
                        help="carpeta de contenido (por defecto content/)")
    opciones = lector.parse_args(argumentos)
    contenido, filtro = opciones.contenido, opciones.tema
    archivos = sorted(contenido.glob(f"*/{filtro}/teoria.md")) + sorted(
        contenido.glob(f"*/{filtro}/ejercicios/*.yaml")
    )
    if not archivos:
        print(f"✗ No encontré contenido para '{filtro}'.")
        return 1

    fallas = 0
    for ruta in archivos:
        verificar = verificar_teoria if ruta.suffix == ".md" else verificar_ejercicio
        try:
            ok, detalle = verificar(ruta)
        except Exception as error:  # YAML roto o campos faltantes: lo explica el validador
            ok, detalle = False, f"no se pudo verificar ({type(error).__name__}); corré el validador"
        fallas += not ok
        print(f"{'✓' if ok else '✗'} {ruta.relative_to(contenido).as_posix()}: {detalle}")

    print(f"\n{'✓ Todo da bien' if not fallas else f'✗ {fallas} problema(s)'} ({len(archivos)} archivo(s)).")
    return 1 if fallas else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
