# Decisiones técnicas

Cada decisión se registra una vez para no volver a discutirla.
Formato: contexto, opciones, decisión y consecuencias.

## D-001 · 2026-12-17 · Stack base
- Contexto: costo cero, todo en el navegador, autor con Python intermedio
  y JavaScript básico.
- Opciones: ver tabla "Stack y decisiones técnicas" del plan original.
- Decisión: Astro + Starlight, componentes en Svelte, TypeScript simple,
  Cytoscape.js, CodeMirror 6, Pyodide con carga diferida, Plotly/D3,
  TensorFlow.js, scripts de contenido en Python, Giscus, GitHub Pages.
- Consecuencias: sitio estático sin backend; cualquier función que
  necesite servidor (sincronización entre dispositivos) queda afuera.

## D-002 · 2026-12-17 · Svelte para componentes interactivos
- Contexto: el autor sabe JavaScript básico.
- Opciones: React, Vue, Svelte.
- Decisión: Svelte, por su sintaxis más simple.
- Consecuencias: menos librerías listas que React.

## D-003 · 2026-12-17 · Node 24 LTS en lugar de Node 22
- Contexto: el plan mencionaba Node 22; la compu del autor tiene Node 24,
  que ya es LTS.
- Decisión: Node 24 LTS. El workflow de deploy usará la misma versión.
- Consecuencias: ninguna conocida; Astro soporta Node 24.

## D-004 · 2026-12-17 · Dependencias iniciales del sitio
- Contexto: casilla 1 de H1, crear el sitio con Astro + Starlight (D-001).
- Opciones: generador oficial en la raíz, generador en carpeta temporal,
  instalación manual mínima.
- Decisión: instalación manual con `astro` (^7.5.2) y `@astrojs/starlight`
  (^0.43.3). Así no se pisan archivos del repo y cada archivo se entiende.
- Consecuencias: `npm audit` marca 6 avisos moderados en `svgo`/`css-what`
  (dependencias de build). El arreglo sugerido baja Astro a v5: no se
  aplica; revisar cuando salga una versión corregida.

## D-005 · 2026-12-17 · Repo renombrado a lcvtacode.github.io
- Contexto: el sitio debe quedar en `lcvtacode.github.io` (raíz). Con el
  repo `lcvtacode` quedaría en `lcvtacode.github.io/lcvtacode/`.
- Decisión: renombrar el repo a `LcvtaCode/lcvtacode.github.io`.
- Consecuencias: Astro no necesita `base`. GitHub redirige el nombre viejo,
  pero el remoto local ya apunta al nuevo.

## D-006 · 2026-12-17 · Dependencias del editor de Python
- Contexto: casilla 2 de H1, editor que ejecuta Python en el navegador.
- Decisión: `@astrojs/svelte` + `svelte` (D-002); `codemirror`,
  `@codemirror/lang-python`, `@codemirror/language` y `@lezer/highlight`
  (editor y colores); `pyodide` (Python en WebAssembly).
- Consecuencias: el sitio pesa unos 15 MB, casi todo Pyodide, que se
  descarga recién al tocar "Ejecutar".

## D-007 · 2026-12-17 · Pyodide servido por el sitio y ejecutado en un Web Worker
- Contexto: no depender de servicios externos y que un bucle infinito no
  congele la página.
- Opciones: CDN (jsDelivr) o copia propia; misma página o Web Worker.
- Decisión: `scripts/copiar-pyodide.mjs` copia Pyodide de `node_modules` a
  `public/pyodide/` (ignorado por git) antes de `dev` y `build`. El código
  corre en `src/lib/python-worker.js`; "Detener" termina el worker.
- Consecuencias: funciona sin CDN y queda listo para la PWA (H9). Detener
  obliga a recargar Pyodide (unos segundos, ya en caché). `input()` todavía
  no funciona: avisa con un error en español.

## D-008 · 2026-12-17 · Animaciones con Svelte + CSS y pasos precalculados
- Contexto: casilla 3 de H1, animación de búsqueda binaria.
- Opciones: Svelte + CSS, D3, Canvas.
- Decisión: Svelte + CSS sin dependencias nuevas. La lógica
  (`src/lib/busqueda-binaria.js`) genera la lista de pasos; el componente
  solo la recorre. D3 queda para gráficos de datos (H7).
