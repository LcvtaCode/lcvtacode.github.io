"""Tests del corrector de ejercicios que corre en el navegador (D-022).

El código de Python vive como texto en src/lib/python-worker.js (constante
PROBADOR). Acá se lo extrae y se lo ejecuta con Python común, para comprobar
que corrige igual que scripts/verificar_ejercicios.py.

Correr desde la raíz del repositorio:
    python -m unittest discover tests
"""

import json
import re
import unittest
from pathlib import Path

WORKER = Path(__file__).resolve().parent.parent / "src" / "lib" / "python-worker.js"


def cargar_probador():
    texto = WORKER.read_text(encoding="utf-8")
    codigo = re.search(r"const PROBADOR = `(.*?)`;", texto, re.S).group(1)
    espacio = {}
    exec(codigo, espacio)
    return espacio["_lcvtacode_probar"]


PROBAR = cargar_probador()
PRUEBAS = [{"entrada": [3], "salida": 6}, {"entrada": [0], "salida": 0}]


def probar(codigo, funcion="sumar_hasta", pruebas=PRUEBAS):
    return json.loads(PROBAR(codigo, funcion, json.dumps(pruebas)))


class TestProbador(unittest.TestCase):
    def test_todas_bien(self):
        datos = probar("def sumar_hasta(n):\n    return sum(range(n + 1))\n")
        self.assertEqual(
            datos["pruebas"],
            [
                {"llamada": "sumar_hasta(3)", "esperado": "6", "ok": True, "obtenido": "6"},
                {"llamada": "sumar_hasta(0)", "esperado": "0", "ok": True, "obtenido": "0"},
            ],
        )

    def test_resultado_distinto_se_muestra_con_repr(self):
        datos = probar("def sumar_hasta(n):\n    return str(n)\n")
        self.assertEqual(datos["pruebas"][0]["obtenido"], "'3'")
        self.assertFalse(datos["pruebas"][0]["ok"])

    def test_error_con_la_linea_del_usuario(self):
        datos = probar("def sumar_hasta(n):\n    x = 1\n    return y\n")
        self.assertEqual(datos["pruebas"][0]["error"], "NameError: name 'y' is not defined (línea 3)")

    def test_error_de_sintaxis(self):
        datos = probar("def sumar_hasta(n)\n    return n\n")
        self.assertIn("SyntaxError", datos["error"])
        self.assertIn("(línea 1)", datos["error"])

    def test_funcion_con_otro_nombre(self):
        self.assertEqual(probar("def sumar(n):\n    return n\n"), {"falta_funcion": True})

    def test_la_llamada_muestra_la_entrada_antes_de_modificarla(self):
        datos = probar(
            "def vaciar(lista):\n    lista.clear()\n    return 0\n",
            funcion="vaciar",
            pruebas=[{"entrada": [[1, 2]], "salida": 0}],
        )
        self.assertEqual(datos["pruebas"][0]["llamada"], "vaciar([1, 2])")

    def test_resultados_largos_se_recortan(self):
        datos = probar("def sumar_hasta(n):\n    return 'x' * 1000\n")
        self.assertLessEqual(len(datos["pruebas"][0]["obtenido"]), 201)


if __name__ == "__main__":
    unittest.main()
