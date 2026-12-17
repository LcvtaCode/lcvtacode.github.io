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
- Estado: arreglado y verificado en local (2026-12-17, build con `npm run preview`). Falta verificar en producción.

### BUG-002 · Alta · Se pierde la salida sin salto de línea final
- Dónde: `python-worker.js` (`setStdout` en modo `batched`).
- Pasos: ejecutar `print("a", end="")` y después cualquier otro programa.
- Esperado: se ve `a` en la primera ejecución.
- Obtenido: la primera ejecución no muestra nada y la `a` aparece al
  principio de la salida del programa siguiente.
- Causa probable: el modo `batched` guarda el texto hasta que llega un `\n`.
- Propuesta: usar el modo `write` de Pyodide (recibe los bytes tal cual) o
  vaciar el búfer (`sys.stdout.flush()`) al terminar cada ejecución.
- Estado: arreglado y verificado en local (2026-12-17, build con `npm run preview`). Falta verificar en producción.

### BUG-003 · Media · La indentación automática usa 2 espacios
- Dónde: `EditorPython.svelte` (configuración de CodeMirror).
- Pasos: escribir `if True:` y apretar Enter.
- Esperado: 4 espacios, como pide PEP 8 y como está escrito el ejemplo.
- Obtenido: 2 espacios.
- Propuesta: agregar `indentUnit.of('    ')`.
- Estado: arreglado y verificado en local (2026-12-17, build con `npm run preview`). Falta verificar en producción.

### BUG-004 · Media · Tab no indenta, saca el foco del editor
- Pasos: con el cursor en el editor, apretar Tab.
- Esperado (para quien aprende Python): que indente.
- Obtenido: el foco pasa al botón Ejecutar.
- Propuesta: `keymap.of([indentWithTab])` y un texto de ayuda: "Esc y
  después Tab para salir del editor" (así no queda una trampa de teclado).
- Estado: arreglado y verificado en local (2026-12-17, build con `npm run preview`). Falta verificar en producción.

### BUG-005 · Media · Contraste insuficiente en los botones principales
- Dónde: botones Ejecutar y Reproducir (modo oscuro).
- Obtenido: 3,89:1. WCAG AA pide 4,5:1 para texto de 14 px.
- Propuesta: texto blanco sobre un acento más oscuro, o agrandar y engrosar
  el texto.
- Estado: arreglado y verificado en local (2026-12-17, build con `npm run preview`). Falta verificar en producción.

### BUG-006 · Media · Mensaje técnico en inglés al importar un módulo no incluido
- Pasos: `import numpy`.
- Obtenido: `ModuleNotFoundError` con instrucciones de Pyodide en inglés
  (`micropip`, `loadPackage`) que además no funcionarían, porque esos
  paquetes no se copian al sitio.
- Propuesta: interceptar ese error y mostrar: "Este módulo todavía no está
  disponible en el editor. Por ahora podés usar la biblioteca estándar".
- Estado: arreglado y verificado en local (2026-12-17, build con `npm run preview`). Falta verificar en producción.

### BUG-007 · Baja · El error de `input()` muestra una línea interna
- Obtenido: el traceback incluye `File "<exec>", line 4, in _input_no_disponible`.
- Propuesta: mostrar solo el aviso, sin traceback.
- Estado: arreglado y verificado en local (2026-12-17, build con `npm run preview`). Falta verificar en producción.

### BUG-008 · Baja · El campo "Buscar el" acepta entradas inválidas y se desincroniza
- Pasos: borrar el campo o escribir `abc`.
- Obtenido: el campo queda vacío, pero la animación sigue con el valor
  anterior. Además acepta -5, 0 o 1000 aunque el rango es 1–99, y 2,7 se
  convierte en 2 sin aviso.
- Propuesta: si el valor no es válido, volver a mostrar el anterior (o
  marcar el campo en rojo) y limitar al rango.
- Estado: arreglado y verificado en local (2026-12-17, build con `npm run preview`). Falta verificar en producción.

### BUG-009 · Baja · Falta el favicon
- Obtenido: `/favicon.svg` da 404 en todas las páginas.
- Propuesta: agregar `public/favicon.svg`.
- Estado: arreglado y verificado en local (2026-12-17, build con `npm run preview`). Falta verificar en producción.

### BUG-010 · Baja · Título duplicado en la portada
- Obtenido: la pestaña dice "LcvtaCode | LcvtaCode".
- Propuesta: cambiar el `title` de `index.mdx` (por ejemplo, "Inicio").
- Estado: arreglado y verificado en local (2026-12-17, build con `npm run preview`). Falta verificar en producción.

### BUG-011 · Baja · La búsqueda indexa los textos de los controles
- Obtenido: al buscar "medio" aparece "🎲 Lista nueva. medio ▼ 2 0 5 1.".
- Propuesta: `data-pagefind-ignore` en el contenedor de cada componente.
- Estado: arreglado y verificado en local (2026-12-17, build con `npm run preview`). Falta verificar en producción.

### BUG-012 · Baja · "Cargando Python (solo la primera vez)" después de Detener
- Obtenido: tras Detener, la siguiente ejecución vuelve a mostrar el mensaje
  "solo la primera vez", lo que no es cierto.
- Propuesta: "Preparando Python…".
- Estado: arreglado y verificado en local (2026-12-17, build con `npm run preview`). Falta verificar en producción.

### BUG-013 · Baja · Se pierde el foco al deshabilitarse ◀ o ↺
- Pasos: con teclado, apretar ↺ (o ◀ hasta el paso 1).
- Obtenido: el botón se deshabilita y el foco vuelve al inicio de la página.
- Propuesta: mover el foco a Reproducir cuando el botón activo se deshabilita.
- Estado: arreglado y verificado en local (2026-12-17, build con `npm run preview`). Falta verificar en producción.

### Observaciones (no son defectos)
- ~~No hay `robots.txt`~~ (agregado en la ronda 2). Falta imagen para redes (`og:image`).
- No hay tests automáticos ni chequeo de tipos. Sugerencia para H2: tests
  de `calcularPasos` y del validador de contenido, y `astro check` en el
  workflow antes del deploy.
- GitHub Pages guarda en caché 10 minutos: Pyodide se revalida, no se
  vuelve a descargar entero.
- ~~Programa vacío: no muestra nada~~ (resuelto en la ronda 2).

## Ronda 2 · 2026-12-17 · Verificación de arreglos

**Versión probada:** árbol de trabajo después del commit `bd91d43` (build de
producción servido con `npm run preview`). Falta repetir en
https://lcvtacode.github.io después del push.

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

**Veredicto:** 0 defectos abiertos. H1 pasa el criterio de aprobación una
vez repetida la verificación en producción.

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
