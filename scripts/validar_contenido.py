"""Valida los temas de content/ según el esquema de D-011.

Uso (desde la raíz del repositorio):
    python scripts/validar_contenido.py              # valida content/
    python scripts/validar_contenido.py otra/carpeta # valida otra carpeta

Revisa cada tema.yaml, su teoria.md y sus ejercicios, y después el mapa
completo: ids únicos, dependencias y puentes que existen, y que no haya
ciclos. Muestra todos los errores juntos y sale con código 1 si hay alguno.

El esquema está explicado en docs/ia/ARQUITECTURA.md ("Formato del contenido").
"""

import re
import sys
from pathlib import Path

import yaml

RAIZ_PROYECTO = Path(__file__).resolve().parent.parent

RAMAS = {"lenguajes", "algoritmos", "matematica", "ia"}
NIVELES = {"principiante", "intermedio", "avanzado"}
LENGUAJES = {"python", "javascript", "c"}
TIPOS = {"predecir", "completar", "bug", "traducir", "implementar"}

# kebab-case: minúsculas y números separados por guiones simples.
PATRON_ID = re.compile(r"^[a-z0-9]+(-[a-z0-9]+)*$")
# Archivos de ejercicio: dos dígitos, guion y nombre (01-predecir.yaml).
PATRON_ARCHIVO_EJERCICIO = re.compile(r"^(\d{2})-[a-z0-9-]+\.yaml$")

# Campos de tema.yaml: True = obligatorio, False = opcional.
CAMPOS_TEMA = {
    "id": True,
    "titulo": True,
    "descripcion": True,
    "rama": True,
    "nivel": True,
    "duracion_min": True,
    "depende_de": False,
    "puentes": False,
    "lenguajes": False,
    "visualizador": False,
}

# Campos de un ejercicio: los comunes más los de su tipo.
CAMPOS_EJERCICIO_COMUNES = {
    "id": True,
    "tipo": True,
    "lenguaje": True,
    "enunciado": True,
    "solucion": True,
    "pistas": False,
}
CAMPOS_CON_PRUEBAS = {"codigo_inicial": True, "funcion": True, "pruebas": True}
CAMPOS_EJERCICIO_POR_TIPO = {
    "predecir": {"codigo": True, "salida_esperada": True},
    "completar": CAMPOS_CON_PRUEBAS,
    "bug": CAMPOS_CON_PRUEBAS,
    "implementar": CAMPOS_CON_PRUEBAS,
    "traducir": {**CAMPOS_CON_PRUEBAS, "lenguaje_origen": True},
}


# ---------------------------------------------------------------------------
# Lectura de YAML
# ---------------------------------------------------------------------------

class CargadorEstricto(yaml.SafeLoader):
    """Igual que safe_load, pero falla si un mapa repite una clave.

    PyYAML, por defecto, se queda con el último valor sin avisar (D-012).
    """


def _mapa_sin_claves_repetidas(cargador, nodo, deep=False):
    vistas = set()
    for nodo_clave, _ in nodo.value:
        clave = cargador.construct_object(nodo_clave, deep=deep)
        if clave in vistas:
            raise yaml.constructor.ConstructorError(
                None, None, f"la clave {clave!r} está repetida", nodo_clave.start_mark
            )
        vistas.add(clave)
    return cargador.construct_mapping(nodo, deep=deep)


CargadorEstricto.add_constructor(
    yaml.resolver.BaseResolver.DEFAULT_MAPPING_TAG, _mapa_sin_claves_repetidas
)


# Errores de sintaxis frecuentes al escribir contenido, con su arreglo.
# El resto se muestra tal cual lo da PyYAML (en inglés).
ERRORES_YAML_FRECUENTES = [
    ("found character '\\t'",
     "hay una tabulación; en YAML se indenta solo con espacios"),
    ("mapping values are not allowed here",
     "hay un ': ' dentro de un texto sin comillas; poné ese texto entre comillas"),
    ("found unexpected end of stream",
     "falta cerrar unas comillas"),
    ("expected ',' or ']'",
     "falta cerrar un corchete ]"),
]


def traducir_error_yaml(problema):
    for original, explicacion in ERRORES_YAML_FRECUENTES:
        if original in problema:
            return explicacion
    return problema


