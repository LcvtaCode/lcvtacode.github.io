"""Tests de scripts/validar_contenido.py.

Correr desde la raíz del repositorio:
    python -m unittest discover tests

Cada test arma un contenido mínimo en una carpeta temporal, le mete un
error a propósito y comprueba que el validador lo encuentre.
"""

import sys
import tempfile
import textwrap
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))

import validar_contenido  # noqa: E402

TEMA_BASE = """\
id: {id}
titulo: Título de {id}
descripcion: Descripción de {id}.
rama: {rama}
nivel: principiante
duracion_min: 20
"""

EJERCICIO_PREDECIR = """\
id: {id}
tipo: predecir
lenguaje: python
enunciado: ¿Qué imprime?
codigo: |
  print(1)
salida_esperada: |
  1
solucion: Imprime 1.
"""

EJERCICIO_IMPLEMENTAR = """\
id: {id}
tipo: implementar
lenguaje: python
enunciado: Sumá dos números.
codigo_inicial: |
  def sumar(a, b):
      pass
funcion: sumar
pruebas:
  - entrada: [1, 2]
    salida: 3
pistas:
  - Usá +.
solucion: |
  def sumar(a, b):
      return a + b
"""


class ContenidoDePrueba(unittest.TestCase):
    """Base: crea content/ y src/components/ en una carpeta temporal."""

    def setUp(self):
        self._temporal = tempfile.TemporaryDirectory()
        base = Path(self._temporal.name)
        self.raiz = base / "content"
        self.raiz.mkdir()
        self.componentes = base / "components"
        self.componentes.mkdir()
        (self.componentes / "MiAnimacion.svelte").write_text("", encoding="utf-8")

    def tearDown(self):
        self._temporal.cleanup()

    def escribir(self, ruta_relativa, texto):
        ruta = self.raiz / ruta_relativa
        ruta.parent.mkdir(parents=True, exist_ok=True)
        ruta.write_text(textwrap.dedent(texto), encoding="utf-8")

    def crear_tema(self, rama, tema_id, extra="", teoria="## Teoría\n\nTexto.\n"):
        self.escribir(f"{rama}/{tema_id}/tema.yaml", TEMA_BASE.format(id=tema_id, rama=rama) + extra)
        if teoria is not None:
            self.escribir(f"{rama}/{tema_id}/teoria.md", teoria)

    def validar(self):
        errores, _, _ = validar_contenido.validar(self.raiz, self.componentes)
        return errores

    def assertHayError(self, fragmento):
        errores = self.validar()
        self.assertTrue(
            any(fragmento in e for e in errores),
            f"se esperaba un error con {fragmento!r}; hubo: {errores}",
        )

    def assertSinErrores(self):
        self.assertEqual(self.validar(), [])


class TestContenidoValido(ContenidoDePrueba):
    def test_contenido_completo_sin_errores(self):
        self.crear_tema("matematica", "logaritmos")
        self.crear_tema("lenguajes", "listas")
        self.crear_tema(
            "algoritmos",
            "busqueda-binaria",
            extra=(
                "depende_de: [listas]\n"
                "puentes:\n"
                "  - tema: logaritmos\n"
                "    motivo: Los pasos crecen como log₂(n).\n"
                "lenguajes: [python, c]\n"
                "visualizador: MiAnimacion\n"
            ),
        )
        self.escribir("algoritmos/busqueda-binaria/ejercicios/01-predecir.yaml", EJERCICIO_PREDECIR.format(id="bb-predecir"))
        self.escribir("algoritmos/busqueda-binaria/ejercicios/02-implementar.yaml", EJERCICIO_IMPLEMENTAR.format(id="bb-implementar"))

        errores, temas, ejercicios = validar_contenido.validar(self.raiz, self.componentes)
        self.assertEqual(errores, [])
        self.assertEqual((temas, ejercicios), (3, 2))

    def test_salida_esperada_vacia_es_valida(self):
        self.crear_tema("lenguajes", "listas")
        self.escribir(
            "lenguajes/listas/ejercicios/01-predecir.yaml",
            EJERCICIO_PREDECIR.format(id="x").replace("salida_esperada: |\n  1\n", 'salida_esperada: ""\n'),
        )
        self.assertSinErrores()


