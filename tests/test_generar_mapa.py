"""Tests de scripts/generar_mapa.py.

Correr desde la raíz del repositorio:
    python -m unittest discover tests
"""

import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))

import generar_mapa  # noqa: E402
from test_validar_contenido import (  # noqa: E402
    EJERCICIO_IMPLEMENTAR,
    EJERCICIO_PREDECIR,
    ContenidoDePrueba,
)


class TestGenerarMapa(ContenidoDePrueba):
    def setUp(self):
        super().setUp()
        self.salida = self.raiz.parent / "generado" / "mapa.json"

    def generar(self):
        return generar_mapa.generar(self.raiz, self.salida, self.componentes)

    def crear_contenido_valido(self, puente_desde_matematica=False):
        puente_en_algoritmos = (
            "" if puente_desde_matematica
            else "puentes:\n  - tema: logaritmos\n    motivo: Pasos en log₂(n).\n"
        )
        puente_en_matematica = (
            "puentes:\n  - tema: busqueda-binaria\n    motivo: Pasos en log₂(n).\n"
            if puente_desde_matematica else ""
        )
        self.crear_tema("matematica", "logaritmos", extra=puente_en_matematica)
        self.crear_tema("lenguajes", "listas", extra="lenguajes: [python]\n")
        self.crear_tema("lenguajes", "bucles")
        self.crear_tema(
            "algoritmos",
            "busqueda-binaria",
            extra=(
                "depende_de: [listas, bucles]\n"
                + puente_en_algoritmos
                + "lenguajes: [python, c, javascript]\n"
                "visualizador: MiAnimacion\n"
            ),
        )
        self.escribir("algoritmos/busqueda-binaria/ejercicios/01-predecir.yaml", EJERCICIO_PREDECIR.format(id="bb-p"))
        self.escribir("algoritmos/busqueda-binaria/ejercicios/02-implementar.yaml", EJERCICIO_IMPLEMENTAR.format(id="bb-i"))

    def test_escribe_el_mapa_esperado(self):
        self.crear_contenido_valido()
        errores, _ = self.generar()
        self.assertEqual(errores, [])

        mapa = json.loads(self.salida.read_text(encoding="utf-8"))
        self.assertEqual(mapa["version"], 1)
        self.assertEqual([r["id"] for r in mapa["ramas"]], ["lenguajes", "algoritmos", "matematica", "ia"])
        # Temas ordenados por id.
        self.assertEqual(
            [t["id"] for t in mapa["temas"]],
            ["bucles", "busqueda-binaria", "listas", "logaritmos"],
        )
        busqueda = mapa["temas"][1]
        self.assertEqual(busqueda["depende_de"], ["bucles", "listas"])
        self.assertEqual(busqueda["lenguajes"], ["c", "javascript", "python"])
        self.assertEqual(busqueda["visualizador"], "MiAnimacion")
        self.assertEqual(busqueda["ejercicios"], 2)
        self.assertEqual(busqueda["rama"], "algoritmos")

        bucles = mapa["temas"][0]
        self.assertEqual(bucles["depende_de"], [])
        self.assertIsNone(bucles["visualizador"])
        self.assertEqual(bucles["ejercicios"], 0)

        self.assertEqual(
            mapa["puentes"],
            [{"a": "busqueda-binaria", "b": "logaritmos", "motivo": "Pasos en log₂(n)."}],
        )

    def test_el_lado_donde_se_declara_el_puente_no_cambia_el_mapa(self):
        self.crear_contenido_valido(puente_desde_matematica=False)
        self.generar()
        desde_algoritmos = self.salida.read_bytes()

        self.tearDown()
        self.setUp()
        self.crear_contenido_valido(puente_desde_matematica=True)
        self.generar()
        self.assertEqual(self.salida.read_bytes(), desde_algoritmos)

    def test_dos_corridas_dan_el_mismo_archivo(self):
        self.crear_contenido_valido()
        self.generar()
        primera = self.salida.read_bytes()
        self.generar()
        self.assertEqual(self.salida.read_bytes(), primera)

    def test_guarda_utf8_sin_escapes_y_con_lf(self):
        self.crear_contenido_valido()
        self.generar()
        crudo = self.salida.read_bytes()
        self.assertIn("log₂".encode("utf-8"), crudo)
        self.assertNotIn(b"\r\n", crudo)
        self.assertTrue(crudo.endswith(b"\n"))

    def test_con_errores_no_escribe_nada(self):
        self.crear_tema("lenguajes", "listas", extra="depende_de: [no-existe]\n")
        errores, mapa = self.generar()
        self.assertIsNone(mapa)
        self.assertTrue(any("no-existe" in e for e in errores), errores)
        self.assertFalse(self.salida.exists())

    def test_linea_de_comandos_devuelve_1_si_hay_errores(self):
        self.crear_tema("lenguajes", "listas", extra="depende_de: [no-existe]\n")
        codigo = generar_mapa.main(["--contenido", str(self.raiz), "--salida", str(self.salida)])
        self.assertEqual(codigo, 1)
        self.assertFalse(self.salida.exists())