- Consecuencias: patrón a repetir en los visualizadores de H7. Respeta
  `prefers-reduced-motion`.

## D-009 · 2026-12-17 · Deploy con GitHub Actions, pasos explícitos
- Contexto: casilla 4 de H1, publicar en https://lcvtacode.github.io.
- Opciones: acción oficial de Astro (`withastro/action`) o pasos explícitos.
- Decisión: `.github/workflows/deploy.yml` con acciones oficiales de GitHub
  (checkout, setup-node con Node 24, `npm ci`, `npm run build`,
  upload-pages-artifact, deploy-pages). Pages configurado con fuente
  "GitHub Actions" (antes servía la rama main tal cual).
- Consecuencias: cada push a main publica el sitio. El build en CI es el
  mismo que en local, copia de Pyodide incluida.

## D-010 · 2026-12-17 · Correcciones de QA (ronda 1)
- Contexto: QA.md ronda 1 encontró 13 defectos en H1.
- Decisiones:
  - La salida de Python se manda en lotes cada 50 ms (modo `write` de
    Pyodide, con `isatty` para que vacíe por línea) y la página muestra como
    máximo 20 000 caracteres. Regla para todo componente que reciba datos de
    un worker: nunca un mensaje ni un re-render por cada dato.
  - Se declaran `@codemirror/view`, `@codemirror/state` y
    `@codemirror/commands`, que ya se usaban (Tab para indentar).
  - Los botones principales usan `--sl-color-accent-high` con
    `--sl-color-text-invert` (contraste AA en los dos temas).
- Consecuencias: ver QA.md ronda 2.

## D-011 · 2026-12-17 · Esquema de un tema y de sus ejercicios
- Contexto: casilla 1 de H2. El ejemplo del plan original declaraba los
  puentes desde el algoritmo, mientras el glosario los dibuja desde la
  matemática; y la teoría de H1 importaba componentes dentro del Markdown.
- Opciones y elección (detalle en ARQUITECTURA.md, "Formato del contenido"):
  - Puentes: lista de ids o **objetos `{tema, motivo}`** → objetos, para que
    el mapa muestre dónde se aplica algo. Se declaran en un solo lado y se
    dibujan sin flecha; repetirlo en los dos lados es error.
  - `id`: derivado de la carpeta o **explícito y validado contra la
    carpeta** → explícito. Ids únicos en todo el sitio, sin prefijo de rama.
  - Ejercicios: lista en `tema.yaml` o **un archivo por ejercicio en
    `ejercicios/`** → archivos, ordenados por el número del nombre.
  - Teoría: MDX con imports o **Markdown puro** → Markdown puro; la página
    del tema agrega visualizador y práctica a partir de `tema.yaml` (H4).
- Consecuencias: el validador de Python es la única fuente de verdad y Astro
  consume el JSON generado (no se duplica el esquema en Zod). Mientras no se
  conecte `content/` al sitio, la teoría de búsqueda binaria existe en dos
  lugares: `src/content/docs/` (la que se publica) y `content/` (la fuente
  nueva). Cómo lee Astro `content/` se decide en la casilla 3.

## D-012 · 2026-12-17 · PyYAML para los scripts de contenido
- Contexto: casilla 2 de H2. Python no trae un lector de YAML incluido.
- Opciones: PyYAML (estándar de hecho, ya instalado); ruamel.yaml (guarda
  comentarios y números de línea, pero es más pesado y su API es más
  compleja); escribir los temas en JSON (sin dependencia, pero peor para
  quien escribe contenido).
- Decisión: PyYAML ≥ 6, declarado en `requirements.txt`. Se usa
  `safe_load` con un cargador que rechaza claves repetidas (PyYAML las pisa
  sin avisar).
- Consecuencias: quien valide contenido corre una vez
  `python -m pip install -r requirements.txt`. Los tests del validador usan
  `unittest` de la biblioteca estándar, sin dependencias extra.

## D-013 · 2026-12-17 · JSON del mapa generado y sin subir al repo
- Contexto: casilla 3 de H2. El mapa (H3) necesita los temas, sus
  dependencias y los puentes en un solo archivo.
