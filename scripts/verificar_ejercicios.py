"""Ejecuta el código del contenido para comprobar que "da bien".

Complementa a scripts/validar_contenido.py, que revisa solo la forma.
Para los ejercicios en Python comprueba que:
- en `predecir`, `codigo` imprima exactamente `salida_esperada`;
- la `solucion` pase todas las `pruebas`;
- en `completar`, `bug` e `implementar`, el `codigo_inicial` NO pase todas
  las pruebas (si no, no hay nada que resolver).
Además ejecuta, en orden, los bloques ```python de cada teoria.md.

Cada ejecución corre en un subproceso con un límite de tiempo (un bucle
infinito no cuelga el verificador) y sin input(), igual que en el editor
del sitio (D-007).

Uso (desde la raíz del repo):
    python scripts/verificar_ejercicios.py              # todo content/
    python scripts/verificar_ejercicios.py recursion    # un tema
    python scripts/verificar_ejercicios.py --contenido otra/carpeta

Solo corre contenido del propio repositorio: no lo uses con archivos de
fuentes desconocidas, porque ejecuta su código.
"""

import argparse
import json
import re
import subprocess
import sys
from pathlib import Path

import yaml

RAIZ_PROYECTO = Path(__file__).resolve().parent.parent


# Segundos que puede tardar cada ejecución antes de cortarla (BUG-015).
LIMITE_SEGUNDOS = 5

# Programa que corre en un subproceso aparte, para poder cortarlo si se cuelga.
# Recibe por la entrada estándar un JSON con los bloques de código y, si hay,
# la función y las pruebas; devuelve otro JSON con lo que pasó.
EJECUTOR = r"""
import builtins, contextlib, io, json, sys

datos = json.loads(sys.stdin.buffer.read().decode("utf-8"))
sys.stdin = io.StringIO("")


def sin_input(*args, **kwargs):
    # El editor del sitio no soporta input() (D-007): el contenido tampoco.
    raise RuntimeError("input() no está disponible en el editor del sitio (D-007)")


builtins.input = sin_input
resultado = {}
espacio = {"__name__": "__main__"}
salida = io.StringIO()
try:
    with contextlib.redirect_stdout(salida):
        for numero, bloque in enumerate(datos["bloques"], start=1):
            resultado["bloque"] = numero
            exec(bloque, espacio)
    resultado["salida"] = salida.getvalue()
    if datos.get("funcion"):
        funcion = espacio[datos["funcion"]]
        pruebas = []
        for prueba in datos["pruebas"]:
            try:
                with contextlib.redirect_stdout(io.StringIO()):
                    pruebas.append(funcion(*prueba["entrada"]) == prueba["salida"])
            except Exception:
                pruebas.append(False)
        resultado["pruebas"] = pruebas
except Exception as error:
    resultado["error"] = f"{type(error).__name__}: {error}"
sys.__stdout__.write(json.dumps(resultado))
"""


def ejecutar(bloques, funcion=None, pruebas=None):
    """Corre los bloques en un subproceso con límite de tiempo.

    Devuelve un dict con "salida" y, si se pidió, "pruebas" (lista de
    True/False); o con "error" si el código falló; o con "tiempo" si se cortó.
    """
    datos = json.dumps({"bloques": bloques, "funcion": funcion, "pruebas": pruebas or []})
    try:
        proceso = subprocess.run(
            [sys.executable, "-I", "-c", EJECUTOR],
            input=datos.encode("utf-8"),
            capture_output=True,
            timeout=LIMITE_SEGUNDOS,
        )
    except subprocess.TimeoutExpired:
        return {"tiempo": True}
    try:
        return json.loads(proceso.stdout.decode("utf-8"))
    except ValueError:
        return {"error": "el código terminó el proceso sin dar un resultado"}


def describir_corte():
    return f"tardó más de {LIMITE_SEGUNDOS} s (¿bucle infinito?)"


def resultados_de_pruebas(codigo, ejercicio):
    """Lista de True/False por prueba, o un texto si el código falla o se cuelga."""
    resultado = ejecutar([codigo], ejercicio["funcion"], ejercicio["pruebas"])
    if resultado.get("tiempo"):
        return describir_corte()
    if "error" in resultado:
        return resultado["error"]
    return resultado["pruebas"]


def verificar_ejercicio(ruta):
    """Devuelve (ok, detalle)."""
    ejercicio = yaml.safe_load(ruta.read_text(encoding="utf-8"))
    if ejercicio.get("lenguaje") != "python":
        return True, f"se saltea: lenguaje {ejercicio.get('lenguaje')}"

    if ejercicio["tipo"] == "predecir":
        resultado = ejecutar([ejercicio["codigo"]])
        if resultado.get("tiempo"):
            return False, f"el código {describir_corte()}"
        if "error" in resultado:
            return False, f"el código falla: {resultado['error']}"
        salida = resultado["salida"]
        if salida == ejercicio["salida_esperada"]:
            return True, "la salida coincide"
        return False, f"imprime {salida!r}, se esperaba {ejercicio['salida_esperada']!r}"

    todas_bien = [True] * len(ejercicio["pruebas"])
    solucion = resultados_de_pruebas(ejercicio["solucion"], ejercicio)
    if solucion != todas_bien:
        return False, f"la solución no pasa las pruebas: {solucion}"
    if ejercicio["tipo"] == "traducir":
        return True, "la solución pasa todas las pruebas"
    # Un código inicial que falla, se cuelga o no pasa alguna prueba está bien:
    # justamente es lo que hay que arreglar.
    inicial = resultados_de_pruebas(ejercicio["codigo_inicial"], ejercicio)
    if inicial == todas_bien:
        return False, "el código inicial ya pasa todas las pruebas: no hay nada que resolver"
    return True, f"la solución pasa todo; el código inicial falla ({inicial})"


def verificar_teoria(ruta):
    """Ejecuta los bloques ```python en orden, compartiendo variables."""
    bloques = re.findall(r"```python\n(.*?)```", ruta.read_text(encoding="utf-8"), re.S)
    if not bloques:
        return True, "sin bloques de Python"
    resultado = ejecutar(bloques)
    if resultado.get("tiempo"):
        return False, f"los bloques de Python {describir_corte()}"
    if "error" in resultado:
        return False, (
            f"el bloque {resultado['bloque']} falla: {resultado['error']} "
            "(si el error es a propósito, usá un bloque ```pycon o ```text)"
        )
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
