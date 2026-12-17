# Cómo contribuir a LcvtaCode

¡Gracias por querer sumar! La forma más útil de ayudar es **escribir un
tema**: su teoría y sus ejercicios. No hace falta tocar código: un tema es
una carpeta con archivos de texto.

Al abrir un pull request aceptás que tu aporte se publique con las
licencias del proyecto: [CC BY-SA 4.0](content/LICENSE.md) para el contenido
y [MIT](LICENSE) para el código. Si copiás material de otro lado, tiene que
ser compatible con esa licencia y tenés que citarlo.

## Antes de empezar

Necesitás:

- [Git](https://git-scm.com/) y una cuenta de GitHub.
- [Python](https://www.python.org/) 3.10 o más nuevo, para validar el
  contenido.
- Opcional: [Node.js](https://nodejs.org/) 24, si querés ver el sitio en tu
  compu (`npm install` y después `npm run dev`). El mapa se genera con los
  scripts de Python, así que también necesitás PyYAML instalado (abajo).

Una sola vez, instalá la dependencia de los scripts de Python:

```bash
python -m pip install -r requirements.txt
```

En Windows, si `python` no funciona, probá con `py`.

## Flujo de trabajo

1. Hacé un fork del repositorio y cloná tu copia.
2. Creá una rama para tu tema: `git switch -c tema-recursion`.
3. Escribí el tema (ver abajo).
4. Validá: `python scripts/validar_contenido.py`.
5. Hacé commit con el tipo `contenido`:
   `git commit -m "contenido: agrega tema recursión"`.
6. Subí la rama y abrí un pull request contando qué tema agregaste.

## Crear un tema paso a paso

### 1. La carpeta

Cada tema vive en `content/<rama>/<id-del-tema>/`. Las ramas son
`lenguajes`, `algoritmos`, `matematica` e `ia`. El id va en minúsculas,
sin tildes y con guiones (`busqueda-binaria`, no `Búsqueda_Binaria`), y no
puede repetirse en todo el sitio.

```text
content/algoritmos/recursion/
  tema.yaml          # datos del tema
  teoria.md          # la explicación
  comparacion.yaml   # opcional: el mismo programa en cada lenguaje
  ejercicios/        # un archivo por ejercicio
    01-predecir.yaml
    02-implementar.yaml
```

Mirá los temas que ya existen como modelo; el más completo es
[`content/lenguajes/bucles/`](content/lenguajes/bucles/).

### 2. `tema.yaml`

```yaml
id: recursion                 # igual al nombre de la carpeta
titulo: Recursión
descripcion: Funciones que se llaman a sí mismas para resolver un problema más chico.
rama: algoritmos              # igual a la carpeta de arriba
nivel: intermedio             # principiante | intermedio | avanzado
duracion_min: 40              # minutos aproximados para estudiarlo
depende_de:                   # temas que conviene saber antes (opcional)
  - funciones
puentes:                      # vínculos con temas de OTRA rama (opcional)
  - tema: induccion
    motivo: Una función recursiva correcta se demuestra por inducción.
lenguajes: [python, javascript, c]   # opcional
```

- **`depende_de`** ordena el mapa: un tema aparece después de sus
  dependencias. Puede apuntar a cualquier rama, pero no puede formar ciclos
  (A depende de B y B de A).
- **`puentes`** muestran dónde se aplica algo en otra rama, sin obligar un
  orden. Declaralo en **uno solo** de los dos temas: el mapa lo dibuja para
  los dos.
- Si dependés de un tema que todavía no existe, el validador te avisa.
  Podés escribirlo vos también, o elegir dependencias que ya estén.

La lista completa de campos está en
[docs/ia/ARQUITECTURA.md](docs/ia/ARQUITECTURA.md#formato-del-contenido-h2-d-011), sección
"Formato del contenido".

### 3. `teoria.md`

Markdown común y corriente, **sin frontmatter** (nada de `---` al
principio): el título y la descripción ya están en `tema.yaml`. Empezá
directamente con secciones `##`.

Algunas pautas:

- Escribí en español y de vos, con oraciones cortas (mirá cómo están
  escritos los temas existentes).
- Arrancá con "La idea": qué problema resuelve el tema, antes de los
  detalles.
- Usá ejemplos de código chicos que se puedan copiar y correr. Si un
  comentario dice lo que imprime una línea, verificá que sea cierto.
- Los bloques ```python se ejecutan al verificar. Si querés mostrar un
  error a propósito (por ejemplo, un `IndexError`), ponelo en un bloque
  ```pycon (como en la consola, con `>>>`) o ```text, que no se ejecutan.
- Si el tema existe en varios lenguajes, sumá un `comparacion.yaml`: el
  mismo programa en cada lenguaje de `lenguajes`, con la salida que imprime.
  La página lo muestra en dos columnas, una al lado de la otra. El formato
  está en [`docs/ia/ARQUITECTURA.md`](docs/ia/ARQUITECTURA.md) y el modelo
  es [`content/lenguajes/bucles/comparacion.yaml`](content/lenguajes/bucles/comparacion.yaml).
  En C, cada programa va completo (`#include` y `main`).
- El verificador corre cada programa de la comparación y compara su salida:
  JavaScript con `node` y C con `gcc`. Si no tenés alguno instalado, ese
  lenguaje se saltea con un aviso y lo comprueba el CI en tu pull request.

### 4. Ejercicios

Cada ejercicio es un archivo `NN-nombre.yaml` dentro de `ejercicios/`. El
número da el orden (`01`, `02`…) y no se puede repetir. El `id` del
ejercicio tiene que ser único en todo el sitio: conviene empezarlo con el
id del tema (`recursion-predecir`).

Hay cinco tipos:

| Tipo | Qué hace quien estudia | Campos propios |
|---|---|---|
| `predecir` | adivina qué imprime un programa | `codigo`, `salida_esperada` |
| `completar` | llena los huecos marcados con `___` | `codigo_inicial`, `funcion`, `pruebas` |
| `bug` | encuentra y corrige un error | `codigo_inicial`, `funcion`, `pruebas` |
| `implementar` | escribe una función desde cero | `codigo_inicial`, `funcion`, `pruebas` |
| `traducir` | pasa código de un lenguaje a otro | los de `implementar` + `lenguaje_origen` |

Todos llevan además `id`, `tipo`, `lenguaje`, `enunciado` y `solucion`, y
opcionalmente `pistas` (de la más suave a la más directa).

Un ejercicio de `predecir`:

```yaml
id: recursion-predecir
tipo: predecir
lenguaje: python
enunciado: ¿Qué imprime este programa?
codigo: |
  def cuenta(n):
      if n == 0:
          return
      print(n)
      cuenta(n - 1)

  cuenta(3)
salida_esperada: |
  3
  2
  1
pistas:
  - La función se llama a sí misma con un número menos.
solucion: >
  Imprime 3, se llama con 2, imprime 2, se llama con 1, imprime 1 y al
  llegar a 0 termina.
```

Uno con pruebas (`implementar`, `completar`, `bug` o `traducir`):

```yaml
id: recursion-implementar
tipo: implementar
lenguaje: python
enunciado: Escribí factorial(n) de forma recursiva.
codigo_inicial: |
  def factorial(n):
      pass
funcion: factorial            # la función que llaman las pruebas
pruebas:
  - entrada: [0]              # lista de argumentos: factorial(0)
    salida: 1
  - entrada: [5]
    salida: 120
solucion: |
  def factorial(n):
      if n == 0:
          return 1
      return n * factorial(n - 1)
```

Cuidados:

- `entrada` es **siempre una lista** con los argumentos, aunque sea uno
  solo: `[5]` es `factorial(5)` y `[[1, 2, 3]]` es `f([1, 2, 3])`.
- Usá `|` para textos de varias líneas que tienen que quedar tal cual
  (código, salida esperada) y `>` para párrafos.
- La solución tiene que pasar todas las pruebas, y el programa de
  `predecir` tiene que imprimir exactamente `salida_esperada`.
- En `bug`, `completar` e `implementar`, el código inicial **no** tiene que
  pasar todas las pruebas: si no, no hay nada que resolver.

Las dos cosas las comprueba `scripts/verificar_ejercicios.py` (paso 5).
- Incluí casos borde en las pruebas (lista vacía, cero, negativos).
- No uses `input()`: el editor del sitio todavía no lo soporta. Los datos
  van en el código o como argumentos de la función.
- Si un texto tiene ": " (por ejemplo, una pista), ponelo entre comillas.
- En el sitio, las pistas se muestran de a una y la solución recién después
  de verlas todas (o del primer intento, si no hay pistas). Escribí las
  pistas para que cada una ayude un poco más que la anterior.
- Para sumar un ejercicio a un tema existente con una IA, usá la skill
  `/nuevo-ejercicio`.

### 5. Validar y verificar

Son dos comprobaciones. El **validador** revisa la forma (campos, ids,
dependencias, ciclos):

```bash
python scripts/validar_contenido.py
```

Si todo está bien, ves algo como:

```text
✓ Contenido válido: 6 tema(s), 14 ejercicio(s).
```

Si no, el validador lista todos los errores juntos, cada uno con su
archivo:

```text
✗ 2 error(es) en el contenido (6 tema(s), 14 ejercicio(s)):
  - content/algoritmos/recursion/tema.yaml: depende de 'funciones', que no existe
  - content/algoritmos/recursion/tema.yaml: tiene un puente a 'induccion', que no existe
```

(Es lo que pasaría con el ejemplo de esta guía, porque `funciones` e
`induccion` todavía no existen.)

El **verificador** ejecuta el código en Python de tu tema: los programas de
`predecir`, cada solución contra sus pruebas, el código inicial y los
bloques de Python de la teoría.

```bash
python scripts/verificar_ejercicios.py recursion
```

Para ver cómo queda tu tema en los datos del mapa, podés correr
`python scripts/generar_mapa.py`, que escribe `src/generated/mapa.json`
(ese archivo no se sube).

## Checklist del pull request

- [ ] `python scripts/validar_contenido.py` pasa sin errores.
- [ ] `python scripts/verificar_ejercicios.py <id-del-tema>` da todo bien.
- [ ] Los comentarios de la teoría ("# imprime 55") dicen lo que el código
      realmente imprime.
- [ ] El commit usa el tipo `contenido`.
- [ ] El pull request dice qué tema agrega y de qué temas depende.

## Si querés tocar código

Bienvenido también. Antes, leé [docs/ia/ARQUITECTURA.md](docs/ia/ARQUITECTURA.md),
[docs/ia/CONVENCIONES.md](docs/ia/CONVENCIONES.md) y
[docs/ia/DECISIONES.md](docs/ia/DECISIONES.md): ahí están la estructura del
proyecto, el estilo de código y las decisiones ya tomadas. Una regla clave:
costo cero, todo corre en el navegador, sin servidores ni servicios con
cupos. Si cambiás los scripts de Python, corré los tests:

```bash
python -m unittest discover tests
```

## Si usás una IA para programar

Indicale que lea `AGENTS.md` antes de empezar: ahí están las reglas del
proyecto (Claude Code lo carga solo a través de `CLAUDE.md`). En tu rama,
la IA no tiene que reescribir `docs/ia/MEMORY.md`: tu avance va en la
descripción del pull request.

Con Claude Code, el repo trae tres skills: `/nuevo-tema` arma un tema
completo (te propone un plan antes de escribir), `/nuevo-ejercicio` suma un
ejercicio a un tema existente y `/validar-contenido` corre las dos
comprobaciones y explica cada error.