- Opciones:
  - JSON subido al repo (`src/data/`): Astro no necesita Python para
    construir, pero el archivo puede quedar desactualizado respecto de
    `content/`.
  - **JSON generado en `src/generated/mapa.json`, ignorado por git**: nunca
    se desactualiza; a cambio, el build va a necesitar Python + PyYAML.
  - JSON en `public/` para pedirlo con `fetch`: solo serviría del lado del
    navegador; importarlo en Astro también permite páginas estáticas
    (requisitos previos, rutas).
- Decisión: `scripts/generar_mapa.py` valida primero (reusa
  `validar_contenido.py`) y solo escribe si no hay errores. Formato
  versionado (`version: 1`): `ramas`, `temas` (con `depende_de` y cantidad
  de `ejercicios`) y `puentes` como `{a, b, motivo}` con `a < b`, sin
  dirección. Salida ordenada, UTF-8 y LF: misma entrada, mismo archivo.
- Consecuencias: conectar el script al build (`prebuild` y
  `actions/setup-python` en `deploy.yml`) queda para H3, cuando el mapa se
  use; hacerlo ahora rompería el build, porque el contenido referencia temas
  que todavía no existen. Cómo se arman las páginas de teoría desde
  `content/` (pendiente de D-011) pasa a H4, junto con la página de tema.

## D-014 · 2026-12-17 · Licencias: MIT para el código, CC BY-SA 4.0 para el contenido
- Contexto: el repo es público y CONTRIBUIR.md invita a sumar temas, pero no
  tenía licencia: sin una, nadie puede reusar nada y los aportes no tienen
  términos claros.
- Opciones: código con MIT, Apache 2.0 o GPL 3.0; contenido con CC BY-SA
  4.0, CC BY 4.0 o la misma licencia del código.
- Decisión: **MIT** para el código (la más simple, facilita contribuir) y
  **CC BY-SA 4.0** para el contenido educativo de `content/` y
  `src/content/docs/` (como Wikipedia: se puede adaptar, pero las
  adaptaciones siguen libres).
- Consecuencias: `LICENSE` (MIT) en la raíz y `content/LICENSE.md` con un
  resumen y el enlace al texto legal oficial; `package.json` declara MIT.
  Quien abre un pull request acepta esas licencias (CONTRIBUIR.md). No se
  puede copiar material con licencias incompatibles (por ejemplo, de libros
  con todos los derechos reservados).

## D-015 · 2026-12-17 · Verificador en subproceso y CI de contenido
- Contexto: QA ronda 3 (BUG-015, BUG-016 y BUG-017). El verificador corría
  el código del contenido en el mismo proceso, y nada lo corría en GitHub.
- Opciones: límite de tiempo con hilos o señales (las señales no andan en
  Windows) o **un subproceso por ejecución**; CI dentro de `deploy.yml`
  (solo en `main`) o **un workflow aparte en pull requests y push a `main`**.
- Decisión: `scripts/verificar_ejercicios.py` corre cada programa en un
  subproceso con límite de 5 s y sin `input()` (como el editor, D-007).
  `.github/workflows/contenido.yml` corre tests, validador, verificador y
  generador con Python 3.10 (mínimo de CONTRIBUIR) y 3.14, con permisos de
  solo lectura.
- Consecuencias: verificar todo tarda unos segundos más (un proceso por
  ejercicio). Un pull request de un fork ejecuta su código en CI sin
  secretos ni permisos de escritura. El deploy no depende de este workflow:
  conviene exigir el check "Contenido" en la protección de `main`.

## D-016 · 2026-12-17 · El mapa se genera con Python antes de `dev` y `build`
- Contexto: casilla 1 de H3. El mapa importa `src/generated/mapa.json`,
  que no se sube al repo (D-013).
- Opciones: **generarlo con Python antes de `dev` y `build`**; subir el
  JSON al repo (puede quedar desactualizado, contradice D-013); reescribir el
  generador en Node (duplica el validador, D-011).
- Decisión: `scripts/generar-mapa.mjs` busca Python (`python`, `python3` o
  `py`) y corre `scripts/generar_mapa.py`; va en `predev` y `prebuild`.
  `deploy.yml` instala Python 3.14 y PyYAML antes de construir.
