"""Tests de scripts/verificar_ejercicios.py.

Correr desde la raíz del repositorio:
    python -m unittest discover tests
"""

import contextlib
import io
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))

import verificar_ejercicios  # noqa: E402
from test_validar_contenido import (  # noqa: E402
    EJERCICIO_IMPLEMENTAR,
    EJERCICIO_PREDECIR,
    ContenidoDePrueba,
)


class TestVerificarEjercicios(ContenidoDePrueba):
    def setUp(self):
        super().setUp()
        self.crear_tema("lenguajes", "listas")

    def correr(self, *argumentos):
        """Devuelve (código de salida, texto impreso)."""
        salida = io.StringIO()
        with contextlib.redirect_stdout(salida):
            codigo = verificar_ejercicios.main(["--contenido", str(self.raiz), *argumentos])
        return codigo, salida.getvalue()

    def test_contenido_correcto(self):
        self.escribir("lenguajes/listas/ejercicios/01-p.yaml", EJERCICIO_PREDECIR.format(id="p"))
        self.escribir("lenguajes/listas/ejercicios/02-i.yaml", EJERCICIO_IMPLEMENTAR.format(id="i"))
        codigo, texto = self.correr()
        self.assertEqual(codigo, 0, texto)
        self.assertIn("Todo da bien", texto)

    def test_predecir_con_salida_equivocada(self):
        texto_yaml = EJERCICIO_PREDECIR.format(id="p").replace("salida_esperada: |\n  1\n", "salida_esperada: |\n  2\n")
        self.escribir("lenguajes/listas/ejercicios/01-p.yaml", texto_yaml)
        codigo, texto = self.correr()
        self.assertEqual(codigo, 1)
        self.assertIn("se esperaba", texto)

    def test_solucion_que_no_pasa_las_pruebas(self):
        texto_yaml = EJERCICIO_IMPLEMENTAR.format(id="i").replace("return a + b", "return a - b")
        self.escribir("lenguajes/listas/ejercicios/01-i.yaml", texto_yaml)
        codigo, texto = self.correr()
        self.assertEqual(codigo, 1)
        self.assertIn("la solución no pasa las pruebas", texto)

    def test_codigo_inicial_que_ya_resuelve(self):
        texto_yaml = (
            EJERCICIO_IMPLEMENTAR.format(id="b")
            .replace("tipo: implementar", "tipo: bug")
            .replace("      pass", "      return a + b")
        )
        self.escribir("lenguajes/listas/ejercicios/01-b.yaml", texto_yaml)
        codigo, texto = self.correr()
        self.assertEqual(codigo, 1)
        self.assertIn("no hay nada que resolver", texto)

    def test_traducir_no_ejecuta_el_codigo_de_partida(self):
        texto_yaml = (
            EJERCICIO_IMPLEMENTAR.format(id="t")
            .replace("tipo: implementar", "tipo: traducir")
            .replace("def sumar(a, b):\n      pass", "function sumar(a, b) { return a + b; }")
            + "lenguaje_origen: javascript\n"
        )
        self.escribir("lenguajes/listas/ejercicios/01-t.yaml", texto_yaml)
        codigo, texto = self.correr()
        self.assertEqual(codigo, 0, texto)

    def test_ejercicio_en_otro_lenguaje_se_saltea(self):
        texto_yaml = EJERCICIO_PREDECIR.format(id="p").replace("lenguaje: python", "lenguaje: c")
        self.escribir("lenguajes/listas/ejercicios/01-p.yaml", texto_yaml)
        codigo, texto = self.correr()
        self.assertEqual(codigo, 0, texto)
        self.assertIn("se saltea", texto)

    def test_bloques_de_teoria_comparten_variables(self):
        self.crear_tema("lenguajes", "bucles", teoria="```python\nx = 2\n```\n\nTexto.\n\n```python\nprint(x * 3)\n```\n")
        codigo, texto = self.correr("bucles")
        self.assertEqual(codigo, 0, texto)
        self.assertIn("2 bloque(s)", texto)

    def test_bloque_de_teoria_que_falla(self):
        self.crear_tema("lenguajes", "bucles", teoria="```python\nprint(no_existe)\n```\n")
        codigo, texto = self.correr("bucles")
        self.assertEqual(codigo, 1)
        self.assertIn("NameError", texto)

    def test_bucle_infinito_en_predecir_se_corta(self):
        # BUG-015: antes el verificador quedaba colgado para siempre.
        texto_yaml = EJERCICIO_PREDECIR.format(id="p").replace("  print(1)\n", "  while True:\n      pass\n")
        self.escribir("lenguajes/listas/ejercicios/01-p.yaml", texto_yaml)
        codigo, texto = self.correr_con_limite_corto()
        self.assertEqual(codigo, 1)
        self.assertIn("¿bucle infinito?", texto)

    def test_bug_con_bucle_infinito_en_el_codigo_inicial_es_valido(self):
        # El bucle infinito es el bug a arreglar: cuenta como "no pasa".
        texto_yaml = (
            EJERCICIO_IMPLEMENTAR.format(id="b")
            .replace("tipo: implementar", "tipo: bug")
            .replace("      pass", "      while True:\n          pass")
        )
        self.escribir("lenguajes/listas/ejercicios/01-b.yaml", texto_yaml)
        codigo, texto = self.correr_con_limite_corto()
        self.assertEqual(codigo, 0, texto)
        self.assertIn("bucle infinito", texto)

    def test_input_no_esta_disponible(self):
        # BUG-016: el editor del sitio no soporta input() (D-007).
        texto_yaml = EJERCICIO_PREDECIR.format(id="p").replace("  print(1)\n", "  print(input())\n")
        self.escribir("lenguajes/listas/ejercicios/01-p.yaml", texto_yaml)
        codigo, texto = self.correr()
        self.assertEqual(codigo, 1)
        self.assertIn("input() no está disponible", texto)

    def test_error_en_teoria_sugiere_pycon(self):
        # BUG-022: los errores a propósito van en ```pycon o ```text.
        self.crear_tema(
            "lenguajes",
            "bucles",
            teoria="```pycon\n>>> [1][4]\nIndexError\n```\n\n```python\nprint([1][4])\n```\n",
        )
        codigo, texto = self.correr("bucles")
        self.assertEqual(codigo, 1)
        self.assertIn("el bloque 1 falla", texto)  # el ```pycon no cuenta
        self.assertIn("```pycon", texto)

    def correr_con_limite_corto(self):
        limite_original = verificar_ejercicios.LIMITE_SEGUNDOS
        verificar_ejercicios.LIMITE_SEGUNDOS = 1
        try:
            return self.correr()
        finally:
            verificar_ejercicios.LIMITE_SEGUNDOS = limite_original

    def test_tema_inexistente(self):
        codigo, texto = self.correr("no-existe")
        self.assertEqual(codigo, 1)
        self.assertIn("No encontré", texto)
