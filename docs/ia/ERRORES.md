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