- Consecuencias: para ver el sitio hacen falta Python 3.10+ y PyYAML además
  de Node. Si el contenido tiene errores, el deploy falla en vez de publicar
  un mapa roto.

## D-017 · 2026-12-17 · Cytoscape.js para dibujar el mapa
- Contexto: casilla 1 de H3. El mapa necesita nodos, flechas, zoom, arrastre
  y clics, y va a crecer a decenas de temas.
- Opciones: **Cytoscape.js con su layout `breadthfirst`** (MIT, sin plugins);
  Cytoscape + `cytoscape-dagre` (mejor acomodo, una dependencia más); SVG
  propio en Svelte (cero dependencias, pero zoom y acomodo a mano).
- Decisión: `cytoscape` solo, cargado únicamente en la página `/mapa/`
  (`client:only`). La página también lista los temas en HTML, para lectores
  de pantalla y buscadores, porque el grafo se dibuja en un `<canvas>`.
- Consecuencias: unos 110 KB comprimidos más, solo en esa página. Si con
  más temas el acomodo no alcanza, sumar `cytoscape-dagre` en otra decisión.

## D-018 · 2026-12-17 · Estado de cada tema en IndexedDB y dibujado con el relleno
- Contexto: casilla 3 de H3 (sin empezar, en curso, dominado). H5 va a
  guardar el progreso completo en IndexedDB.
- Opciones: **IndexedDB desde ahora con un módulo propio**; `localStorage`
  ahora y migrar en H5; la biblioteca `idb-keyval`. Para dibujarlo: **el
  relleno del punto** (vacío, mitad, lleno con ✓) o un color por estado.
- Decisión: `src/lib/progreso.js` abre la base `lcvtacode` (versión 1) con
  el almacén `temas`: `{id, estado, actualizado}`. Sin dependencias. El color
  sigue indicando la rama y el estado se ve en el relleno, así no depende
  solo del color. Por ahora se marca a mano en una barra debajo del mapa,
  que en la casilla 4 pasa a ser el panel del tema.
- Consecuencias: el mapa se colorea un instante después de dibujarse
  (lectura asíncrona). Si el navegador no deja usar IndexedDB, el mapa anda
  igual y avisa que no se guarda. H5 suma almacenes subiendo la versión.

## D-019 · 2026-12-17 · La ruta personalizada vive en la dirección de la página
- Contexto: casillas 5 y 6 de H3 (armar una ruta y compartirla por link).
- Opciones: **guardarla en `?ruta=` de la dirección**; guardarla en
  IndexedDB (subir la versión de la base de D-018); no guardarla.
- Decisión: `src/lib/ruta.js` lee y escribe `/mapa/?ruta=id1,id2` con
  `history.replaceState` (sin recargar ni sumar pasos al historial). La ruta
  son las metas más todos sus requisitos, en orden de estudio; los temas ya
  dominados quedan marcados, no se quitan.
- Consecuencias: sobrevive a una recarga y compartirla es copiar la
  dirección. Entrar a `/mapa/` sin `?ruta=` (por ejemplo, desde el menú) la
  muestra vacía; recordar la última ruta puede sumarse en H5.

## D-020 · 2026-12-17 · Páginas de tema armadas desde `content/` con colecciones de Astro
- Contexto: casilla 1 de H4 y pendiente de D-013. La teoría de búsqueda
  binaria está en dos lugares: `src/content/docs/teoria/` (publicada) y
  `content/` (fuente de H2). La página de tema necesita pestañas Teoría,
  Visualizador y Práctica con islas interactivas.
- Opciones: **colecciones de Astro con el loader `glob()` sobre `content/`
  y una ruta `.astro` propia dentro del layout de Starlight
  (`StarlightPage`)**; cambiar el loader de la colección `docs` de Starlight
  para que lea `content/` (exige `title` en `teoria.md` y fuerza las
  pestañas dentro de Markdown); generar `.md` en `src/content/docs/` con
  Python (más archivos generados, difícil componer pestañas).
