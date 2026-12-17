# Errores y reglas para no repetirlos

Formato de cada entrada (reglas, no relatos; si pasan de 30, agrupar):

```
## E-NNN · AAAA-MM-DD · Título corto
- Qué pasó:
- Causa:
- Regla:
```

## E-001 · 2026-12-17 · Config de Starlight con sintaxis vieja
- Qué pasó: el build falló porque el sidebar usaba `autogenerate` con
  `label` en el mismo objeto.
- Causa: Starlight 0.39 quitó esa forma; la config se escribió de memoria.
- Regla: con Astro/Starlight, correr `npm run build` apenas se toca la
  config y seguir la pista del error; no asumir sintaxis de versiones viejas.

## E-002 · 2026-12-17 · `npm ci` falla con EPERM en Windows
- Qué pasó: `npm ci` no pudo borrar `node_modules` (EPERM sobre un `.node`).
- Causa: quedaba un `astro dev` o `astro preview` corriendo; al detener la
  tarea de `npx` el proceso hijo de Node siguió vivo y bloqueaba el archivo.
- Regla: antes de `npm ci` o de reinstalar, detener los servidores y
  confirmar que no queden procesos `node` del proyecto (por PID).

## E-003 · 2026-12-17 · Commits fuera de las convenciones
- Qué pasó: todo H1 se commiteó directo en `main` y un commit usó el tipo
  `ci`, que no está en la lista de CONVENCIONES.md.
- Causa: no se releyó CONVENCIONES.md antes de commitear.
- Regla: antes del primer commit de un hito, leer CONVENCIONES.md: trabajar
  en una rama del hito (`h2-...`) y usar solo los tipos permitidos.

## E-004 · 2026-12-17 · Python no puede imprimir "₂" en la consola de Windows
- Qué pasó: un `print` con `log₂` falló con `UnicodeEncodeError`; `-I`
  ignora `PYTHONIOENCODING`, así que la variable de entorno no lo arregló.
- Causa: la consola de Windows usa cp1252 por defecto.
- Regla: todo script que imprima texto del contenido empieza con
  `sys.stdout.reconfigure(encoding="utf-8")`, solo si `hasattr(sys.stdout,
  "reconfigure")` (en los tests la salida está redirigida y no lo tiene).

## E-005 · 2026-12-17 · Archivos con CRLF al reescribirlos desde Python
- Qué pasó: ARQUITECTURA.md quedó con finales CRLF y git avisó en cada commit.
- Causa: en Windows, `Path.write_text` convierte `\n` en `\r\n`.
- Regla: para reescribir archivos del repo desde Python usar
  `write_bytes(texto.encode("utf-8"))` o `write_text(..., newline="\n")`.

## E-006 · 2026-12-17 · Commit de cierre que no se subió
- Qué pasó: el commit que cerró H1 (`d71c4cb`) quedó solo en `main` local y
  llegó a GitHub recién dentro del PR de H2.
- Causa: después del commit de cierre no se hizo push ni se revisó
  `git status -sb`.
- Regla: al cerrar, revisar `git status -sb`; si la rama está adelante de
  `origin`, avisar al usuario y proponer el push.

## E-007 · 2026-12-17 · Comparar con un conjunto sin revisar el tipo
- Qué pasó: el validador se cayó con `TypeError: unhashable` cuando un campo
  del YAML traía una lista en vez de texto (BUG-014).
- Causa: `valor in CONJUNTO` falla si `valor` es una lista o un mapa.
- Regla: con datos que vienen de YAML, comprobar el tipo antes de buscarlos
  en un conjunto o usarlos como clave (`es_uno_de` en el validador).

## E-008 · 2026-12-17 · `$effect` que nunca se volvía a ejecutar
- Qué pasó: el relleno de los estados no se actualizaba porque el efecto
  salía con `if (!cy) return` antes de leer `progreso` y `elegido`.
- Causa: Svelte 5 registra como dependencias solo el estado que se lee en
  la primera ejecución; si sale antes, el efecto queda sin dependencias.
- Regla: en un `$effect`, leer primero todo el estado reactivo que usa y
  recién después cortar por condiciones como "el mapa todavía no existe".

## E-009 · 2026-12-17 · Componentes desalineados dentro de una página de Starlight
- Qué pasó: los botones del mapa quedaron desalineados porque Starlight les
  sumó el margen superior que pone entre elementos de texto.
- Causa: los estilos de `.sl-markdown-content` alcanzan a todo lo que hay
  dentro del contenido, componentes incluidos.
- Regla: el elemento raíz de un componente interactivo en una página de
  Starlight lleva la clase `not-content`.

## E-010 · 2026-12-17 · Falso defecto al probar una isla `client:visible`
- Qué pasó: en QA, el editor "no ejecutaba", porque el clic de prueba llegó
  al HTML del servidor antes de que la isla se hidratara.
- Causa: `client:visible` hidrata recién cuando el componente entra en
  pantalla; un clic por script justo después de `scrollIntoView` se pierde.
- Regla: antes de interactuar con una isla de Astro en una prueba, esperar
  a que su `<astro-island>` ya no tenga el atributo `ssr`.
  Para que se hidrate, mostrar el panel de la vista previa y hacer scroll
  real (`computer` → `scroll`): con el panel oculto o con `scrollIntoView`
  por script, el `IntersectionObserver` puede no dispararse nunca.

## E-011 · 2026-12-17 · `DataCloneError` al mandar props de Svelte a un Worker
- Qué pasó: los ejercicios quedaban en "Probando…" para siempre: mandar
  `ejercicio.pruebas` (una prop) con `worker.postMessage` falló con
  `DataCloneError` y la promesa se rechazó sin que nadie la atendiera.
- Causa: lo que llega por las props o el estado de Svelte 5 no siempre es
  un objeto simple (lo más probable, un proxy), y el navegador no sabe
  copiarlo a otro hilo. La copia con JSON lo arregló.
- Regla: a un Worker se le manda una copia simple de los datos
  (`$state.snapshot(...)` o `JSON.parse(JSON.stringify(...))`), y todo
  `postMessage` va en un `try` que termina la ejecución si falla.
- Se repitió en H5 (2026-12-17) con IndexedDB: `put` del archivo importado,
  guardado en `$state`, falló con `DataCloneError`. La regla vale para todo
  lo que copia datos con el algoritmo de clonado: `postMessage`, `put`/`add`
  de IndexedDB y `structuredClone`.