def leer_yaml(ruta, errores):
    """Devuelve el contenido de un YAML como dict, o None si no se pudo leer."""
    try:
        texto = ruta.read_text(encoding="utf-8")
    except UnicodeDecodeError:
        errores.agregar(ruta, "el archivo no está guardado en UTF-8")
        return None
    try:
        datos = yaml.load(texto, Loader=CargadorEstricto)
    except yaml.YAMLError as error:
        marca = getattr(error, "problem_mark", None)
        linea = f" (línea {marca.line + 1})" if marca else ""
        problema = getattr(error, "problem", None) or str(error)
        errores.agregar(ruta, f"YAML inválido{linea}: {traducir_error_yaml(problema)}")
        return None
    if not isinstance(datos, dict):
        errores.agregar(ruta, "debe contener campos (clave: valor), no una lista ni un texto suelto")
        return None
    return datos


# ---------------------------------------------------------------------------
# Ayudantes
# ---------------------------------------------------------------------------

class Errores:
    """Junta los errores con la ruta del archivo, relativa a la raíz del contenido."""

    def __init__(self, raiz):
        self.raiz = raiz
        self.lista = []

    def relativa(self, ruta):
        """Ruta corta para mostrar ("content/algoritmos/x/tema.yaml")."""
        try:
            return ruta.relative_to(self.raiz.parent).as_posix()
        except ValueError:
            return str(ruta)

    def agregar(self, ruta, mensaje):
        self.lista.append(f"{self.relativa(ruta)}: {mensaje}")


def es_texto(valor):
    return isinstance(valor, str) and valor.strip() != ""


def es_lista_de_textos(valor):
    return isinstance(valor, list) and all(es_texto(v) for v in valor)


def revisar_campos(datos, esquema, ruta, errores):
    """Avisa de campos obligatorios que faltan y de campos desconocidos."""
    for campo, obligatorio in esquema.items():
        if obligatorio and campo not in datos:
            errores.agregar(ruta, f"falta el campo obligatorio '{campo}'")
    for campo in datos:
        if campo not in esquema:
            errores.agregar(ruta, f"campo desconocido '{campo}' (¿error de tipeo?)")


def lista_ordenada(conjunto):
    return ", ".join(sorted(conjunto))


def es_uno_de(valor, opciones):
    """True si valor es un texto de la lista de opciones.

    Comprueba el tipo primero: una lista o un mapa no se pueden buscar en un
    conjunto y harían caer el validador con un TypeError.
    """
    return isinstance(valor, str) and valor in opciones


# ---------------------------------------------------------------------------
# Validación de un tema
# ---------------------------------------------------------------------------

