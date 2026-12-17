# Arquitectura

Estado: H4 terminado (páginas de tema, comparador y ejercicios). En curso: H5 (progreso y repaso).
Se actualiza al cerrar cada hito.

## Carpetas
```text
lcvtacode/
  CLAUDE.md, AGENTS.md     # contexto para agentes de IA
  docs/ia/                 # memoria, errores, plan, decisiones, etc.
  .claude/skills/          # skills del proyecto: inicio-sesion, cierre-sesion,
                           # validar-contenido y nuevo-tema (H2), nuevo-ejercicio (H4)
  content/                 # (H2) temas en Markdown + YAML, una carpeta por tema
    <rama>/<tema>/tema.yaml, teoria.md, ejercicios/*.yaml   # ver "Formato del contenido"
  scripts/                 # (H2) Python: validar contenido, generar JSON del mapa
    copiar-pyodide.mjs     # (H1) copia Pyodide a public/pyodide/ antes de dev/build
    generar-mapa.mjs       # (H3) busca Python y corre generar_mapa.py antes de dev/build (D-016)
    validar_contenido.py   # (H2) revisa content/ contra el esquema (D-011, D-012)
    generar_mapa.py        # (H2) valida y escribe src/generated/mapa.json (D-013)
    verificar_ejercicios.py # (H2) ejecuta el código del contenido: ¿da bien?
  tests/                   # (H2) tests de los scripts de Python (unittest)
                           # (H3) *.test.mjs: tests de src/lib/ con node:test (`npm test`)
  requirements.txt         # (H2) dependencias de Python: PyYAML
  src/                     # (H1) sitio Astro + Starlight
    content/docs/          # páginas de Starlight: inicio, mapa.mdx (/mapa/, H3) y
                           # progreso.mdx (/progreso/, exportar e importar, H5, D-025)
    content.config.ts      # colecciones: docs (Starlight) y temas, teorias, comparaciones y ejercicios,
                           # leídas de content/ con glob() (H4, D-020)
    pages/temas/[id].astro # (H4) página de cada tema en /temas/<id>/ con pestañas
                           # Teoría, Visualizador y Práctica (StarlightPage + Tabs)
    pages/temas/[id]/ayuda.json.ts # (H4) pistas y solución de los ejercicios del tema (D-023)
    generated/             # (H2) mapa.json generado por scripts/; no se sube
    components/            # componentes Svelte (EditorPython, AnimacionBusquedaBinaria, MapaEstudio)
                           # y Comparador.astro (comparador de lenguajes, H4, D-021);
                           # Ejercicio.svelte (resolver y corregir un ejercicio, H4, D-022;
                           # guarda cada intento, H5, D-024); ResumenPractica.svelte
                           # ("N de M resueltos" y marcar el tema como dominado, D-024);
                           # ArchivoProgreso.svelte (descargar y cargar el progreso, D-025)
    lib/                   # JS sin interfaz: python-worker.js, lógica de cada animación,
                           # mapa.js (niveles, posiciones, filtros, requisitos y puentes, H3),
                           # progreso.js (estado de cada tema y de cada ejercicio en
                           # IndexedDB, D-018, D-024; archivo de progreso, D-025),
                           # ruta.js (ruta personalizada, guardada en ?ruta= de la dirección),
                           # temas.js (id por carpeta, primer bloque de código y menú lateral, H4),
                           # ejecutar-codigo.js, js-worker.js y js-formato.js (ejecutar Python
                           # y JavaScript del comparador en Web Workers, D-021), editor.js
                           # (CodeMirror compartido), correccion.js (mensajes de la corrección, D-022)
                           # y ayuda.js (pide ayuda.json una vez por tema, D-023)
    styles/editor.css      # (H4) colores del resaltado de los editores, modo claro y oscuro
  public/                  # favicon.svg, robots.txt; pyodide/ se genera y no se sube
  .github/workflows/       # deploy.yml: build y publicación en GitHub Pages
                           # contenido.yml: tests, validador y verificador (H2)
```

## Flujo de datos (previsto)
1. El contenido se escribe en `content/` (YAML + Markdown).
2. `scripts/` lo valida y genera el JSON del mapa.
3. Astro construye páginas estáticas; los componentes Svelte se hidratan
   en el navegador.
4. El progreso del usuario vive en IndexedDB (sin servidor): base `lcvtacode`,
   versión 2. Almacén `temas` con `{id, estado, actualizado}` (D-018, desde H3)
   y almacén `ejercicios` (índice `tema`) con `{id, tema, resuelto, intentos,
   fallos, ultimoFallo, respuesta, actualizado}` (D-024, desde H5).

El validador de Python es la única fuente de verdad del esquema: Astro no
lo repite, consume el JSON que generan los scripts (D-011).

## Formato del contenido (H2, D-011)

```text
content/<rama>/<tema>/
  tema.yaml          # metadatos del tema (único lugar donde viven)
  teoria.md          # Markdown puro: sin frontmatter ni imports
  comparacion.yaml   # (H4, opcional) el mismo programa en cada lenguaje (D-021)
  ejercicios/        # un archivo por ejercicio, ordenados por el número
    01-predecir.yaml
    02-implementar.yaml
```