class TestTema(ContenidoDePrueba):
    def test_id_distinto_de_la_carpeta(self):
        self.escribir("lenguajes/listas/tema.yaml", TEMA_BASE.format(id="otra-cosa", rama="lenguajes"))
        self.escribir("lenguajes/listas/teoria.md", "Texto")
        self.assertHayError("debe ser igual al nombre de la carpeta")

    def test_falta_campo_obligatorio(self):
        self.escribir("lenguajes/listas/tema.yaml", "id: listas\nrama: lenguajes\n")
        self.escribir("lenguajes/listas/teoria.md", "Texto")
        self.assertHayError("falta el campo obligatorio 'titulo'")

    def test_campo_desconocido(self):
        self.crear_tema("lenguajes", "listas", extra="dependencias: [bucles]\n")
        self.assertHayError("campo desconocido 'dependencias'")

    def test_clave_repetida(self):
        self.crear_tema("lenguajes", "listas", extra="nivel: avanzado\n")
        self.assertHayError("está repetida")

    def test_yaml_roto_indica_linea(self):
        self.escribir("lenguajes/listas/tema.yaml", "id: listas\ntitulo: [sin cerrar\n")
        self.escribir("lenguajes/listas/teoria.md", "Texto")
        self.assertHayError("YAML inválido (línea")

    def test_rama_no_coincide_con_la_carpeta(self):
        self.escribir("lenguajes/listas/tema.yaml", TEMA_BASE.format(id="listas", rama="algoritmos"))
        self.escribir("lenguajes/listas/teoria.md", "Texto")
        self.assertHayError("no coincide con la carpeta")

    def test_duracion_booleana(self):
        self.escribir(
            "lenguajes/listas/tema.yaml",
            TEMA_BASE.format(id="listas", rama="lenguajes").replace("duracion_min: 20", "duracion_min: true"),
        )
        self.escribir("lenguajes/listas/teoria.md", "Texto")
        self.assertHayError("'duracion_min' debe ser un entero positivo")

    def test_lenguaje_desconocido(self):
        self.crear_tema("lenguajes", "listas", extra="lenguajes: [python, java]\n")
        self.assertHayError("'lenguajes' debe ser una lista")

    def test_visualizador_inexistente(self):
        self.crear_tema("lenguajes", "listas", extra="visualizador: NoExiste\n")
        self.assertHayError("no existe el componente")

    def test_carpeta_de_rama_desconocida(self):
        self.crear_tema("fisica", "inercia")
        self.assertHayError("carpeta de rama desconocida")

    def test_tema_sin_tema_yaml(self):
        (self.raiz / "lenguajes" / "listas").mkdir(parents=True)
        self.assertHayError("cada tema necesita un tema.yaml")

    def test_id_repetido_en_dos_ramas(self):
        self.crear_tema("lenguajes", "listas")
        self.escribir("algoritmos/listas/tema.yaml", TEMA_BASE.format(id="listas", rama="algoritmos"))
        self.escribir("algoritmos/listas/teoria.md", "Texto")
        self.assertHayError("el id 'listas' ya lo usa")


class TestTeoria(ContenidoDePrueba):
    def test_falta_teoria(self):
        self.crear_tema("lenguajes", "listas", teoria=None)
        self.assertHayError("falta el archivo de teoría")

    def test_teoria_con_frontmatter(self):
        self.crear_tema("lenguajes", "listas", teoria="---\ntitle: Listas\n---\nTexto\n")
        self.assertHayError("sin frontmatter")