def validar_tema(carpeta, datos, ruta, errores, carpeta_componentes):
    """Revisa los campos de un tema.yaml uno por uno."""
    revisar_campos(datos, CAMPOS_TEMA, ruta, errores)

    tema_id = datos.get("id")
    if "id" in datos:
        if not isinstance(tema_id, str) or not PATRON_ID.match(tema_id):
            errores.agregar(ruta, f"'id' debe estar en kebab-case sin tildes (vale {tema_id!r})")
        elif tema_id != carpeta.name:
            errores.agregar(ruta, f"'id' ({tema_id}) debe ser igual al nombre de la carpeta ({carpeta.name})")

    for campo in ("titulo", "descripcion"):
        if campo in datos and not es_texto(datos[campo]):
            errores.agregar(ruta, f"'{campo}' debe ser un texto no vacío")

    rama = datos.get("rama")
    if "rama" in datos:
        if not es_uno_de(rama, RAMAS):
            errores.agregar(ruta, f"'rama' debe ser una de: {lista_ordenada(RAMAS)} (vale {rama!r})")
        elif rama != carpeta.parent.name:
            errores.agregar(ruta, f"'rama' ({rama}) no coincide con la carpeta donde está ({carpeta.parent.name})")

    if "nivel" in datos and not es_uno_de(datos["nivel"], NIVELES):
        errores.agregar(ruta, f"'nivel' debe ser uno de: {lista_ordenada(NIVELES)} (vale {datos['nivel']!r})")

    duracion = datos.get("duracion_min")
    # bool es subclase de int en Python: hay que excluirlo a mano.
    if "duracion_min" in datos and (
        not isinstance(duracion, int) or isinstance(duracion, bool) or duracion <= 0
    ):
        errores.agregar(ruta, f"'duracion_min' debe ser un entero positivo (vale {duracion!r})")

    depende_de = datos.get("depende_de", [])
    if not es_lista_de_textos(depende_de):
        errores.agregar(ruta, "'depende_de' debe ser una lista de ids")
        depende_de = []
    else:
        if tema_id in depende_de:
            errores.agregar(ruta, "un tema no puede depender de sí mismo")
        repetidos = {d for d in depende_de if depende_de.count(d) > 1}
        if repetidos:
            errores.agregar(ruta, f"'depende_de' repite: {lista_ordenada(repetidos)}")

    puentes = []
    crudos = datos.get("puentes", [])
    if not isinstance(crudos, list):
        errores.agregar(ruta, "'puentes' debe ser una lista de {tema, motivo}")
        crudos = []
    for i, puente in enumerate(crudos, start=1):
        if not isinstance(puente, dict) or set(puente) != {"tema", "motivo"}:
            errores.agregar(ruta, f"el puente {i} debe tener exactamente los campos 'tema' y 'motivo'")
            continue
        if not es_texto(puente["tema"]) or not es_texto(puente["motivo"]):
            errores.agregar(ruta, f"el puente {i} necesita 'tema' y 'motivo' como textos no vacíos")
            continue
        puentes.append(puente["tema"])

    lenguajes = datos.get("lenguajes", [])
    if not isinstance(lenguajes, list) or not all(es_uno_de(l, LENGUAJES) for l in lenguajes):
        errores.agregar(ruta, f"'lenguajes' debe ser una lista con valores de: {lista_ordenada(LENGUAJES)}")

    if "visualizador" in datos:
        visualizador = datos["visualizador"]
        if not es_texto(visualizador):
            errores.agregar(ruta, "'visualizador' debe ser el nombre de un componente")
        elif not (carpeta_componentes / f"{visualizador}.svelte").is_file():
            errores.agregar(ruta, f"no existe el componente src/components/{visualizador}.svelte")

    return {
        "rama": rama,
        "ruta": ruta,
        "depende_de": depende_de,
        "puentes": puentes,
    }


def validar_teoria(carpeta, errores):
    ruta = carpeta / "teoria.md"
    if not ruta.is_file():
        parecidos = [p.name for p in carpeta.glob("teoria.*") if p.is_file()]
        if parecidos:
            errores.agregar(ruta, f"falta el archivo de teoría; encontré {parecidos[0]}: renombralo a teoria.md")
        else:
            errores.agregar(ruta, "falta el archivo de teoría")
        return
    try:
        texto = ruta.read_text(encoding="utf-8")
    except UnicodeDecodeError:
        errores.agregar(ruta, "el archivo no está guardado en UTF-8")
        return
    if texto.strip() == "":
        errores.agregar(ruta, "la teoría está vacía")
    elif texto.lstrip().startswith("---"):
        errores.agregar(ruta, "la teoría va en Markdown puro: sin frontmatter (los datos van en tema.yaml)")


# ---------------------------------------------------------------------------
# Validación de la comparación entre lenguajes (D-021)
# ---------------------------------------------------------------------------