- Decisión: `content/` es la única fuente. Astro lee `tema.yaml` y
  `teoria.md` con colecciones propias y cada tema tiene su página en una
  ruta `.astro` con `StarlightPage`; las pestañas son un componente propio.
  Se borra la copia de `src/content/docs/teoria/`.
- Consecuencias: las páginas de tema no aparecen solas en el sidebar de
  Starlight; hay que armarlo (se define en la casilla 1). Cambia la
  dirección de las páginas de teoría; la vieja `/teoria/busqueda-binaria/`
  redirige a la nueva para no romper links.

## D-021 · 2026-12-17 · Comparador de lenguajes: YAML, dos columnas y C sin ejecutar
- Contexto: casilla 2 de H4 (comparador lado a lado de Python, JavaScript
  y C). Ejecutar C en el navegador no tiene una opción gratuita, liviana y
  mantenida evidente.
- Opciones del contenido: **`comparacion.yaml` por tema**; archivos reales
  (`ejemplo.py`, `.js`, `.c`); bloques marcados dentro de `teoria.md`.
  Para C: **mostrar el código y su salida verificada con `gcc` en el CI**;
  un intérprete de C en JavaScript o TCC/picoc en WebAssembly (soporte
  parcial o proyectos poco mantenidos); Clang en WebAssembly (decenas de
  MB); APIs externas (Godbolt, Wandbox: cupos, contradice las reglas).
- Decisión: cada ejemplo trae el programa en todos los lenguajes del tema y
  una `salida` común. La página lo muestra en dos columnas con un selector
  de lenguaje cada una (por defecto Python y JavaScript); en un celular, una
  debajo de la otra. Python se ejecuta con Pyodide y JavaScript en un Web
  Worker propio (`src/lib/js-worker.js`), sin dependencias. C muestra la
  salida esperada. El componente es `.astro` con un script propio, no
  Svelte (D-002): así el código se resalta con Expressive Code al construir,
  sin sumar `@codemirror/lang-javascript` ni `lang-cpp`.
- Consecuencias: el verificador suma `node` y `gcc` (se saltean con aviso
  si faltan); el CI los tiene. Ejecutar C en el navegador queda en
  Pendientes; si aparece una opción estable, se revisa esta decisión.

## D-022 · 2026-12-17 · Ejercicios resolubles y corrección en el navegador
- Contexto: casillas 3 y 4 de H4. Los 12 ejercicios (todos en Python) se
  mostraban solo para leer; hay que resolverlos y corregirlos con mensajes
  claros, igual que los comprueba el verificador (`funcion(*entrada) ==
  salida`).
- Opciones: **un mensaje `probar` en `python-worker.js`** que define el
  código y llama a la función con cada prueba; o agregar un arnés en Python
  al final del código del usuario (los errores marcan líneas que no
  escribió). Para el editor: **sacar CodeMirror a `src/lib/editor.js`** o
  sumarle props a `EditorPython`. Para predecir: **respuesta escrita** u
  opciones múltiples (cambia el formato del contenido).
- Decisión: `Ejercicio.svelte` con un editor por ejercicio. predecir compara
  la respuesta con `salida_esperada` línea por línea, sin espacios al final
  (no hace falta ejecutar: el verificador garantiza que coinciden).
  completar avisa si queda un `___`. bug, implementar y traducir corren las
  pruebas con `probar`, que devuelve por prueba la llamada, lo esperado y lo
  obtenido con `repr` de Python, o el error con su línea. El límite es de
  5 s, como en el comparador (`ejecutar-codigo.js`). El código de solo
  lectura (predecir y el origen de traducir) se resalta con Expressive Code
  y llega al componente como slot.
- Consecuencias: nada se guarda todavía (el progreso es de H5). Un ejercicio
  en otro lenguaje se muestra con un aviso de que aún no se corrige en el
  navegador. Las pistas y la solución quedan para la casilla 5.

## D-023 · 2026-12-17 · Pistas y solución en un JSON aparte, pedido al usarlas
- Contexto: casilla 5 de H4 (pistas progresivas y solución al final). Un
  sitio estático no puede esconder nada: lo que llega al navegador se puede
  leer. Lo que sí se puede evitar es ver la solución por accidente.