### `tema.yaml`

| Campo | Obligatorio | Valor |
|---|---|---|
| `id` | sí | kebab-case, igual al nombre de la carpeta, único en todo el sitio |
| `titulo` | sí | texto |
| `descripcion` | sí | una oración (tooltip del mapa y descripción de la página) |
| `rama` | sí | `lenguajes`, `algoritmos`, `matematica` o `ia`; igual a la carpeta padre |
| `nivel` | sí | `principiante`, `intermedio` o `avanzado` |
| `duracion_min` | sí | entero positivo |
| `depende_de` | no | lista de ids de cualquier rama; definen el orden; sin ciclos |
| `puentes` | no | lista de `{tema, motivo}`; `tema` es de **otra** rama |
| `lenguajes` | no | subconjunto de `python`, `javascript`, `c` |
| `visualizador` | no | nombre de un componente de `src/components/` |

Puentes: se declaran en uno solo de los dos temas (cualquiera) y el mapa los
dibuja sin flecha. Declarar el mismo puente en los dos lados es un error.

```yaml
id: busqueda-binaria
titulo: Búsqueda binaria
descripcion: Encontrar un valor en una lista ordenada descartando la mitad en cada paso.
rama: algoritmos
nivel: principiante
duracion_min: 30
depende_de: [bucles, listas]
puentes:
  - tema: logaritmos
    motivo: La cantidad de pasos crece como log₂(n).
lenguajes: [python, javascript, c]
visualizador: AnimacionBusquedaBinaria
```

### Ejercicios (`ejercicios/NN-*.yaml`)

| Campo | Obligatorio | Valor |
|---|---|---|
| `id` | sí | único en todo el sitio; conviene empezarlo con el id del tema |
| `tipo` | sí | `predecir`, `completar`, `bug`, `traducir` o `implementar` |
| `lenguaje` | sí | `python`, `javascript` o `c` |
| `enunciado` | sí | texto (Markdown) |
| `codigo_inicial` | en los demás | código que ve el usuario: en `completar` marca los huecos con `___`; en `bug` trae el error; en `traducir` es el código de partida, en `lenguaje_origen` |
| `codigo` | en `predecir` | programa cuya salida hay que adivinar |
| `salida_esperada` | en `predecir` | texto exacto que imprime `codigo` |
| `funcion` | en los demás | nombre de la función que llaman las pruebas |
| `pruebas` | en los demás | lista de `{entrada, salida}`; `entrada` es la lista de argumentos |
| `lenguaje_origen` | en `traducir` | lenguaje del código de partida |
| `pistas` | no | lista de textos, de la más suave a la más directa |
| `solucion` | sí | código o explicación que se muestra al final |

El número del nombre del archivo da el orden. H4 puede sumar campos al
hacer el corrector; quitar o renombrar campos requiere una decisión nueva.

### Comparación (`comparacion.yaml`, H4, D-021)

Opcional. Solo en temas con dos lenguajes o más en `lenguajes`. Tiene un
único campo, `ejemplos`: una lista donde cada ejemplo lleva

| Campo | Obligatorio | Valor |
|---|---|---|
| `titulo` | sí | texto corto |
| `explicacion` | no | texto (qué cambia entre lenguajes) |
| `salida` | sí | texto exacto que imprime el programa en todos los lenguajes |
| `python`, `javascript`, `c` | uno por cada lenguaje del tema | programa completo; en C, con `#include` y `main` |

No se aceptan lenguajes que no estén en `lenguajes` del tema. El
verificador ejecuta cada programa y compara con `salida` (JavaScript con
`node`, C con `gcc`; si no están instalados, se saltean con aviso).

```yaml
ejemplos:
  - titulo: Contar del 1 al 3
    salida: |
      1
      2
      3
    python: |
      for i in range(1, 4):
          print(i)
    javascript: |
      for (let i = 1; i <= 3; i++) {
        console.log(i);
      }
    c: |
      #include <stdio.h>

      int main(void) {
          for (int i = 1; i <= 3; i++) {
              printf("%d\n", i);
          }
          return 0;
      }
```

### JSON del mapa (`src/generated/mapa.json`, D-013)

```json
{
  "version": 1,
  "ramas": [{ "id": "lenguajes", "nombre": "Lenguajes" }],
  "temas": [{
    "id": "busqueda-binaria", "titulo": "…", "descripcion": "…",
    "rama": "algoritmos", "nivel": "principiante", "duracion_min": 30,
    "depende_de": ["bucles", "listas"], "lenguajes": ["c", "javascript", "python"],
    "visualizador": "AnimacionBusquedaBinaria", "ejercicios": 2
  }],
  "puentes": [{ "a": "busqueda-binaria", "b": "logaritmos", "motivo": "…" }]
}
```

Todo va ordenado; `visualizador` es `null` si el tema no tiene; en cada
puente, `a` es el id que va primero alfabéticamente.