def validar_comparacion(carpeta, lenguajes_tema, errores):
    """Revisa comparacion.yaml, si existe.

    lenguajes_tema es la lista 'lenguajes' del tema, o None si tema.yaml no
    se pudo leer o la lista es inválida (ya se avisó): entonces no se exige
    ningún lenguaje en particular.
    """
    ruta = carpeta / "comparacion.yaml"
    if not ruta.is_file():
        if (carpeta / "comparacion.yml").is_file():
            errores.agregar(carpeta, "encontré comparacion.yml: renombralo a comparacion.yaml")
        return
    datos = leer_yaml(ruta, errores)
    if datos is None:
        return
    revisar_campos(datos, {"ejemplos": True}, ruta, errores)

    if lenguajes_tema is not None and len(set(lenguajes_tema)) < 2:
        errores.agregar(
            ruta,
            "para comparar hacen falta al menos dos lenguajes en 'lenguajes' de tema.yaml",
        )

    ejemplos = datos.get("ejemplos")
    if "ejemplos" not in datos:
        return
    if not isinstance(ejemplos, list) or not ejemplos:
        errores.agregar(ruta, "'ejemplos' debe ser una lista con al menos un ejemplo")
        return

    for i, ejemplo in enumerate(ejemplos, start=1):
        if not isinstance(ejemplo, dict):
            errores.agregar(ruta, f"el ejemplo {i} debe tener campos (titulo, salida y el código de cada lenguaje)")
            continue
        esquema = {"titulo": True, "explicacion": False, "salida": True}
        if lenguajes_tema is None:
            esquema.update({lenguaje: False for lenguaje in sorted(LENGUAJES)})
        else:
            esquema.update({lenguaje: True for lenguaje in lenguajes_tema})
        for campo, obligatorio in esquema.items():
            if obligatorio and campo not in ejemplo:
                errores.agregar(ruta, f"al ejemplo {i} le falta el campo obligatorio '{campo}'")
        for campo in ejemplo:
            if campo in esquema:
                continue
            if es_uno_de(campo, LENGUAJES):
                errores.agregar(
                    ruta,
                    f"el ejemplo {i} trae código en '{campo}', que no está en 'lenguajes' de tema.yaml",
                )
            else:
                errores.agregar(ruta, f"campo desconocido '{campo}' en el ejemplo {i} (¿error de tipeo?)")

        for campo in ("titulo", "explicacion", *sorted(LENGUAJES)):
            if campo in ejemplo and not es_texto(ejemplo[campo]):
                errores.agregar(ruta, f"en el ejemplo {i}, '{campo}' debe ser un texto no vacío")
        # La salida puede ser vacía (un programa que no imprime nada).
        if "salida" in ejemplo and not isinstance(ejemplo["salida"], str):
            errores.agregar(ruta, f"en el ejemplo {i}, 'salida' debe ser un texto (usá | para varias líneas)")


# ---------------------------------------------------------------------------
# Validación de ejercicios
# ---------------------------------------------------------------------------

def validar_ejercicios(carpeta, errores, ids_ejercicios):
    """Revisa los ejercicios de un tema. Devuelve cuántos archivos encontró."""
    carpeta_ejercicios = carpeta / "ejercicios"
    if carpeta_ejercicios.exists() and not carpeta_ejercicios.is_dir():
        errores.agregar(carpeta_ejercicios, "'ejercicios' tiene que ser una carpeta, no un archivo")
        return 0
    if not carpeta_ejercicios.is_dir():
        return 0

    numeros_vistos = {}
    cantidad = 0
    for ruta in sorted(carpeta_ejercicios.iterdir()):
        coincidencia = PATRON_ARCHIVO_EJERCICIO.match(ruta.name)
        if not ruta.is_file() or not coincidencia:
            mensaje = "los ejercicios se llaman NN-nombre.yaml (por ejemplo 01-predecir.yaml)"
            if ruta.suffix == ".yml":
                mensaje += f"; renombralo a {ruta.stem}.yaml"
            errores.agregar(ruta, mensaje)
            continue
        numero = coincidencia.group(1)
        if numero in numeros_vistos:
            errores.agregar(ruta, f"el número {numero} ya lo usa {numeros_vistos[numero]}: el orden queda ambiguo")
        numeros_vistos[numero] = ruta.name

        cantidad += 1
        datos = leer_yaml(ruta, errores)
        if datos is not None:
            validar_ejercicio(datos, ruta, errores, ids_ejercicios)
    return cantidad