- Opciones: incluirlas en las props de `Ejercicio` (quedan en el HTML y en el
  índice de búsqueda); **un JSON por tema (`/temas/<id>/ayuda.json`) que se
  pide la primera vez que alguien toca "Ver una pista" o "Ver la solución"**.
- Decisión: endpoint estático `src/pages/temas/[id]/ayuda.json.ts` con
  `{ <id del ejercicio>: { pistas, solucion } }`. Las pistas se muestran de a
  una. La solución se habilita después de ver todas las pistas, de resolver
  el ejercicio o, si no tiene pistas, del primer intento; y pide un segundo
  clic para confirmarla. En "predecir" la solución es la explicación.
- Consecuencias: el HTML del tema no trae pistas ni soluciones (no las
  indexa Pagefind). Sin conexión, la ayuda que no se pidió antes no carga y
  se avisa. El progreso de pistas vistas no se guarda (H5).

## D-024 · 2026-12-17 · Progreso de los ejercicios en la versión 2 de la base
- Contexto: casilla 1 de H5. Los ejercicios corregían pero no guardaban
  nada: al recargar se perdían los intentos y lo escrito.
- Opciones: qué guardar: **resultado y última respuesta probada** o solo el
  resultado. Relación con el tema: **el primer intento lo pasa a "en curso"
  y "dominado" se marca a mano**, todo automático, o ninguna. Dónde: **ampliar
  `progreso.js`** o un módulo aparte que abra la misma base.
- Decisión: la base `lcvtacode` pasa a la versión 2 con el almacén
  `ejercicios` (clave `id`, índice `tema`): `{id, tema, resuelto, intentos,
  fallos, ultimoFallo, respuesta, actualizado}`. Se guarda en cada intento
  real (no en los avisos) junto con el estado del tema, en una transacción.
  Al volver, la última respuesta reemplaza al código inicial solo si no se
  escribió nada. "Resuelto" no se pierde al fallar después. La pestaña
  Práctica muestra "N de M resueltos" y, con todos resueltos, ofrece marcar
  el tema como dominado. Una conexión por página (`progresoCompartido`).
- Consecuencias: sin dependencias nuevas. `fallos` y `ultimoFallo` quedan
  para el repaso espaciado. Una pestaña abierta con la versión 1 cierra su
  conexión cuando otra abre la 2 y deja de guardar hasta recargar. Las
  pistas vistas siguen sin guardarse.

## D-025 · 2026-12-17 · Exportar e importar el progreso combinando, en `/progreso/`
- Contexto: casilla 2 de H5. Sin cuentas ni servidor, un archivo es la única
  forma de pasar el progreso a otro navegador o de tener un respaldo.
- Opciones: dónde: **una página `/progreso/` ("Mi progreso")**, que en la
  casilla 4 suma el panel, o botones debajo del mapa. Al importar:
  **combinar** (gana lo más avanzado) o reemplazar todo con confirmación.
- Decisión: JSON `{formato: "lcvtacode-progreso", version: 1, exportado,
  temas, ejercicios}` con los registros de D-018 y D-024, respuestas
  incluidas, en `lcvtacode-progreso-AAAA-MM-DD.json`. Se arma y se lee en el
  navegador (`Blob` y `<input type="file">`), sin dependencias. Al importar
  se muestra qué trae y se pide confirmar; se rechaza lo que no tenga el
  `formato`, una `version` más nueva o pese más de 5 MB, y se ignoran los
  registros rotos. Se combina en una sola transacción: de cada tema queda
  el estado más reciente; un ejercicio resuelto en cualquiera de los dos
  queda resuelto, intentos y fallos toman el mayor y la respuesta sale del
  más reciente.
- Consecuencias: importar nunca borra; "empezar de cero" sería otra
  función. Si el repaso suma datos, sube `version` y `leerArchivo` sigue
  aceptando los archivos viejos.

## Pendientes (para más adelante)
- Ejecutar C en el navegador (D-021): cuando haya una opción liviana, mantenida y gratuita.
- Java y otros compilados: cuando haya opción estable y gratuita en el navegador.
- Sincronización entre dispositivos: requiere servidor, fuera mientras el presupuesto sea cero.
- Dominio propio: solo si llegan donaciones.
