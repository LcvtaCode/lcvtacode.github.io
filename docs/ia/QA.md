# QA · Pruebas y defectos

Documento vivo de calidad. Lo mantiene el agente en el rol de **QA senior**
y se actualiza al cerrar cada hito o cuando cambia algo visible.

## El rol: QA senior

Cuando un agente trabaja en este archivo actúa como analista QA senior:

- **Prueba como usuario y como atacante:** el camino feliz primero; después
  casos borde, entradas inválidas, uso rápido o repetido, pantallas chicas,
  teclado solo, modo claro y oscuro.
- **No arregla mientras prueba:** registra el defecto con pasos exactos y
  propone la solución. El arreglo se hace aparte, con aprobación del autor.
- **Evidencia, no opinión:** cada resultado dice cómo se probó (comando,
  URL, script o captura). Lo que no se pudo probar se declara.
- **Prueba en producción** (https://lcvtacode.github.io) además de local.
- **Cierra el ciclo:** cuando un defecto se arregla, se vuelve a probar y se
  marca como verificado con la fecha.

### Severidades

| Severidad | Criterio |
|---|---|
| Crítica | El sitio no carga, se pierde trabajo o hay un riesgo de seguridad. |
| Alta | Una función principal falla o la página se congela en un uso razonable. |
| Media | Funciona, pero confunde, incumple accesibilidad (WCAG AA) o buenas prácticas del dominio. |
| Baja | Detalle visual, de texto o de pulido. |

### Criterio para aprobar un hito
- 0 defectos Críticos o Altos abiertos.
- Los Medios tienen decisión: se arreglan ya o se agendan en PLAN.md.
- La lista de regresión (al final) pasa completa.

### Formato de un defecto
```
### BUG-NNN · Severidad · Título corto
- Dónde:
- Pasos:
- Esperado:
- Obtenido:
- Causa probable:
- Propuesta:
- Estado: abierto | arreglado (commit) | verificado (fecha)
```

---

## Ronda 1 · 2026-12-17 · H1 completo

**Versión probada:** commit `bd91d43`, desplegado en https://lcvtacode.github.io.
**Entorno:** Windows 11, Node 24.18, npm 11.16, navegador Chromium (panel
de Claude) en escritorio, 375 px y 320 px, modo oscuro y claro.
**No cubierto:** Firefox, Safari / iOS, un teléfono real, lector de
pantalla real (solo se revisaron atributos ARIA), Lighthouse.

### Resumen

| Área | Casos | ✅ | ❌ | ⚠️ |
|---|---|---|---|---|
| Instalación, build y deploy | 6 | 4 | 0 | 2 |
| Navegación y contenido | 9 | 6 | 3 | 0 |
| Editor de Python | 18 | 11 | 7 | 0 |
| Animación | 12 | 10 | 2 | 0 |
| Responsive, accesibilidad y rendimiento | 9 | 7 | 1 | 1 |
| **Total** | **54** | **38** | **13** | **3** |

✅ pasa · ❌ falla (con defecto) · ⚠️ observación, no bloquea.

**Defectos:** 0 críticos · 2 altos · 4 medios · 7 bajos.
**Veredicto:** H1 cumple su objetivo (validar el stack), pero **no pasa el
criterio de aprobación** por BUG-001 y BUG-002. Recomiendo arreglarlos
antes de empezar H2.

### Matriz de pruebas

#### Instalación, build y deploy
| ID | Caso | Resultado |
|---|---|---|
| B-01 | `npm ci` desde cero | ✅ (con el servidor de dev apagado; ver E-002) |
| B-02 | `npm run build` sin warnings, copia Pyodide | ✅ 3 páginas, 15 MB |
| B-03 | `npm audit` | ⚠️ 7 moderadas en dependencias de build (svgo/css-what); sin altas ni críticas |
| B-04 | Workflow de GitHub Actions | ✅ build 27 s + deploy 12 s |
| B-05 | HTTPS forzado en producción | ✅ |
| B-06 | Chequeo de tipos (`astro check`) | ⚠️ no configurado: requiere `@astrojs/check` + `typescript` |

#### Navegación y contenido
| ID | Caso | Resultado |
|---|---|---|
| N-01 | Portada responde 200, `lang="es"`, descripción meta | ✅ |
| N-02 | Enlaces internos (portada ↔ teoría) | ✅ todos 200 |
| N-03 | Página inexistente devuelve 404 con página propia | ✅ |
| N-04 | Sitemap (`/sitemap-index.xml`) | ✅ |
| N-05 | Búsqueda (Ctrl+K, "medio") encuentra la página | ✅ |
| N-06 | Resultados de búsqueda sin ruido | ❌ BUG-011 |
| N-07 | Favicon | ❌ BUG-009 |
| N-08 | Título de la portada | ❌ BUG-010 |
| N-09 | Canonical correcto | ✅ `https://lcvtacode.github.io/` |

#### Editor de Python
| ID | Caso | Resultado |
|---|---|---|
| E-01 | Pyodide no se descarga hasta tocar Ejecutar | ✅ |
| E-02 | Primera ejecución (con caché) | ✅ 2,3 s |
| E-03 | Ejecuciones siguientes | ✅ ~0,2 s |
| E-04 | Unicode y emojis en la salida | ✅ |
| E-05 | Biblioteca estándar (`math`, `json`, `random`) | ✅ |
| E-06 | Variables no persisten entre ejecuciones | ✅ |
| E-07 | `SyntaxError` y `RecursionError` legibles | ✅ |
| E-08 | `sys.stderr` se muestra en rojo | ✅ |
| E-09 | Doble clic en Ejecutar corre una sola vez | ✅ |
| E-10 | Bucle infinito + Detener + volver a ejecutar | ✅ (recarga en ~1,3 s) |
| E-11 | Detener durante la carga de Pyodide | ✅ |
| E-12 | Salida masiva (20 000 líneas) | ❌ BUG-001 |
| E-13 | `print(..., end="")` sin salto final | ❌ BUG-002 |
| E-14 | Indentación automática | ❌ BUG-003 |
| E-15 | Tecla Tab | ❌ BUG-004 |
| E-16 | Módulo no incluido (`import numpy`) | ❌ BUG-006 |
| E-17 | `input()` | ❌ BUG-007 (el aviso funciona; el traceback no) |
| E-18 | Estado "Cargando…" tras Detener | ❌ BUG-012 |

#### Animación de búsqueda binaria
| ID | Caso | Resultado |
|---|---|---|
| A-01 | Buscar 23: encuentra en posición 5, 3 comparaciones | ✅ |
| A-02 | Extremos: buscar 2 (pos. 0) y 72 (pos. 9) | ✅ |
| A-03 | No está, menor que todos (1): termina con der = -1 | ✅ |
| A-04 | No está, mayor que todos (99): termina con izq = 10 | ✅ |
| A-05 | No está, en el medio (30): 10 pasos correctos | ✅ |
| A-06 | Reproducir avanza solo y frena al final ("Otra vez") | ✅ |
| A-07 | ◀ durante la reproducción pausa | ✅ |
| A-08 | Lista nueva durante la reproducción: pausa y reinicia | ✅ |
| A-09 | Lista nueva: ordenada y sin repetidos | ✅ |
| A-10 | Respeta `prefers-reduced-motion` | ✅ (regla CSS presente) |
| A-11 | Campo vacío, texto, decimales o fuera de 1–99 | ❌ BUG-008 |
| A-12 | Foco de teclado al deshabilitarse ◀ / ↺ | ❌ BUG-013 |

#### Responsive, accesibilidad y rendimiento
| ID | Caso | Resultado |
|---|---|---|
| R-01 | 320 px: sin scroll horizontal de página, 10 casilleros entran | ✅ (casilleros de 20 px: justo) |
| R-02 | 375 px y escritorio, modo claro y oscuro | ✅ |
| R-03 | Todos los botones tienen nombre accesible | ✅ |
| R-04 | Foco visible con teclado | ✅ (contorno del navegador) |
| R-05 | Mensaje de cada paso con `aria-live` | ✅ |
| R-06 | Contraste de textos secundarios (contador, punteros) | ✅ 8,5:1 a 12,5:1 |
| R-07 | Contraste de botones principales | ❌ BUG-005 |
| R-08 | Carga inicial | ✅ HTML 9 KB, DOMContentLoaded 125 ms, CLS 0 |
| R-09 | Peso de JS al hidratar los dos componentes | ⚠️ ~609 KB sin comprimir (CodeMirror es lo grueso); aceptable por ahora |

### Defectos

### BUG-001 · Alta · La salida masiva congela la página
- Dónde: `EditorPython.svelte` + `python-worker.js`.
- Pasos: ejecutar `for i in range(20000): print(i)`.
- Esperado: la salida aparece y la página sigue respondiendo; Detener funciona.
- Obtenido: con 1 000 líneas tarda 0,2 s; con 5 000, 5,7 s; con 20 000 la
  pestaña quedó sin responder más de 2 minutos y hubo que recargarla.
  Detener no se puede tocar.
- Causa probable: un `postMessage` por línea y un `<span>` reactivo por
  línea; el costo crece más rápido que la cantidad de líneas.
- Propuesta: juntar la salida en el worker y mandarla en lotes (cada ~50 ms);
  en la página guardar un solo texto y recortarlo a un máximo (por ejemplo,
  las últimas 2 000 líneas) con el aviso "salida recortada".
- Estado: arreglado en `f69a3b2` y verificado (2026-12-17, local y producción).

### BUG-002 · Alta · Se pierde la salida sin salto de línea final
- Dónde: `python-worker.js` (`setStdout` en modo `batched`).
- Pasos: ejecutar `print("a", end="")` y después cualquier otro programa.
- Esperado: se ve `a` en la primera ejecución.
- Obtenido: la primera ejecución no muestra nada y la `a` aparece al
  principio de la salida del programa siguiente.
- Causa probable: el modo `batched` guarda el texto hasta que llega un `\n`.
- Propuesta: usar el modo `write` de Pyodide (recibe los bytes tal cual) o
  vaciar el búfer (`sys.stdout.flush()`) al terminar cada ejecución.
- Estado: arreglado en `f69a3b2` y verificado (2026-12-17, local y producción).

### BUG-003 · Media · La indentación automática usa 2 espacios
- Dónde: `EditorPython.svelte` (configuración de CodeMirror).
- Pasos: escribir `if True:` y apretar Enter.
- Esperado: 4 espacios, como pide PEP 8 y como está escrito el ejemplo.
- Obtenido: 2 espacios.
- Propuesta: agregar `indentUnit.of('    ')`.
- Estado: arreglado en `f69a3b2` y verificado (2026-12-17, local y producción).

### BUG-004 · Media · Tab no indenta, saca el foco del editor
- Pasos: con el cursor en el editor, apretar Tab.
- Esperado (para quien aprende Python): que indente.
- Obtenido: el foco pasa al botón Ejecutar.
- Propuesta: `keymap.of([indentWithTab])` y un texto de ayuda: "Esc y
  después Tab para salir del editor" (así no queda una trampa de teclado).
- Estado: arreglado en `f69a3b2` y verificado (2026-12-17, local y producción).

### BUG-005 · Media · Contraste insuficiente en los botones principales
- Dónde: botones Ejecutar y Reproducir (modo oscuro).
- Obtenido: 3,89:1. WCAG AA pide 4,5:1 para texto de 14 px.
- Propuesta: texto blanco sobre un acento más oscuro, o agrandar y engrosar
  el texto.
- Estado: arreglado en `f69a3b2` y verificado (2026-12-17, local y producción).

### BUG-006 · Media · Mensaje técnico en inglés al importar un módulo no incluido
- Pasos: `import numpy`.
- Obtenido: `ModuleNotFoundError` con instrucciones de Pyodide en inglés
  (`micropip`, `loadPackage`) que además no funcionarían, porque esos
  paquetes no se copian al sitio.
- Propuesta: interceptar ese error y mostrar: "Este módulo todavía no está
  disponible en el editor. Por ahora podés usar la biblioteca estándar".
- Estado: arreglado en `f69a3b2` y verificado (2026-12-17, local y producción).

### BUG-007 · Baja · El error de `input()` muestra una línea interna
- Obtenido: el traceback incluye `File "<exec>", line 4, in _input_no_disponible`.
- Propuesta: mostrar solo el aviso, sin traceback.
- Estado: arreglado en `f69a3b2` y verificado (2026-12-17, local y producción).

### BUG-008 · Baja · El campo "Buscar el" acepta entradas inválidas y se desincroniza
- Pasos: borrar el campo o escribir `abc`.
- Obtenido: el campo queda vacío, pero la animación sigue con el valor
  anterior. Además acepta -5, 0 o 1000 aunque el rango es 1–99, y 2,7 se
  convierte en 2 sin aviso.
- Propuesta: si el valor no es válido, volver a mostrar el anterior (o
  marcar el campo en rojo) y limitar al rango.
- Estado: arreglado en `f69a3b2` y verificado (2026-12-17, local y producción).

### BUG-009 · Baja · Falta el favicon
- Obtenido: `/favicon.svg` da 404 en todas las páginas.
- Propuesta: agregar `public/favicon.svg`.
- Estado: arreglado en `f69a3b2` y verificado (2026-12-17, local y producción).

### BUG-010 · Baja · Título duplicado en la portada
- Obtenido: la pestaña dice "LcvtaCode | LcvtaCode".
- Propuesta: cambiar el `title` de `index.mdx` (por ejemplo, "Inicio").
- Estado: arreglado en `f69a3b2` y verificado (2026-12-17, local y producción).

### BUG-011 · Baja · La búsqueda indexa los textos de los controles
- Obtenido: al buscar "medio" aparece "🎲 Lista nueva. medio ▼ 2 0 5 1.".
- Propuesta: `data-pagefind-ignore` en el contenedor de cada componente.
- Estado: arreglado en `f69a3b2` y verificado (2026-12-17, local y producción).

### BUG-012 · Baja · "Cargando Python (solo la primera vez)" después de Detener
- Obtenido: tras Detener, la siguiente ejecución vuelve a mostrar el mensaje
  "solo la primera vez", lo que no es cierto.
- Propuesta: "Preparando Python…".
- Estado: arreglado en `f69a3b2` y verificado (2026-12-17, local y producción).

### BUG-013 · Baja · Se pierde el foco al deshabilitarse ◀ o ↺
- Pasos: con teclado, apretar ↺ (o ◀ hasta el paso 1).
- Obtenido: el botón se deshabilita y el foco vuelve al inicio de la página.
- Propuesta: mover el foco a Reproducir cuando el botón activo se deshabilita.
- Estado: arreglado en `f69a3b2` y verificado (2026-12-17, local y producción).

### Observaciones (no son defectos)
- ~~No hay `robots.txt`~~ (agregado en la ronda 2). Falta imagen para redes (`og:image`).
- No hay tests automáticos ni chequeo de tipos. Sugerencia para H2: tests
  de `calcularPasos` y del validador de contenido, y `astro check` en el
  workflow antes del deploy.
- GitHub Pages guarda en caché 10 minutos: Pyodide se revalida, no se
  vuelve a descargar entero.
- ~~Programa vacío: no muestra nada~~ (resuelto en la ronda 2).

## Ronda 2 · 2026-12-17 · Verificación de arreglos

**Versión probada:** commit `f69a3b2`, primero con `npm run preview` y
después en https://lcvtacode.github.io (deploy en verde). En producción se
repitieron todos los casos salvo BUG-003 y BUG-004 (teclado dentro del
editor), que se probaron solo en local con el mismo build.

| Defecto | Prueba repetida | Resultado |
|---|---|---|
| BUG-001 | 20 000 líneas: 0,28 s (antes, más de 2 min congelado). 200 000 líneas: 1 s, se muestran las últimas con el aviso "salida muy larga". Bucle infinito con `print`: la página responde (retraso máximo de 27 ms) y Detener corta. | ✅ |
| BUG-002 | `print("a", end=""); print("b", end="")` muestra `ab`; la ejecución siguiente sale limpia. `print("empiezo")` antes de un bucle infinito se ve antes de Detener. | ✅ |
| BUG-003 | `if True:` + Enter indenta 4 espacios. | ✅ |
| BUG-004 | Tab indenta; Esc y después Tab sale al botón Ejecutar. Nota: si está abierto el autocompletado, el primer Esc lo cierra y hace falta un segundo Esc. | ✅ |
| BUG-005 | Contraste: Ejecutar/Reproducir 8,78:1 (oscuro) y 13,52:1 (claro); Detener 9,68:1 y 9,5:1. | ✅ |
| BUG-006 | `import numpy`: mensaje en español, sin instrucciones de Pyodide. | ✅ |
| BUG-007 | `input()`: el traceback muestra solo la línea del usuario. | ✅ |
| BUG-008 | Vacío, `abc`, `2.7`, `-5`, `0`, `100` y `1000`: aviso "Elegí un número entero entre 1 y 99" y el campo vuelve al valor anterior. `45` funciona. | ✅ |
| BUG-009 | `/favicon.svg` responde 200. | ✅ |
| BUG-010 | La pestaña dice "Inicio \| LcvtaCode"; el título grande sigue siendo "LcvtaCode". | ✅ |
| BUG-011 | Buscar "medio" o "Lista nueva" ya no muestra textos de los controles. | ✅ |
| BUG-012 | Después de Detener dice "Preparando Python…". | ✅ |
| BUG-013 | Con teclado, al llegar al paso 1 con ◀ o al final con ▶, el foco pasa a Reproducir / Otra vez. Además, Reproducir y Pausa ahora son el mismo botón, así que el foco no se pierde al alternar. | ✅ |

**Regresión:** errores de sintaxis y recursión, stderr, Unicode, variables
que no persisten, Detener durante la carga, 375 px sin desbordes y consola
sin errores: todo ✅.

**También se resolvieron dos observaciones:** se agregó `robots.txt`, y el
programa sin salida ahora muestra "(El programa terminó sin imprimir nada.)".

**En producción:** 20 000 líneas en 0,16 s; bucle infinito imprimiendo con
la página respondiendo (retraso máximo de 16 ms) y Detener funcionando;
consola sin errores.

**Veredicto:** 0 defectos abiertos. H1 pasa el criterio de aprobación.

## Ronda 3 · 2026-12-17 · H2 completo

**Versión probada:** rama `h2-formato-contenido`, commit `b95663c` (sin
desplegar: producción sigue en `main`).
**Entorno:** Windows 11, Python 3.14, PyYAML 6.0.3, Node 24.18; sitio con
`npm run preview` (build de producción) en Chromium (panel de Claude).
**Cómo se probó:** cada caso armó una copia de `content/` en una carpeta
temporal, le metió un cambio y corrió el script correspondiente; los casos
de la rama real se corrieron sobre el repo sin modificarlo.
**No cubierto:** Python 3.10 en ejecución (solo se comprobó que la
sintaxis es válida para 3.10), macOS y Linux, el flujo real de fork y pull
request, producción.

### Resumen

| Área | Casos | ✅ | ❌ | ⚠️ |
|---|---|---|---|---|
| Criterio "Listo cuando" | 2 | 2 | 0 | 0 |
| Validador (entradas inválidas) | 22 | 11 | 11 | 0 |
| Generador del mapa | 3 | 2 | 0 | 1 |
| Verificador de ejercicios | 6 | 2 | 3 | 1 |
| Tests y automatización | 3 | 2 | 1 | 0 |
| Contenido y documentación | 5 | 4 | 1 | 0 |
| Regresión del sitio | 7 | 5 | 0 | 2 |
| **Total** | **48** | **28** | **16** | **4** |

**Defectos:** 0 críticos · 0 altos · 4 medios · 6 bajos.
**Veredicto:** H2 cumple su objetivo y su "Listo cuando". **Pasa el criterio
de aprobación** en críticos y altos, pero los 4 medios necesitan decisión
(arreglar ya o agendar). Recomiendo arreglar BUG-014, BUG-015 y BUG-016 ya
(son chicos y afectan justo a quien contribuye) y BUG-017 también, porque
sin él nada impide que un pull request rompa el contenido.

### Matriz de pruebas

#### Criterio "Listo cuando"
| ID | Caso | Resultado |
|---|---|---|
| L-01 | Crear solo la carpeta `content/algoritmos/recursion/`: el validador avisa | ✅ "cada tema necesita un tema.yaml", código 1 |
| L-02 | Tema mínimo según CONTRIBUIR: valida y aparece en el mapa | ✅ 6 temas, `recursion` en `mapa.json` |

#### Validador (entradas inválidas)
| ID | Caso | Resultado |
|---|---|---|
| V-01 | `tema.yaml` vacío | ✅ "debe contener campos" |
| V-02 | `tema.yaml` con BOM (Bloc de notas) | ✅ se lee bien |
| V-03 | `tema.yaml` y ejercicio con CRLF | ✅ se leen bien |
| V-04 | `teoria.md` en Latin-1 | ✅ "no está guardado en UTF-8" |
| V-05 | `tema.yml` en vez de `tema.yaml` | ❌ BUG-018 |
| V-06 | `teoria.mdx` en vez de `teoria.md` | ❌ BUG-018 |
| V-07 | `rama: [algoritmos]` | ❌ BUG-014 |
| V-08 | `nivel: [intermedio]` | ❌ BUG-014 |
| V-09 | `lenguajes: [[python]]` | ❌ BUG-014 |
| V-10 | `tipo: [predecir]` en un ejercicio | ❌ BUG-014 |
| V-11 | `lenguaje: {a: 1}` en un ejercicio | ❌ BUG-014 |
| V-12 | `depende_de:` sin valor | ✅ "debe ser una lista de ids" |
| V-13 | `titulo: no` (YAML lo lee como falso) | ✅ "debe ser un texto no vacío" |
| V-14 | Tema que depende de sí mismo | ❌ BUG-019 |
| V-15 | Carpeta e id `Recursion` (mayúscula) | ✅ "kebab-case" |
| V-16 | Clave repetida dentro de una prueba | ✅ "la clave 'entrada' está repetida" (línea 9) |
| V-17 | Ejercicio `01-p.yml` | ❌ BUG-018 |
| V-18 | `id: 123` (número) | ✅ "kebab-case (vale 123)" |
| V-19 | `duracion_min: 40.5` | ✅ "entero positivo" |
| V-20 | Puente a sí mismo | ✅ "debe ir a un tema de otra rama" |
| V-21 | `ejercicios` es un archivo, no una carpeta | ❌ BUG-020 |
| V-22 | YAML con tabulación | ❌ BUG-021 |

#### Generador del mapa
| ID | Caso | Resultado |
|---|---|---|
| G-01 | Contenido inválido con un `mapa.json` anterior | ⚠️ no escribe y sale con 1, pero el archivo viejo queda (ver observaciones) |
| G-02 | Correrlo desde otra carpeta (`cd /`) | ✅ usa las rutas del repo |
| G-03 | Dos corridas y puente declarado en cualquiera de los lados | ✅ mismo archivo byte a byte (tests) |

#### Verificador de ejercicios
| ID | Caso | Resultado |
|---|---|---|
| X-01 | `bug` cuyo código inicial tiene un bucle infinito | ❌ BUG-015 |
| X-02 | `predecir` que usa `input()` | ❌ BUG-016 |
| X-03 | Solución que devuelve `True` cuando se espera `1` | ⚠️ pasa (`True == 1` en Python); decidir en H4 |
| X-04 | Bloque de teoría que muestra un error a propósito | ❌ BUG-022 |
| X-05 | Contenido real (5 teorías y 12 ejercicios) | ✅ 17 archivos, todo da bien |
| X-06 | Dos errores sembrados (salida de `predecir` y solución de `bug`) | ✅ detecta los dos, código 1 |

#### Tests y automatización
| ID | Caso | Resultado |
|---|---|---|
| T-01 | `python -m unittest discover tests` | ✅ 47 tests |
| T-02 | Sintaxis compatible con Python 3.10 (la mínima de CONTRIBUIR) | ✅ `ast.parse(..., feature_version=(3, 10))` en los 6 archivos |
| T-03 | El contenido se valida en GitHub antes de llegar a `main` | ❌ BUG-017 |

#### Contenido y documentación
| ID | Caso | Resultado |
|---|---|---|
| D-01 | Enlaces relativos de CONTRIBUIR, README y licencias | ✅ todos existen |
| D-02 | Los ejemplos YAML de CONTRIBUIR, copiados tal cual | ✅ validan (salvo las dependencias inexistentes, como dice la guía) y dan bien |
| D-03 | Teorías y ejercicios de los 5 temas | ✅ verificados; afirmaciones revisadas a mano |
| D-04 | Estados y textos al día en todo el repo | ❌ BUG-023 |
| D-05 | Licencias declaradas (LICENSE, content/LICENSE.md, package.json, README) | ✅ |

#### Regresión del sitio
| ID | Caso | Resultado |
|---|---|---|
| S-01 | `npm ci` y `npm run build` con los servidores apagados | ✅ 3 páginas |
| S-02 | Código del sitio sin cambios respecto de `main` | ✅ `git diff main -- src public astro.config.mjs .github` vacío |
| S-03 | Portada, teoría y 404 | ✅ |
| S-04 | Editor: ejecutar el ejemplo | ✅ "Resultado: 5" |
| S-05 | Búsqueda (Ctrl+K, "ordenada") | ✅ 1 resultado |
| S-06 | `npm audit` | ⚠️ 7 moderadas, las mismas de H1 (D-004) |
| S-07 | Tocar Ejecutar apenas el editor entra en pantalla | ⚠️ dos clics automáticos no ejecutaron; el punto del clic cayó sobre el texto de arriba, no sobre el botón. No concluyente (ver observaciones) |

### Defectos

### BUG-014 · Media · El validador se cae con un traceback si un campo trae una lista o un mapa
- Dónde: `scripts/validar_contenido.py` (comparaciones `in` contra conjuntos).
- Pasos: en un `tema.yaml`, escribir `rama: [algoritmos]` (o `nivel`,
  `lenguajes: [[python]]`; en un ejercicio, `tipo` o `lenguaje` como lista
  o mapa) y correr el validador.
- Esperado: un error explicado, como el resto ("'rama' debe ser una de…").
- Obtenido: `TypeError: cannot use 'list' as a set element`, en inglés, sin
  archivo ni línea, y no se muestra ningún otro error.
- Causa probable: `valor in CONJUNTO` falla si el valor no es hasheable.
- Propuesta: comprobar primero `isinstance(valor, str)` en los campos de
  valores fijos (y en cada elemento de `lenguajes`); sumar tests de estos
  cinco casos.
- Estado: arreglado y verificado (2026-12-17, local; ver ronda 4).

### BUG-015 · Media · El verificador se cuelga si un ejercicio tiene un bucle infinito
- Dónde: `scripts/verificar_ejercicios.py`.
- Pasos: un ejercicio `bug` cuyo `codigo_inicial` tiene `while n > 0: n = n + 1`
  (un bug realista) y correr el verificador.
- Esperado: "el código inicial tardó más de N s: ¿bucle infinito?" y seguir.
- Obtenido: no termina nunca (cortado a los 15 s con `timeout`, código 124).
- Causa probable: el código se ejecuta con `exec` en el mismo proceso, sin
  límite de tiempo.
- Propuesta: ejecutar cada programa en un subproceso con límite (por ejemplo,
  5 s) y reportar el corte como resultado; un bucle infinito en el código
  inicial de un `bug` cuenta como "no pasa".
- Estado: arreglado y verificado (2026-12-17, local; ver ronda 4).

### BUG-016 · Media · Un ejercicio con `input()` pasa la verificación pero no funciona en el sitio
- Dónde: `scripts/verificar_ejercicios.py`; editor del sitio (D-007).
- Pasos: un `predecir` con `n = input(); print(n)` y `salida_esperada: hola`;
  correr `echo hola | python scripts/verificar_ejercicios.py`.
- Esperado: un aviso: el editor del sitio no soporta `input()` (D-007).
- Obtenido: ✓ "la salida coincide" (lee la entrada de la terminal).
- Propuesta: en el verificador, reemplazar `input` por una función que falle
  con "input() no está disponible en el editor (D-007)". Mencionarlo en
  CONTRIBUIR.
- Estado: arreglado y verificado (2026-12-17, local; ver ronda 4).

### BUG-017 · Media · El contenido no se valida automáticamente en GitHub
- Dónde: `.github/workflows/` (solo existe `deploy.yml`, que no corre Python).
- Pasos: abrir un pull request con un tema roto.
- Esperado: un check en rojo que muestre los errores, antes de mergear.
- Obtenido: nada lo controla; depende de que cada colaborador corra los
  scripts. Es el pendiente "tests automáticos en el workflow" de la ronda 1.
- Propuesta: workflow `contenido.yml` en `push` y `pull_request`:
  `actions/setup-python`, `pip install -r requirements.txt`, validador,
  verificador y `unittest`. En pull requests desde forks GitHub da permisos
  de solo lectura, así que ejecutar el código de los ejercicios no expone
  secretos.
- Estado: arreglado en `a1e3427` y verificado (2026-12-17, en GitHub: PR #1).

### BUG-018 · Baja · Los avisos no sugieren el nombre correcto
- Pasos: llamar `tema.yml`, `teoria.mdx` o `01-p.yml` a los archivos.
- Obtenido: "cada tema necesita un tema.yaml", "falta el archivo de teoría"
  y "los ejercicios se llaman NN-nombre.yaml": correctos, pero no dicen que
  el archivo existe con otro nombre.
- Propuesta: si existe `tema.yml` o `teoria.mdx`, decir "renombralo a…".
- Estado: arreglado y verificado (2026-12-17, local; ver ronda 4).

### BUG-019 · Baja · Depender de sí mismo se avisa dos veces
- Obtenido: "no puede depender de sí mismo" y además "ciclo: recursion → recursion".
- Propuesta: no buscar ciclos por esa arista (ya tiene su propio aviso).
- Estado: arreglado y verificado (2026-12-17, local; ver ronda 4).

### BUG-020 · Baja · Si `ejercicios` es un archivo, se ignora en silencio
- Obtenido: el contenido da válido y el tema queda con 0 ejercicios.
- Propuesta: avisar "ejercicios tiene que ser una carpeta".
- Estado: arreglado y verificado (2026-12-17, local; ver ronda 4).

### BUG-021 · Baja · Los errores de sintaxis YAML salen en inglés
- Pasos: indentar con tabulación (o escribir `pistas: - Ojo: esto` sin
  comillas, que es el error más común al escribir textos con ": ").
- Obtenido: "found character '\t' that cannot start any token" (con línea).
- Propuesta: traducir los dos o tres casos más comunes (tabulación, ": "
  dentro de un texto sin comillas) con una pista de arreglo, y dejar el
  mensaje original para el resto.
- Estado: arreglado y verificado (2026-12-17, local; ver ronda 4).

### BUG-022 · Baja · No hay forma de mostrar un error a propósito en la teoría
- Pasos: agregar un bloque ```python que muestre un `IndexError` de ejemplo.
- Obtenido: el verificador lo marca como falla.
- Propuesta: documentar en CONTRIBUIR que los ejemplos que fallan a
  propósito van en un bloque ```pycon (consola) o ```text, que el
  verificador no ejecuta.
- Estado: arreglado y verificado (2026-12-17, local; ver ronda 4).

### BUG-023 · Baja · Textos de estado desactualizados
- Obtenido: README y la portada del sitio dicen "Prototipo en construcción
  (H1)"; ARQUITECTURA dice "H2 en curso"; el glosario escribe el puente con
  flecha (logaritmos → búsqueda binaria), aunque D-011 lo definió sin
  dirección.
- Propuesta: actualizarlos al cerrar H2 (la portada se publica con el merge).
- Estado: arreglado y verificado (2026-12-17, local; ver ronda 4).

### Observaciones (no son defectos)
- **Mapa viejo (G-01):** si el contenido queda inválido, `mapa.json` anterior
  sigue en disco. Hoy no importa; en H3, el `prebuild` tiene que encadenar
  con `&&` para que el build se corte.
- **Igualdad flexible (X-03):** `True == 1` y `1 == 1.0` pasan. Decidir en H4
  si el corrector compara también el tipo; el verificador tiene que hacer lo
  mismo que el corrector.
- **Clics tempranos (S-07):** con clics normales el editor funciona. Los dos
  clics automáticos que no ejecutaron cayeron fuera del botón, posiblemente
  por un corrimiento del diseño al cargarse los componentes (`client:visible`).
  Conviene medir el CLS al hacer scroll en H4, cuando se rehaga la página de
  tema. No es de H2: el código del sitio no cambió.
- **Profundidad:** la búsqueda de ciclos es recursiva; con una cadena de más
  de ~900 temas llegaría al límite de Python. Muy lejos de la escala actual.
- **Tokenización:** la teoría simplifica BPE ("arranca con caracteres"; los
  modelos actuales suelen arrancar con bytes). Aceptable para principiante.

---

## Ronda 4 · 2026-12-17 · Verificación de arreglos de H2

**Versión probada:** rama `h2-formato-contenido` con los arreglos sin
commitear todavía, en local (Windows 11, Python 3.14). Se repitieron los
casos de la ronda 3 con los mismos scripts de prueba.

| Defecto | Prueba repetida | Resultado |
|---|---|---|
| BUG-014 | V-07 a V-11: `rama` y `nivel` como lista, `lenguajes: [[python]]`, `tipo` como lista y `lenguaje` como mapa dan "'rama' debe ser una de…" (y equivalentes), sin traceback. | ✅ |
| BUG-015 | `bug` con bucle infinito en el código inicial: se corta a los 5 s y cuenta como "no pasa" (el ejercicio es válido). Solución con bucle infinito: ✗ "tardó más de 5 s (¿bucle infinito?)". Corrida completa: 12 s, sin colgarse. | ✅ |
| BUG-016 | `predecir` con `input()` y "hola" en la entrada: ✗ "input() no está disponible en el editor del sitio (D-007)". CONTRIBUIR lo explica. | ✅ |
| BUG-017 | Nuevo `.github/workflows/contenido.yml` (pull requests y push a `main`, Python 3.10 y 3.14): tests, validador, verificador y mapa. En el pull request #1 corrió en verde: Python 3.10 (16 s) y 3.14 (12 s), [run 49993587055](https://github.com/LcvtaCode/lcvtacode.github.io/actions/runs/49993587055). Cubre además la ejecución en Python 3.10 que la ronda 3 no había podido probar. | ✅ |
| BUG-018 | `tema.yml`, `teoria.mdx` y `01-p.yml`: "encontré tema.yml: renombralo a tema.yaml" (y equivalentes). | ✅ |
| BUG-019 | Tema que depende de sí mismo: un solo aviso. | ✅ |
| BUG-020 | `ejercicios` como archivo: "'ejercicios' tiene que ser una carpeta, no un archivo". | ✅ |
| BUG-021 | Tabulación: "hay una tabulación; en YAML se indenta solo con espacios". También en español: ": " en un texto sin comillas, comillas y corchetes sin cerrar. Una pista con ": " sugiere comillas. | ✅ |
| BUG-022 | Bloque de teoría con un error: el aviso sugiere ```pycon o ```text; un bloque ```pycon no se ejecuta. CONTRIBUIR lo explica. | ✅ |
| BUG-023 | README y portada sin número de hito ("En construcción…", visto en `dist/index.html`); ARQUITECTURA dice "H2 terminado"; el glosario define el puente sin dirección. | ✅ |

**Tests nuevos:** 14 (61 en total), uno o más por defecto.
**Regresión:** los 22 casos V de la ronda 3 dan un error explicado o pasan;
`validar_contenido.py`, `verificar_ejercicios.py` y `generar_mapa.py` sin
errores sobre el contenido real; sintaxis compatible con Python 3.10;
`npm run build` con 3 páginas.

**Veredicto:** 10 de 10 defectos verificados (BUG-017, con el check
"Contenido" en verde en el pull request #1). 0 defectos abiertos: H2 pasa
el criterio de aprobación.

## Ronda 5 · 2026-12-17 · H3 completo

**Versión probada:** rama `h3-mapa-interactivo`, commits `f972d98` (mapa) y
`1db62ff` (CI), sin desplegar: producción sigue en `main`.
**Entorno:** Windows 11, Node 24.18, npm 11.16, Python 3.14; sitio con
`npm run preview` (build de producción) en Chromium (panel de Claude) en
escritorio, 375 px y 320 px, modo oscuro y claro.
**No cubierto:** producción (H3 no está publicado), el paso de Python de
`deploy.yml` y el job nuevo "Sitio" del CI (corren recién con el pull request
o en `main`), Firefox y Safari, un teléfono real (gestos táctiles sobre el
mapa), lector de pantalla real, un navegador que bloquee IndexedDB (solo el
test de la función), PyYAML ausente.

### Resumen

| Área | Casos | ✅ | ❌ | ⚠️ |
|---|---|---|---|---|
| Criterio "Listo cuando" | 1 | 1 | 0 | 0 |
| Build, generador y CI | 6 | 5 | 0 | 1 |
| Mapa: dibujo, filtros y estados | 9 | 5 | 4 | 0 |
| Panel del tema y ruta | 8 | 8 | 0 | 0 |
| Accesibilidad y responsive | 6 | 4 | 2 | 0 |
| Regresión del sitio | 5 | 5 | 0 | 0 |
| **Total** | **35** | **28** | **6** | **1** |

**Defectos:** 0 críticos · 0 altos · 2 medios · 4 bajos.
**Veredicto:** H3 cumple su objetivo y su "Listo cuando". **Pasa el criterio
de aprobación** en críticos y altos; los 2 medios necesitan decisión.
Recomiendo arreglar BUG-024 y BUG-025 ya (son chicos y afectan a cualquiera
que use el mapa) y los bajos en el mismo pull request.

### Matriz de pruebas

#### Criterio "Listo cuando"
| ID | Caso | Resultado |
|---|---|---|
| L-01 | Elegir Búsqueda binaria, Tokenización y Logaritmos: la ruta suma Bucles y Listas, en orden, con número de paso en el mapa | ✅ |

#### Build, generador y CI
| ID | Caso | Resultado |
|---|---|---|
| G-01 | `npm ci` con los servidores apagados (E-002) | ✅ |
| G-02 | `npm run build`: genera el mapa en el prebuild, 4 páginas | ✅ |
| G-03 | `npm test` (19), `python -m unittest discover tests`, validador y verificador | ✅ |
| G-04 | Sin Python en el PATH: "No encontré Python 3… instalá Python 3.10+…", sale con 1 | ✅ |
| G-05 | Tema con un requisito que no existe: el build se corta con el error del validador y `mapa.json` no se toca (se restauró con `git checkout`) | ✅ |
| G-06 | El mensaje de error del generador sugiere instalar PyYAML aunque el error sea otro | ⚠️ ruido menor; ver Observaciones |

#### Mapa: dibujo, filtros y estados
| ID | Caso | Resultado |
|---|---|---|
| M-01 | Cada tema queda debajo de todos sus requisitos (nivel por el más profundo) | ✅ |
| M-02 | Filtro de rama y de lenguaje combinados: atenúa en el mapa, oculta en la lista, "Se resaltan N de 5" | ✅ |
| M-03 | Todas las ramas apagadas | ❌ BUG-029 |
| M-04 | Marcar estados y recargar: se mantienen (IndexedDB) | ✅ |
| M-05 | 31 clics seguidos entre estados: se guarda el último | ✅ |
| M-06 | Cambio de tema claro/oscuro con el mapa abierto: recalcula colores | ✅ |
| M-07 | Contraste de los puntos en el tema claro | ❌ BUG-024 |
| M-08 | Rueda del mouse sobre el mapa | ❌ BUG-025 |
| M-09 | Cambiar el tamaño de la ventana después de cargar | ❌ BUG-026 |

#### Panel del tema y ruta
| ID | Caso | Resultado |
|---|---|---|
| R-01 | Panel: datos, estado, requisitos (con indirectos) y temas relacionados | ✅ |
| R-02 | Tocar un requisito en el panel lo elige | ✅ |
| R-03 | "Abrir tema" solo en Búsqueda binaria; el resto dice "llega pronto" | ✅ |
| R-04 | `?ruta=` con HTML, ids repetidos, mayúsculas y `../../etc`: queda `?ruta=bucles`, sin elementos inyectados | ✅ |
| R-05 | Recargar con `?ruta=`: misma ruta y números en el mapa | ✅ |
| R-06 | "Vaciar ruta" deja la dirección en `/mapa/` | ✅ |
| R-07 | Copiar link: con portapapeles simulado copia la dirección; sin permiso muestra el link para copiar a mano | ✅ |
| R-08 | Aviso de ruta compartida: aparece con `?ruta=`, no al armar la propia, se cierra con "Entendido" | ✅ |

#### Accesibilidad y responsive
| ID | Caso | Resultado |
|---|---|---|
| A-01 | Recorrido con Tab: ramas, lenguaje, centrar, tema, en orden y con foco visible | ✅ |
| A-02 | Sin desborde horizontal a 375 px y 320 px | ✅ |
| A-03 | Selector "Tema" a 320 px | ❌ BUG-027 |
| A-04 | Orden de los títulos de la página | ❌ BUG-028 |
| A-05 | Contraste de "Abrir tema" (blanco sobre `#3d50f5` en claro) | ✅ |
| A-06 | Estado de los temas sin depender del color (relleno y texto) | ✅ |

#### Regresión del sitio
| ID | Caso | Resultado |
|---|---|---|
| S-01 | Portada con el botón "Ver el mapa de estudio" y el menú con "Mapa de estudio" | ✅ |
| S-02 | Editor: ejecutar el ejemplo da "Resultado: 5" | ✅ |
| S-03 | Animación: avanzar pasos ("Paso 3 de 7") | ✅ |
| S-04 | 404 con título "404 \| LcvtaCode" | ✅ |
| S-05 | Búsqueda (Ctrl+K) "tokenización" encuentra el mapa | ✅ |

### Defectos

### BUG-024 · Media · Puntos de Algoritmos y Matemática con poco contraste en el tema claro
- Dónde: `src/components/MapaEstudio.svelte` (`COLORES`), tema claro.
- Pasos: abrir `/mapa/` en tema claro y mirar Búsqueda binaria o Logaritmos sin empezar.
- Esperado: borde del punto (y tilde de "dominado") con contraste de al menos 3:1 contra el fondo (WCAG 1.4.11).
- Obtenido: sobre blanco, Algoritmos `#f59e0b` da 2,15:1 y Matemática `#10b981` 2,54:1; el tilde blanco sobre esos rellenos, igual.
- Causa probable: una sola paleta para los dos temas.
- Propuesta: un tono más oscuro de cada rama en el tema claro (por ejemplo `#b45309` y `#047857`, 5:1 o más), elegido según `data-theme` igual que el texto.
- Estado: verificado (2026-12-17, ronda 6; arreglado en `b801418`)

### BUG-025 · Media · La rueda del mouse sobre el mapa no deja bajar por la página
- Dónde: `/mapa/`, escritorio.
- Pasos: bajar con la rueda; cuando el puntero pasa por el mapa, seguir bajando.
- Esperado: la página sigue bajando; el zoom, con una acción explícita.
- Obtenido: la página se frena (`scrollY` igual antes y después) y el mapa se aleja.
- Causa probable: Cytoscape usa la rueda para el zoom (`userZoomingEnabled`).
- Propuesta: zoom con Ctrl + rueda (y pellizco en el celular) más botones + y −; la rueda sola, para la página.
- Estado: verificado (2026-12-17, ronda 6; arreglado en `b801418`)

### BUG-026 · Baja · El mapa no se reacomoda al cambiar el tamaño de la ventana
- Dónde: `/mapa/`.
- Pasos: cargar el mapa en escritorio y pasar a 375 px (o girar el celular).
- Esperado: el mapa entra completo en el recuadro.
- Obtenido: queda cortado a la derecha hasta tocar "Centrar mapa".
- Causa probable: `fit` solo se hace al cargar.
- Propuesta: escuchar el evento `resize` de Cytoscape y reencuadrar si el usuario no movió ni hizo zoom.
- Estado: verificado (2026-12-17, ronda 6; arreglado en `b801418`)

### BUG-027 · Baja · El selector "Tema" se pasa del recuadro a 320 px
- Dónde: panel del tema, 320 px.
- Pasos: abrir `/mapa/` a 320 px.
- Esperado: el selector entra en el recuadro.
- Obtenido: termina en x = 305 y el recuadro en 304 (también se come el margen interno).
- Causa probable: la opción "Elegí uno (o tocalo en el mapa)" fija el ancho mínimo del `<select>`.
- Propuesta: `max-width: 100%` en el selector y un texto más corto ("Elegí un tema").
- Estado: verificado (2026-12-17, ronda 6; arreglado en `b801418`)

### BUG-028 · Baja · Los títulos saltan de h1 a h3
- Dónde: `/mapa/`.
- Pasos: listar los títulos de la página.
- Esperado: h1 → h2 → h3.
- Obtenido: h1 "Mapa de estudio" → h3 "Búsqueda binaria" / "Mi ruta" → h2 "Todos los temas".
- Causa probable: el panel usa h3 y h4 y está antes del primer h2.
- Propuesta: subir un nivel los títulos del componente (h2 y h3).
- Estado: verificado (2026-12-17, ronda 6; arreglado en `b801418`)

### BUG-029 · Baja · Con todas las ramas apagadas, "Todos los temas" queda vacío sin explicación
- Dónde: lista de temas debajo del mapa.
- Pasos: apagar las 4 ramas.
- Esperado: un texto como "Ningún tema coincide con los filtros", igual que en el mapa.
- Obtenido: el título "Todos los temas" sin nada debajo.
- Causa probable: el filtro oculta los `<li>` pero no avisa.
- Propuesta: mostrar un aviso debajo del título cuando no queda ninguno visible.
- Estado: verificado (2026-12-17, ronda 6; arreglado en `b801418`)

### Observaciones (no son defectos)
- **Ruta propia y aviso de ruta compartida:** al recargar la ruta propia
  también aparece el aviso, porque la página no sabe quién armó el link. Se
  cierra con un clic (aceptado al hacer la casilla 6).
- **El mapa no se maneja con teclado** (zoom y arrastre); todo lo demás sí,
  con el selector "Tema". Aceptable mientras haya pocos temas.
- **Dos pestañas abiertas:** cada una muestra el progreso que leyó al
  cargar; marcar en una no actualiza la otra hasta recargar.
- **`npm run dev` no regenera el mapa** si se edita `content/` con el
  servidor corriendo: hay que reiniciarlo. Conviene decirlo en CONTRIBUIR.
- **G-06:** el pedido de instalar PyYAML aparece aunque el error sea del
  contenido; podría mostrarse solo si el texto incluye `No module named 'yaml'`.
- **Editor antes de cargarse** (desde H1): se carga recién cuando aparece en
  pantalla (`client:visible`); un clic en "Ejecutar" antes de eso se pierde.
  En la prueba S-02 pasó al hacer clic apenas se movió la página; para una
  persona la ventana es muy corta.

## Ronda 6 · 2026-12-17 · Verificación de arreglos de H3

**Versión probada:** rama `h3-mapa-interactivo`, commit `b801418`, con
`npm run preview` en Chromium (panel de Claude): escritorio, 375 px y
320 px, tema claro y oscuro (cambiados con el selector de Starlight).

| Defecto | Prueba repetida | Resultado |
|---|---|---|
| BUG-024 | Tema claro: puntos y leyenda en `#2563eb`, `#b45309`, `#047857` y `#9333ea` (5:1 o más sobre blanco); tema oscuro, la paleta de antes. El tilde de "dominado" usa el color del fondo: blanco en claro, oscuro en oscuro (también arregla el tilde blanco sobre ámbar del oscuro). | ✅ |
| BUG-025 | Rueda sobre el mapa: la página baja de 369 a 669 px y el mapa no cambia. Ctrl + rueda (evento simulado): el mapa se acerca y la página no se mueve. Botones + y − y el texto "Para acercar: Ctrl + rueda, pellizcar o + y −". | ✅ |
| BUG-026 | "Centrar mapa" y pasar a 375 px: el mapa se reencuadra completo. Acercar con + y pasar a 320 px: respeta el zoom del usuario. | ✅ |
| BUG-027 | 320 px: el selector termina en x = 217, dentro del recuadro (límite interno 288), vacío y con "Búsqueda binaria" elegido. Opción "Elegí un tema". | ✅ |
| BUG-028 | Títulos: h1 Mapa de estudio → h2 Búsqueda binaria → h3 Conviene saber antes / Temas relacionados → h2 Mi ruta → h2 Todos los temas. | ✅ |
| BUG-029 | Aviso oculto al cargar, visible con las 4 ramas apagadas ("Ningún tema coincide con los filtros del mapa.") y oculto al volver a prenderlas. | ✅ |

**Regresión:** `npm run build` (4 páginas), `npm test` (19), consola sin
errores en las pruebas.
**No cubierto:** pellizco real en un celular y en un trackpad (solo el
evento con `ctrlKey`, que es como lo envían los navegadores).

**Veredicto:** 6 de 6 defectos verificados. 0 defectos abiertos: H3 pasa el
criterio de aprobación.

---

## Ronda 7 · 2026-12-17 · H4 completo

**Versión probada:** rama `h4-teoria-ejercicios`, commit `3592c8d`, sin
desplegar (producción sigue en `main`).
**Entorno:** Windows 11, Node 24, npm 11, Python 3.14; sitio con
`npm run preview` (build de producción) en Chromium (panel de Claude) en
escritorio, 375 px y 320 px, tema claro y oscuro.
**No cubierto:** producción (H4 no está publicado), Firefox y Safari, un
teléfono real, lector de pantalla real, C en local (no hay `gcc`: se
verificó en el CI, run 50081147083).

### Resumen

| Área | Casos | ✅ | ❌ | ⚠️ |
|---|---|---|---|---|
| Criterio "Listo cuando" | 1 | 1 | 0 | 0 |
| Build, tests y contenido | 4 | 4 | 0 | 0 |
| Página de tema y comparador | 4 | 4 | 0 | 0 |
| Ejercicios y corrección | 9 | 9 | 0 | 0 |
| Pistas y solución | 5 | 5 | 0 | 0 |
| Accesibilidad y responsive | 5 | 4 | 1 | 0 |
| Regresión del sitio | 4 | 4 | 0 | 0 |
| **Total** | **32** | **31** | **1** | **0** |

**Defectos:** 0 críticos · 0 altos · 1 medio · 0 bajos.
**Veredicto:** H4 cumple su objetivo. **Pasa el criterio de aprobación** en
críticos y altos; recomiendo arreglar BUG-030 ya (es chico).

### Matriz de pruebas

#### Criterio "Listo cuando"
| ID | Caso | Resultado |
|---|---|---|
| L-01 | Un tema completo (Listas): teoría, comparador, 3 ejercicios resueltos con corrección, pistas y solución | ✅ |

#### Build, tests y contenido
| ID | Caso | Resultado |
|---|---|---|
| G-01 | `npm ci` con los servidores apagados (E-002) y `npm run build`: 8 páginas y 5 `ayuda.json` | ✅ |
| G-02 | `npm test` (32) y `python -m unittest discover tests` (82, 1 salteado) | ✅ |
| G-03 | Validador (5 temas, 12 ejercicios) y verificador (20 archivos) | ✅ |
| G-04 | CI con `--estricto`: los 21 programas de las comparaciones, C incluido | ✅ |

#### Página de tema y comparador
| ID | Caso | Resultado |
|---|---|---|
| T-01 | Títulos: h1 del tema → h2 de la teoría → h3 de cada ejercicio | ✅ |
| T-02 | `/temas/no-existe/` responde 404 con la página de error | ✅ |
| T-03 | Búsqueda (Pagefind): encuentra la teoría, los enunciados y el comparador; no indexa pistas ni soluciones | ✅ |
| T-04 | El mapa enlaza "Abrir tema" a las 5 páginas | ✅ |

#### Ejercicios y corrección
| ID | Caso | Resultado |
|---|---|---|
| E-01 | Predecir: vacío, incorrecto (línea marcada) y correcto | ✅ |
| E-02 | Completar con `___` pendiente (aviso, no cuenta como intento) y resuelto | ✅ |
| E-03 | Bug: código inicial 2 de 3; arreglado 3 de 3 | ✅ |
| E-04 | Función con otro nombre, error de sintaxis con línea y `NameError` por prueba | ✅ |
| E-05 | Bucle infinito: se corta a los 5 s y la siguiente prueba anda | ✅ |
| E-06 | Dos ejercicios probados a la vez: se encolan y los dos terminan | ✅ |
| E-07 | `input()` en una prueba: mensaje claro por cada caso | ✅ |
| E-08 | Ctrl+Enter dentro del editor prueba; Reiniciar vuelve al código inicial y limpia | ✅ |
| E-09 | El HTML del tema no trae pistas ni soluciones | ✅ |

#### Pistas y solución
| ID | Caso | Resultado |
|---|---|---|
| P-01 | Pistas de a una con "(n de N)"; un solo pedido de `ayuda.json` por página | ✅ |
| P-02 | La solución se habilita después de todas las pistas y pide confirmar | ✅ |
| P-03 | Predecir resuelto: la solución se habilita sin pistas y se muestra como "Explicación" | ✅ |
| P-04 | Sin conexión: "No se pudo cargar la ayuda…"; al volver la conexión, reintenta | ✅ |
| P-05 | Un intento fallido no habilita la solución si hay pistas sin ver | ✅ |

#### Accesibilidad y responsive
| ID | Caso | Resultado |
|---|---|---|
| A-01 | 320 px y 375 px: sin desborde horizontal en ejercicios ni comparador | ✅ |
| A-02 | Contraste del texto nuevo: 7:1 o más en claro y en oscuro | ✅ |
| A-03 | Textarea de predecir con su `label`; editor con `aria-label` | ✅ |
| A-04 | Tab indenta en el editor y Esc + Tab pasa a "▶ Probar" con foco visible | ✅ |
| A-05 | El editor de los ejercicios no avisa cómo salir con el teclado | ❌ BUG-030 |

#### Regresión del sitio
| ID | Caso | Resultado |
|---|---|---|
| R-01 | Editor de la teoría: ejemplo, `end=""`, traceback, `while True` + Detener, 20 000 líneas | ✅ |
| R-02 | Visualizador: anima la búsqueda y valida el número fuera de rango | ✅ |
| R-03 | Mapa con `?ruta=`: hidrata, arma la ruta y muestra el aviso de ruta compartida | ✅ |
| R-04 | Consola: sin errores del build actual (un `DataCloneError` de un bundle anterior, ya arreglado, E-011) | ✅ |

### Defectos

### BUG-030 · Media · El editor de los ejercicios no avisa cómo salir con el teclado
- Dónde: Práctica, ejercicios de completar, bug, implementar y traducir.
- Pasos: entrar al editor con Tab y volver a tocar Tab.
- Esperado: como en "Probalo en Python", un texto que diga "Ctrl+Enter
  prueba · Tab indenta · Esc y Tab sale" (WCAG 2.1.2: si salir pide algo
  distinto de Tab, hay que avisarlo).
- Obtenido: Tab indenta y no hay ningún texto que diga cómo salir.
- Causa probable: al pasar a `crearEditorPython` el aviso quedó solo en
  `EditorPython.svelte`.
- Propuesta: agregar el mismo aviso en la barra de `Ejercicio.svelte`.
- Estado: verificado (2026-12-17)

### Observaciones (no son defectos)
- `npm audit` muestra 7 avisos moderados en dependencias de Astro y Svelte;
  ya estaban antes de H4 (que no cambió `package.json`). Revisarlos al
  actualizar dependencias.
- La solución de un ejercicio de código no se puede cargar en el editor con
  un botón; hay que copiarla. Se puede sumar más adelante si hace falta.

---

## Ronda 8 · 2026-12-17 · Verificación de arreglos de H4

**Versión probada:** rama `h4-teoria-ejercicios` con el arreglo de BUG-030,
`npm run preview` en Chromium (panel de Claude): escritorio y 320 px.

| Defecto | Prueba repetida | Resultado |
|---|---|---|
| BUG-030 | En bug e implementar, la barra dice "Ctrl+Enter prueba · Tab indenta · Esc y Tab sale"; en predecir (sin editor) no aparece. A 320 px baja de línea sin desbordar (borde derecho en 304 px). | ✅ |

**Regresión:** `npm run build` (8 páginas), `npm test` (32),
`python -m unittest discover tests` (82).

**Veredicto:** 1 de 1 defecto verificado. 0 defectos abiertos: H4 pasa el
criterio de aprobación.

---

## Lista de regresión (correr antes de aprobar cada hito)

1. `npm ci` y `npm run build` sin errores (con el servidor de dev apagado).
2. El último workflow de Actions está en verde y el sitio carga por HTTPS.
3. Portada → página de teoría → 404 → búsqueda (Ctrl+K).
4. Editor: ejemplo, error con traceback, `while True: pass` + Detener,
   `print("a", end="")`, 20 000 líneas de salida.
5. Animación: buscar un número que está, uno menor que todos, uno mayor que
   todos; Reproducir hasta el final; Lista nueva.
6. 320 px y 375 px, modo claro y oscuro, recorrido completo con teclado.
7. Consola del navegador sin errores.
8. Contenido (desde H2): `python -m unittest discover tests`,
   `python scripts/validar_contenido.py` y
   `python scripts/verificar_ejercicios.py` sin errores.
9. Mapa (desde H3): `npm test`; en `/mapa/`, filtrar, marcar un estado y
   recargar, armar una ruta de 3 temas, recargar con `?ruta=` y copiar el link.
10. Temas (desde H4): en `/temas/listas/`, resolver un ejercicio de cada
    tipo bien y mal, ver las pistas y la solución, y abrir el comparador.