def validar_ejercicio(datos, ruta, errores, ids_ejercicios):
    tipo = datos.get("tipo")
    if es_uno_de(tipo, CAMPOS_EJERCICIO_POR_TIPO):
        esquema = {**CAMPOS_EJERCICIO_COMUNES, **CAMPOS_EJERCICIO_POR_TIPO[tipo]}
    else:
        if "tipo" in datos:
            errores.agregar(ruta, f"'tipo' debe ser uno de: {lista_ordenada(TIPOS)} (vale {tipo!r})")
        # Sin tipo válido no se sabe qué campos exige: se aceptan todos como opcionales.
        esquema = dict(CAMPOS_EJERCICIO_COMUNES)
        for campos in CAMPOS_EJERCICIO_POR_TIPO.values():
            esquema.update({campo: False for campo in campos})
    revisar_campos(datos, esquema, ruta, errores)

    ejercicio_id = datos.get("id")
    if "id" in datos:
        if not isinstance(ejercicio_id, str) or not PATRON_ID.match(ejercicio_id):
            errores.agregar(ruta, f"'id' debe estar en kebab-case sin tildes (vale {ejercicio_id!r})")
        elif ejercicio_id in ids_ejercicios:
            errores.agregar(ruta, f"el id '{ejercicio_id}' ya lo usa {ids_ejercicios[ejercicio_id]}")
        else:
            ids_ejercicios[ejercicio_id] = errores.relativa(ruta)

    for campo in ("lenguaje", "lenguaje_origen"):
        if campo in datos and not es_uno_de(datos[campo], LENGUAJES):
            errores.agregar(ruta, f"'{campo}' debe ser uno de: {lista_ordenada(LENGUAJES)} (vale {datos[campo]!r})")
    if tipo == "traducir" and datos.get("lenguaje_origen") == datos.get("lenguaje"):
        errores.agregar(ruta, "en 'traducir', 'lenguaje_origen' tiene que ser distinto de 'lenguaje'")

    for campo in ("enunciado", "solucion", "codigo", "codigo_inicial"):
        if campo in datos and not es_texto(datos[campo]):
            errores.agregar(ruta, f"'{campo}' debe ser un texto no vacío")

    # La salida esperada puede ser vacía (un programa que no imprime nada).
    if "salida_esperada" in datos and not isinstance(datos["salida_esperada"], str):
        errores.agregar(ruta, "'salida_esperada' debe ser un texto (usá | para varias líneas)")

    if "funcion" in datos:
        funcion = datos["funcion"]
        if not isinstance(funcion, str) or not funcion.isidentifier():
            errores.agregar(ruta, f"'funcion' debe ser un nombre de función válido (vale {funcion!r})")

    if "pruebas" in datos:
        pruebas = datos["pruebas"]
        if not isinstance(pruebas, list) or not pruebas:
            errores.agregar(ruta, "'pruebas' debe ser una lista con al menos un caso")
        else:
            for i, prueba in enumerate(pruebas, start=1):
                if not isinstance(prueba, dict) or set(prueba) != {"entrada", "salida"}:
                    errores.agregar(ruta, f"la prueba {i} debe tener exactamente 'entrada' y 'salida'")
                elif not isinstance(prueba["entrada"], list):
                    errores.agregar(ruta, f"en la prueba {i}, 'entrada' es la lista de argumentos (usá [] si no hay)")

    if "pistas" in datos and not es_lista_de_textos(datos["pistas"]):
        errores.agregar(
            ruta,
            "'pistas' debe ser una lista de textos (si una pista tiene ': ', ponela entre comillas)",
        )


# ---------------------------------------------------------------------------
# Validación del mapa completo
# ---------------------------------------------------------------------------

def validar_mapa(temas, errores):
    """Revisa referencias entre temas, puentes repetidos y ciclos."""
    puentes_vistos = {}
    for tema_id, tema in temas.items():
        for dependencia in tema["depende_de"]:
            if dependencia not in temas:
                errores.agregar(tema["ruta"], f"depende de '{dependencia}', que no existe")

        for destino in tema["puentes"]:
            if destino not in temas:
                errores.agregar(tema["ruta"], f"tiene un puente a '{destino}', que no existe")
                continue
            if destino == tema_id or temas[destino]["rama"] == tema["rama"]:
                errores.agregar(tema["ruta"], f"el puente a '{destino}' debe ir a un tema de otra rama")
                continue
            # El puente no tiene dirección: {a, b} es el mismo que {b, a}.
            par = frozenset((tema_id, destino))
            if par in puentes_vistos:
                errores.agregar(
                    tema["ruta"],
                    f"el puente con '{destino}' ya está declarado en '{puentes_vistos[par]}' (va en un solo lado)",
                )
            else:
                puentes_vistos[par] = tema_id

    for ciclo in buscar_ciclos(temas):
        primero = temas[ciclo[0]]
        errores.agregar(primero["ruta"], "hay un ciclo de dependencias: " + " → ".join(ciclo))