class TestMapa(ContenidoDePrueba):
    def test_dependencia_inexistente(self):
        self.crear_tema("lenguajes", "listas", extra="depende_de: [bucles]\n")
        self.assertHayError("depende de 'bucles', que no existe")

    def test_depende_de_si_mismo(self):
        self.crear_tema("lenguajes", "listas", extra="depende_de: [listas]\n")
        self.assertHayError("no puede depender de sí mismo")

    def test_ciclo_de_tres_temas(self):
        self.crear_tema("lenguajes", "a", extra="depende_de: [b]\n")
        self.crear_tema("lenguajes", "b", extra="depende_de: [c]\n")
        self.crear_tema("lenguajes", "c", extra="depende_de: [a]\n")
        errores = self.validar()
        ciclos = [e for e in errores if "ciclo" in e]
        # Un solo aviso por ciclo, aunque se lo encuentre desde cualquier tema.
        self.assertEqual(len(ciclos), 1, errores)
        self.assertIn("a → b → c → a", ciclos[0])

    def test_dependencias_en_diamante_no_son_ciclo(self):
        self.crear_tema("lenguajes", "base")
        self.crear_tema("lenguajes", "izq", extra="depende_de: [base]\n")
        self.crear_tema("lenguajes", "der", extra="depende_de: [base]\n")
        self.crear_tema("lenguajes", "arriba", extra="depende_de: [izq, der]\n")
        self.assertSinErrores()

    def test_puente_a_la_misma_rama(self):
        self.crear_tema("lenguajes", "bucles")
        self.crear_tema("lenguajes", "listas", extra="puentes:\n  - tema: bucles\n    motivo: x\n")
        self.assertHayError("debe ir a un tema de otra rama")

    def test_puente_declarado_en_los_dos_lados(self):
        self.crear_tema("matematica", "logaritmos", extra="puentes:\n  - tema: busqueda\n    motivo: x\n")
        self.crear_tema("algoritmos", "busqueda", extra="puentes:\n  - tema: logaritmos\n    motivo: x\n")
        self.assertHayError("va en un solo lado")

    def test_puente_sin_motivo(self):
        self.crear_tema("matematica", "logaritmos")
        self.crear_tema("algoritmos", "busqueda", extra="puentes:\n  - logaritmos\n")
        self.assertHayError("exactamente los campos 'tema' y 'motivo'")


class TestEjercicios(ContenidoDePrueba):
    def setUp(self):
        super().setUp()
        self.crear_tema("lenguajes", "listas")

    def test_predecir_sin_salida_esperada(self):
        texto = EJERCICIO_PREDECIR.format(id="x").replace("salida_esperada: |\n  1\n", "")
        self.escribir("lenguajes/listas/ejercicios/01-predecir.yaml", texto)
        self.assertHayError("falta el campo obligatorio 'salida_esperada'")

    def test_tipo_desconocido(self):
        texto = EJERCICIO_PREDECIR.format(id="x").replace("tipo: predecir", "tipo: adivinar")
        self.escribir("lenguajes/listas/ejercicios/01-x.yaml", texto)
        self.assertHayError("'tipo' debe ser uno de")

    def test_id_de_ejercicio_repetido(self):
        self.escribir("lenguajes/listas/ejercicios/01-a.yaml", EJERCICIO_PREDECIR.format(id="repetido"))
        self.escribir("lenguajes/listas/ejercicios/02-b.yaml", EJERCICIO_PREDECIR.format(id="repetido"))
        self.assertHayError("el id 'repetido' ya lo usa")

    def test_nombre_de_archivo_invalido(self):
        self.escribir("lenguajes/listas/ejercicios/predecir.yaml", EJERCICIO_PREDECIR.format(id="x"))
        self.assertHayError("NN-nombre.yaml")

    def test_numero_de_archivo_repetido(self):
        self.escribir("lenguajes/listas/ejercicios/01-a.yaml", EJERCICIO_PREDECIR.format(id="a"))
        self.escribir("lenguajes/listas/ejercicios/01-b.yaml", EJERCICIO_PREDECIR.format(id="b"))
        self.assertHayError("el orden queda ambiguo")

    def test_prueba_sin_lista_de_argumentos(self):
        texto = EJERCICIO_IMPLEMENTAR.format(id="x").replace("entrada: [1, 2]", "entrada: 5")
        self.escribir("lenguajes/listas/ejercicios/01-x.yaml", texto)
        self.assertHayError("'entrada' es la lista de argumentos")

    def test_traducir_necesita_lenguaje_origen_distinto(self):
        texto = (
            EJERCICIO_IMPLEMENTAR.format(id="x")
            .replace("tipo: implementar", "tipo: traducir")
            + "lenguaje_origen: python\n"
        )
        self.escribir("lenguajes/listas/ejercicios/01-x.yaml", texto)
        self.assertHayError("tiene que ser distinto de 'lenguaje'")

    def test_campo_de_otro_tipo(self):
        texto = EJERCICIO_PREDECIR.format(id="x") + "funcion: sumar\n"
        self.escribir("lenguajes/listas/ejercicios/01-x.yaml", texto)
        self.assertHayError("campo desconocido 'funcion'")


class TestLineaDeComandos(unittest.TestCase):
    def test_carpeta_inexistente_devuelve_1(self):
        self.assertEqual(validar_contenido.main(["no/existe/esta/carpeta"]), 1)


if __name__ == "__main__":
    unittest.main()
