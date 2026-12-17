"""Genera el JSON del mapa de estudio a partir de content/ (D-013).

Uso (desde la raíz del repositorio):
    python scripts/generar_mapa.py
    python scripts/generar_mapa.py --contenido otra/carpeta --salida otro/mapa.json

Primero valida todo con validar_contenido.py: si hay errores, los muestra y
no escribe nada (un mapa a medias rompería la app). Si está todo bien,
escribe src/generated/mapa.json, que Astro importa al construir el sitio.

La salida siempre sale igual para el mismo contenido (todo ordenado), así
dos corridas seguidas no generan diferencias.
"""

import argparse
import json
import sys
from pathlib import Path

import yaml

# Mismo directorio: se puede importar el validador como un módulo más.
sys.path.insert(0, str(Path(__file__).resolve().parent))
import validar_contenido  # noqa: E402

RAIZ_PROYECTO = validar_contenido.RAIZ_PROYECTO

# Versión del formato del JSON. Subirla si se quita o renombra un campo.
VERSION_FORMATO = 1

# Nombres para mostrar de cada rama, en el orden en que aparecen en el mapa.
NOMBRES_RAMAS = {
    "lenguajes": "Lenguajes",
    "algoritmos": "Algoritmos",
    "matematica": "Matemática",
    "ia": "IA",
}


def leer(ruta):
    """Lee un YAML ya validado."""
    return yaml.safe_load(ruta.read_text(encoding="utf-8"))


def construir_mapa(raiz):
    """Arma el diccionario del mapa. Supone que el contenido ya es válido."""
    temas = []
    puentes = []
    for ruta in sorted(raiz.glob("*/*/tema.yaml")):
        datos = leer(ruta)
        carpeta_ejercicios = ruta.parent / "ejercicios"
        ejercicios = (
            len(list(carpeta_ejercicios.glob("[0-9][0-9]-*.yaml")))
            if carpeta_ejercicios.is_dir()
            else 0
        )
        temas.append({
            "id": datos["id"],
            "titulo": datos["titulo"],
            "descripcion": datos["descripcion"],
            "rama": datos["rama"],
            "nivel": datos["nivel"],
            "duracion_min": datos["duracion_min"],
            "depende_de": sorted(datos.get("depende_de", [])),
            "lenguajes": sorted(datos.get("lenguajes", [])),
            "visualizador": datos.get("visualizador"),
            "ejercicios": ejercicios,
        })
        for puente in datos.get("puentes", []):
            # El puente no tiene dirección: se guarda con los ids en orden
            # alfabético para que no dependa de en qué tema se declaró.
            a, b = sorted((datos["id"], puente["tema"]))
            puentes.append({"a": a, "b": b, "motivo": puente["motivo"]})

    temas.sort(key=lambda tema: tema["id"])
    puentes.sort(key=lambda puente: (puente["a"], puente["b"]))
    return {
        "version": VERSION_FORMATO,
        "ramas": [{"id": rama, "nombre": nombre} for rama, nombre in NOMBRES_RAMAS.items()],
        "temas": temas,
        "puentes": puentes,
    }


def generar(raiz, salida, carpeta_componentes=None):
    """Valida y, si no hay errores, escribe el mapa.

    Devuelve (lista de errores, mapa o None).
    """
    errores, _, _ = validar_contenido.validar(raiz, carpeta_componentes)
    if errores:
        return errores, None
    mapa = construir_mapa(raiz)
    salida.parent.mkdir(parents=True, exist_ok=True)
    texto = json.dumps(mapa, ensure_ascii=False, indent=2) + "\n"
    salida.write_text(texto, encoding="utf-8", newline="\n")
    return [], mapa


def main(argumentos):
    # Si la salida está redirigida (por ejemplo, en los tests) no hay reconfigure.
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    lector = argparse.ArgumentParser(description="Genera el JSON del mapa de estudio.")
    lector.add_argument("--contenido", type=Path, default=RAIZ_PROYECTO / "content",
                        help="carpeta de contenido (por defecto content/)")
    lector.add_argument("--salida", type=Path, default=RAIZ_PROYECTO / "src" / "generated" / "mapa.json",
                        help="archivo a escribir (por defecto src/generated/mapa.json)")
    opciones = lector.parse_args(argumentos)

    if not opciones.contenido.is_dir():
        print(f"✗ No existe la carpeta de contenido: {opciones.contenido}")
        return 1

    errores, mapa = generar(opciones.contenido.resolve(), opciones.salida)
    if errores:
        print(f"✗ No se generó el mapa: el contenido tiene {len(errores)} error(es):")
        for error in errores:
            print(f"  - {error}")
        return 1
    print(
        f"✓ Mapa generado en {opciones.salida}: "
        f"{len(mapa['temas'])} tema(s), {len(mapa['puentes'])} puente(s)."
    )
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