def buscar_ciclos(temas):
    """Devuelve los ciclos de depende_de, cada uno una sola vez.

    Recorrido en profundidad: un tema "en curso" que vuelve a aparecer en el
    camino actual cierra un ciclo.
    """
    SIN_VISITAR, EN_CURSO, TERMINADO = 0, 1, 2
    estado = {tema_id: SIN_VISITAR for tema_id in temas}
    camino = []
    ciclos = {}

    def visitar(tema_id):
        estado[tema_id] = EN_CURSO
        camino.append(tema_id)
        for siguiente in temas[tema_id]["depende_de"]:
            if siguiente not in temas or siguiente == tema_id:
                continue  # ya se avisó (dependencia inexistente o a sí mismo)
            if estado[siguiente] == EN_CURSO:
                ciclo = camino[camino.index(siguiente):]
                # Se rota para empezar por el menor id: así no se repite el mismo ciclo.
                inicio = ciclo.index(min(ciclo))
                ciclo = ciclo[inicio:] + ciclo[:inicio]
                ciclos[tuple(ciclo)] = ciclo + [ciclo[0]]
            elif estado[siguiente] == SIN_VISITAR:
                visitar(siguiente)
        camino.pop()
        estado[tema_id] = TERMINADO

    for tema_id in sorted(temas):
        if estado[tema_id] == SIN_VISITAR:
            visitar(tema_id)
    return list(ciclos.values())


# ---------------------------------------------------------------------------
# Punto de entrada
# ---------------------------------------------------------------------------

def validar(raiz, carpeta_componentes=None):
    """Valida toda la carpeta de contenido.

    Devuelve (lista de errores, cantidad de temas, cantidad de ejercicios).
    """
    if carpeta_componentes is None:
        carpeta_componentes = RAIZ_PROYECTO / "src" / "components"
    errores = Errores(raiz)
    temas = {}
    ids_ejercicios = {}
    cantidad_ejercicios = 0

    for carpeta_rama in sorted(p for p in raiz.iterdir() if p.is_dir()):
        if carpeta_rama.name not in RAMAS:
            errores.agregar(carpeta_rama, f"carpeta de rama desconocida; las ramas son: {lista_ordenada(RAMAS)}")
            continue
        for carpeta in sorted(p for p in carpeta_rama.iterdir() if p.is_dir()):
            ruta = carpeta / "tema.yaml"
            if not ruta.is_file():
                if (carpeta / "tema.yml").is_file():
                    errores.agregar(carpeta, "encontré tema.yml: renombralo a tema.yaml")
                else:
                    errores.agregar(carpeta, "cada tema necesita un tema.yaml")
                continue
            datos = leer_yaml(ruta, errores)
            validar_teoria(carpeta, errores)
            cantidad_ejercicios += validar_ejercicios(carpeta, errores, ids_ejercicios)
            if datos is None:
                continue
            tema = validar_tema(carpeta, datos, ruta, errores, carpeta_componentes)
            lenguajes = datos.get("lenguajes", [])
            lenguajes_validos = isinstance(lenguajes, list) and all(es_uno_de(l, LENGUAJES) for l in lenguajes)
            validar_comparacion(carpeta, lenguajes if lenguajes_validos else None, errores)
            tema_id = datos.get("id")
            if not isinstance(tema_id, str):
                continue
            if tema_id in temas:
                otra = errores.relativa(temas[tema_id]["ruta"])
                errores.agregar(ruta, f"el id '{tema_id}' ya lo usa {otra}")
                continue
            temas[tema_id] = tema

    validar_mapa(temas, errores)
    return errores.lista, len(temas), cantidad_ejercicios


def main(argumentos):
    # La consola de Windows usa cp1252 y no puede mostrar caracteres como "₂".
    # Si la salida está redirigida (por ejemplo, en los tests) no hay reconfigure.
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    raiz = Path(argumentos[0]) if argumentos else RAIZ_PROYECTO / "content"
    if not raiz.is_dir():
        print(f"✗ No existe la carpeta de contenido: {raiz}")
        return 1

    errores, cantidad_temas, cantidad_ejercicios = validar(raiz.resolve())
    resumen = f"{cantidad_temas} tema(s), {cantidad_ejercicios} ejercicio(s)"
    if errores:
        print(f"✗ {len(errores)} error(es) en el contenido ({resumen}):")
        for error in errores:
            print(f"  - {error}")
        return 1
    print(f"✓ Contenido válido: {resumen}.")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
