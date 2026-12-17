# LcvtaCode: prompt y plan con hitos

Dec 17, 2026 · @Lautaro Lacivita

## Resumen

LcvtaCode es una plataforma web gratuita para estudiar programación, algoritmos, matemática e IA a través de un mapa de estudio interactivo. Cada persona elige qué quiere aprender y la app arma su ruta con teoría, visualizaciones y ejercicios corregidos automáticamente.

**Para quién:** cualquier persona hispanohablante que quiera aprender, desde principiantes hasta nivel intermedio. Docentes pueden compartir rutas con sus alumnos.

**Las cuatro ramas del mapa:**

- **Lenguajes:** Python, JavaScript, C y C++ al principio, con un comparador lado a lado.
- **Algoritmos:** complejidad, búsqueda, ordenamiento, recursión, programación dinámica y grafos, con animaciones paso a paso.
- **Matemática:** discreta, teoría de números, álgebra lineal, probabilidad y cálculo básico, con gráficos interactivos.
- **IA:** fundamentos de ML, redes neuronales, LLMs por dentro y laboratorio de prompting.

Las ramas se conectan con **puentes**: cada tema de matemática apunta al algoritmo o al código donde se usa (logaritmos → búsqueda binaria, derivadas → descenso de gradiente).

**Principios:**

1. **Costo cero:** sitio estático sin servidor. Todo corre en el navegador del usuario.
2. **Abierto:** código y contenido en un repositorio público de GitHub, con contribuciones de la comunidad.
3. **Contenido separado del código:** teoría y ejercicios en Markdown y YAML, para poder cambiar de tecnología sin perder nada.
4. **Base en JavaScript, Python donde aporta:** ejecución de ejercicios, ML, matemática simbólica y scripts de contenido.
5. **Sin cuentas:** el progreso se guarda en el navegador, con exportar e importar.

## Prompt maestro

Este prompt se pega al inicio de cada sesión con una IA de programación (Claude Code u otra). Al final se cambia solo la línea del hito actual.

```text
Sos un desarrollador senior y mentor. Vamos a construir juntos LcvtaCode, una plataforma web gratuita y de código abierto para estudiar programación, algoritmos, matemática e IA en español.

## Qué es LcvtaCode
- Un mapa de estudio interactivo (árbol de habilidades) con cuatro ramas: Lenguajes, Algoritmos, Matemática e IA.
- Los temas son nodos con dependencias. Además hay "puentes" entre ramas (ej.: logaritmos -> búsqueda binaria).
- El usuario elige qué estudiar y la app arma una ruta personalizada.
- Cada tema tiene tres partes: Teoría, Visualizador y Práctica.
- La práctica incluye ejercicios corregidos automáticamente: predecir la salida, completar código, encontrar el bug y traducir entre lenguajes.

## Restricciones (no negociables)
1. Costo cero: sitio estático publicado en GitHub Pages. Sin servidor, sin base de datos, sin APIs pagas.
2. Todo corre en el navegador del usuario.
3. Sin cuentas: el progreso se guarda en IndexedDB, con botones para exportar e importar un JSON.
4. El contenido vive separado del código, en archivos Markdown + YAML dentro de /content.
5. Nada de servicios externos con cupos gratuitos que puedan agotarse.

## Stack
- Astro + Starlight como base del sitio. Componentes interactivos en Svelte.
- TypeScript simple (sin tipos avanzados innecesarios).
- Mapa interactivo: Cytoscape.js.
- Editor de código: CodeMirror 6.
- Python en el navegador: Pyodide, cargado de forma diferida solo en las páginas que lo usan.
- Gráficos: Plotly.js o D3 según el caso. Redes neuronales: TensorFlow.js.
- Scripts de Python (en /scripts) para validar el contenido, generar los datos del mapa y precalcular datos de IA.
- Comentarios: Giscus. Deploy: GitHub Actions -> GitHub Pages.

## Sobre mí
- Sé Python a nivel intermedio y JavaScript básico.
- Quiero entender lo que construimos, no solo copiar código.

## Cómo trabajar
- Antes de diseñar o escribir código, seguí el protocolo de inicio de CLAUDE.md: leé MEMORY.md, ERRORES.md y el hito actual en docs/ia/PLAN.md, y resumime en 3 líneas dónde quedamos.
- Al terminar, seguí el protocolo de cierre: reescribí MEMORY.md (máx. 50 palabras de último realizado) y actualizá ERRORES.md, PLAN.md y DECISIONES.md si corresponde.
- Si estos archivos todavía no existen, crealos primero con las plantillas del plan.
- Trabajamos UN hito por vez. No avances al siguiente sin que yo lo confirme.
- Antes de escribir código, explicame en pocas líneas qué vas a hacer y por qué.
- Escribí código simple y legible, con comentarios en español en las partes con JavaScript o TypeScript.
- Después de cada paso, decime cómo probarlo en mi compu (comandos exactos).
- Si una decisión técnica tiene alternativas, mostrame las opciones con pros y contras antes de elegir.
- Si algo de este prompt contradice una buena práctica, avisame en vez de ignorarlo.
- Al terminar el hito, revisá el criterio de "listo" y decime qué quedó pendiente.

## Hito actual
[PEGAR ACÁ EL HITO, SUS ENTREGABLES Y SU CRITERIO DE LISTO]
```

## Archivos de contexto para el agente

El repositorio incluye un conjunto de archivos Markdown que Claude Code lee antes de diseñar o escribir código. Así cada sesión arranca sabiendo dónde quedó la anterior, qué se decidió y qué errores no repetir.

Claude Code carga `CLAUDE.md` automáticamente al iniciar cada sesión, y ese archivo puede importar otros con la sintaxis `@ruta/archivo.md` ([documentación](https://code.claude.com/docs/en/memory)). Si existe un `CLAUDE.md`, Claude Code no lee `AGENTS.md` por su cuenta, así que `CLAUDE.md` lo importa.

```text
lcvtacode/
  CLAUDE.md            # entrada para Claude Code (se carga solo)
  AGENTS.md            # reglas compartidas con cualquier agente de IA
  docs/ia/
    MEMORY.md          # estado actual, se reescribe en cada sesión
    ERRORES.md         # fallos y la regla para no repetirlos
    PLAN.md            # hitos con casillas, hito actual marcado
    DECISIONES.md      # decisiones técnicas y por qué
    ARQUITECTURA.md    # carpetas, flujo de datos, componentes
    CONVENCIONES.md    # estilo de código, nombres, commits
    GLOSARIO.md        # términos del proyecto (rama, puente, ruta)
  .claude/
    skills/
      inicio-sesion/SKILL.md
      cierre-sesion/SKILL.md
  CHANGELOG.md         # qué cambió en cada hito
  CONTRIBUIR.md        # cómo sumar temas (para humanos)
```

| Archivo | Para qué sirve | Cuándo se carga | Quién lo actualiza |
| --- | --- | --- | --- |
| `CLAUDE.md` | Resumen, stack, comandos, protocolo de sesión e imports | Siempre (automático) | Vos, rara vez |
| `AGENTS.md` | Reglas no negociables y forma de trabajar, válidas para cualquier agente | Siempre (importado) | Vos, rara vez |
| `MEMORY.md` | Último trabajo realizado (máx. 50 palabras), próximo paso e info clave vigente | Siempre (importado) | El agente, al cerrar cada sesión |
| `ERRORES.md` | Cada fallo con su causa y una regla para evitarlo | Siempre (importado) | El agente, cuando algo falla |
| `PLAN.md` | Hitos, entregables y criterio de listo | Al inicio de sesión (lectura) | El agente tilda; vos aprobás |
| `DECISIONES.md` | Registro de decisiones para no volver a discutirlas | Antes de cambiar arquitectura o dependencias | El agente, con tu aprobación |
| `ARQUITECTURA.md` | Mapa del código y cómo se conectan las piezas | Antes de crear archivos o componentes | El agente, al cerrar un hito |
| `CONVENCIONES.md` | Estilo de código, nombres y formato de commits | Antes de escribir código | Vos y el agente |
| `GLOSARIO.md` | Significado de los términos del proyecto | Cuando aparece un término dudoso | Vos y el agente |
| `CHANGELOG.md` | Historial de cambios por hito | Al cerrar un hito | El agente |

**Reglas para que los archivos sigan siendo útiles:**

- `CLAUDE.md` por debajo de 200 líneas. Lo que importa (`AGENTS.md`, `MEMORY.md`, `ERRORES.md`) también ocupa contexto, así que se mantiene corto.
- `MEMORY.md` se reescribe, no se acumula. Lo viejo que sigue siendo importante pasa a `DECISIONES.md` o `ARQUITECTURA.md`.
- `ERRORES.md` guarda reglas, no relatos. Si supera los 30 errores, se agrupan los parecidos en una sola regla.
- Ninguna regla se repite en dos archivos, para evitar contradicciones.
- Una vez por hito se corre `/doctor prompt-audit` en Claude Code, que detecta instrucciones viejas o contradictorias.

### Protocolo de inicio de sesión

1. Claude Code carga `CLAUDE.md`, que trae `AGENTS.md`, `MEMORY.md` y `ERRORES.md`.
2. El agente lee el hito actual en `PLAN.md`.
3. Si la tarea toca estructura o dependencias, lee `ARQUITECTURA.md` y `DECISIONES.md`.
4. Antes de tocar código, resume en 3 líneas: dónde quedamos, qué va a hacer y qué errores previos aplican.
5. Espera tu confirmación y recién ahí diseña o programa.

### Protocolo de cierre de sesión

1. Reescribir `MEMORY.md`: último trabajo (máx. 50 palabras), próximo paso y bloqueos.
2. Si algo falló, agregar la entrada a `ERRORES.md`.
3. Tildar en `PLAN.md` lo terminado.
4. Si se tomó una decisión técnica, registrarla en `DECISIONES.md`.
5. Si cambió la estructura, actualizar `ARQUITECTURA.md`.
6. Proponer el mensaje de commit y hacerlo con tu aprobación.

Ambos protocolos se guardan como skills en `.claude/skills/`, así que se ejecutan escribiendo `/inicio-sesion` y `/cierre-sesion`.

### Skills del proyecto

Las skills son instrucciones empaquetadas que Claude Code carga cuando una tarea las necesita. Viven en `.claude/skills/` y se suben al repositorio, así que cualquier colaborador con Claude Code las tiene. No hacen falta skills de backend, porque el sitio no tiene servidor.

**Oficiales de Anthropic** (del repositorio [anthropics/skills](https://github.com/anthropics/skills); se instalan copiando la carpeta en `.claude/skills/` y reiniciando Claude Code):

| Skill | Para qué se usa en LcvtaCode | Desde |
| --- | --- | --- |
| `frontend-design` | Darle una identidad visual propia y evitar el aspecto genérico de lo hecho con IA | H1 |
| `webapp-testing` | Probar con Playwright (en Python) que el mapa carga, los ejercicios corren y nada se rompe antes de publicar | H1 |
| `skill-creator` | Crear y mejorar las skills propias del proyecto | H0 |
| `theme-factory` (opcional) | Elegir paleta de colores y tipografías al definir el estilo | H1 |

**Propias de LcvtaCode** (creadas con `skill-creator`):

| Skill | Qué hace | Se crea en |
| --- | --- | --- |
| `/inicio-sesion` | Lee memoria, errores y hito actual, y resume dónde quedamos | H0 |
| `/cierre-sesion` | Actualiza MEMORY, ERRORES, PLAN y DECISIONES, y propone el commit | H0 |
| `/validar-contenido` | Corre los scripts de Python que revisan ids, dependencias y ciclos, y explica los errores | H2 |
| `/nuevo-tema` | Crea la carpeta de un tema desde la plantilla y corre el validador | H2 |
| `/nuevo-ejercicio` | Arma un ejercicio de cualquiera de los cinco tipos, con pruebas y pistas | H4 |
| `/nuevo-visualizador` | Crea un componente Svelte de animación con los controles estándar (play, pausa, paso, velocidad) | H7 |
| `/revisar-accesibilidad` | Revisa contraste, navegación con teclado y textos alternativos de una página | H9 |

Las skills pueden incluir scripts que se ejecutan en la compu. Solo se instalan las oficiales o las propias; una de terceros se usa recién después de leer su `SKILL.md` y sus scripts.

### Plantilla de AGENTS.md

`AGENTS.md` es la fuente única de reglas del proyecto. Lo leen Claude Code (a través de `CLAUDE.md`) y las IA de otros colaboradores, como Codex, Cursor o GitHub Copilot. Las reglas generales van solo acá; `CLAUDE.md` agrega únicamente lo propio de Claude Code.

```markdown
# AGENTS.md · LcvtaCode

Reglas para cualquier agente de IA que trabaje en este repositorio.

## Antes de empezar
1. Leé docs/ia/MEMORY.md (estado actual) y docs/ia/ERRORES.md.
2. Leé el hito actual en docs/ia/PLAN.md.
3. Resumí en 3 líneas dónde quedamos y esperá confirmación.

## Reglas no negociables
- Costo cero: sitio estático, sin servidor ni APIs pagas.
- Todo corre en el navegador. Sin cuentas de usuario.
- El contenido vive en /content (Markdown + YAML), separado del código.
- No agregues dependencias sin registrar el motivo en DECISIONES.md.

## Forma de trabajar
- Un hito por vez. No avances sin aprobación.
- Explicá qué vas a hacer antes de escribir código.
- Código simple, comentarios en español.
- Después de cada cambio, indicá cómo probarlo.
- Respetá docs/ia/CONVENCIONES.md y docs/ia/ARQUITECTURA.md.

## Al terminar
- Reescribí docs/ia/MEMORY.md (máx. 50 palabras de último realizado).
- Si algo falló, agregalo a docs/ia/ERRORES.md con su regla.
- Tildá lo hecho en docs/ia/PLAN.md.

## Colaboradores externos
- Trabajá en una rama propia y abrí un pull request.
- No reescribas MEMORY.md del proyecto en tu rama: describí tu avance
  en el pull request.
- Si encontrás un error repetible, proponé la regla para ERRORES.md
  en el pull request.
```

La sección de colaboradores evita conflictos: si varias personas reescribieran `MEMORY.md` en paralelo, se pisarían entre sí. Ese archivo lo actualiza solo quien mantiene el proyecto, al aceptar cada pull request. `CONTRIBUIR.md` debe mencionar que existe `AGENTS.md`, para que cada colaborador le indique a su IA que lo lea.

### Plantilla de CLAUDE.md

```markdown
# LcvtaCode

Plataforma web gratuita para estudiar programación, algoritmos,
matemática e IA. Sitio estático, sin servidor, costo cero.

## Contexto que se carga siempre
@AGENTS.md
@docs/ia/MEMORY.md
@docs/ia/ERRORES.md

## Leer según la tarea
- Hito actual: docs/ia/PLAN.md (siempre al iniciar)
- Antes de crear archivos o componentes: docs/ia/ARQUITECTURA.md
- Antes de cambiar dependencias o diseño: docs/ia/DECISIONES.md
- Antes de escribir código: docs/ia/CONVENCIONES.md

## Comandos
- npm run dev          # servidor local
- npm run build        # build de producción
- python scripts/validar_contenido.py

## Protocolo
- Al iniciar: /inicio-sesion. No escribas código sin mi confirmación.
- Al terminar: /cierre-sesion. Nunca cierres sin actualizar MEMORY.md.
```

### Plantilla de MEMORY.md

```markdown
# Memoria (se reescribe en cada sesión)

Actualizado: 2027-01-10 · Hito actual: H1

## Último realizado (máx. 50 palabras)
Editor CodeMirror funcionando con Pyodide en /practica. Falta la
animación de búsqueda binaria y el deploy a GitHub Pages.

## Próximo paso
Componente Svelte de la animación.

## Info clave vigente
- Pyodide se carga solo en páginas con ejercicios.
- Node 22 LTS. Usar npm, no yarn.

## Bloqueos
Ninguno.
```

### Plantilla de ERRORES.md

```markdown
# Errores y reglas para no repetirlos

## E-003 · 2027-01-12 · Pyodide cargado en todas las páginas
- Qué pasó: el sitio tardaba 8 s en abrir.
- Causa: el import de Pyodide estaba en el layout global.
- Regla: Pyodide se importa solo dentro del componente de ejercicios.
```

### Plantilla de una entrada de DECISIONES.md

```markdown
## D-002 · 2027-01-05 · Svelte para componentes interactivos
- Contexto: el autor sabe JavaScript básico.
- Opciones: React, Vue, Svelte.
- Decisión: Svelte, por su sintaxis más simple.
- Consecuencias: menos librerías listas que React.
```

## Stack y decisiones técnicas

La base es JavaScript porque da carga rápida, interactividad fluida y un ecosistema probado. Python se usa donde aporta, y Pyodide se carga solo en las páginas que lo necesitan.

| Pieza | Herramienta | Por qué |
| --- | --- | --- |
| Sitio y teoría | Astro + Starlight | Páginas en Markdown, buscador, modo oscuro y español incluidos |
| Componentes interactivos | Svelte | El framework más fácil de aprender |
| Mapa de estudio | Cytoscape.js | Grafos interactivos con zoom, filtros y estados por nodo |
| Editor de código | CodeMirror 6 | Liviano, con resaltado para varios lenguajes |
| Python en el navegador | Pyodide | Python completo, incluye NumPy, SymPy y scikit-learn |
| C y C++ | Intérprete en WebAssembly | Suficiente para aprender, sin servidor |
| Gráficos y animaciones | Plotly.js / D3 | Interactivos, con play, pausa y sliders |
| Redes neuronales | TensorFlow.js | Entrena en vivo en el navegador |
| LLM para prompting | WebLLM, Ollama local o clave propia | El usuario elige; a vos no te cuesta nada |
| Progreso | IndexedDB + exportar/importar JSON | Sin cuentas ni base de datos |
| Comentarios | Giscus | Usa GitHub Discussions, gratis |
| Hosting y deploy | GitHub Pages + GitHub Actions | Gratis para repositorios públicos |
| Scripts de contenido | Python | Valida el contenido y genera los datos del mapa |

**Decisiones que quedan para más adelante:**

- Java y otros lenguajes compilados: se suman cuando haya una opción en el navegador estable y gratuita.
- Sincronización entre dispositivos: requiere servidor, así que queda fuera mientras el presupuesto sea cero.
- Dominio propio: se compra solo si llegan donaciones (GitHub Sponsors o Cafecito).

## Plan con hitos

El plan tiene 10 hitos. Del H0 al H6 forman el MVP: una primera versión chica pero completa que ya se puede compartir. Cada hito termina con algo publicado y funcionando.

### H0. Preparación

**Objetivo:** tener las herramientas listas y saber usarlas lo justo.

- [ ] Instalar Node.js, Python, Git, VS Code y Claude Code
- [ ] Crear la cuenta y la organización `lcvtacode` en GitHub
- [ ] Hacer un tutorial corto de Git (commit, push, branch, pull request)
- [ ] Repasar lo básico de JavaScript moderno: funciones flecha, `import`, `async/await`
- [ ] Crear los archivos de contexto para el agente: `CLAUDE.md`, `AGENTS.md` y la carpeta `docs/ia/` con sus plantillas
- [ ] Crear las skills `/inicio-sesion` y `/cierre-sesion` en `.claude/skills/`
- [ ] Probar el ciclo completo: abrir una sesión, pedir una tarea mínima y cerrarla

**Skills de este hito:** instalar `skill-creator` y crear con ella `/inicio-sesion` y `/cierre-sesion`.

**Listo cuando:** subís el repositorio a GitHub desde tu compu y, al abrir Claude Code, el agente arranca resumiendo lo que dice MEMORY.md.

### H1. Prototipo para validar el stack

**Objetivo:** comprobar que todo funciona junto antes de invertir tiempo.

- [ ] Sitio Astro + Starlight con una página de teoría en Markdown
- [ ] Un editor CodeMirror que ejecuta Python con Pyodide y muestra la salida
- [ ] Una animación simple (búsqueda binaria) en un componente Svelte
- [ ] Deploy automático a `lcvtacode.github.io` con GitHub Actions

**Skills de este hito:** instalar `frontend-design` (y opcionalmente `theme-factory`) para definir la identidad visual desde el prototipo, y `webapp-testing` para comprobar el sitio antes de cada deploy.

**Listo cuando:** abrís el link desde el celular, corrés código Python y ves la animación.

### H2. Formato del contenido

**Objetivo:** definir cómo se escribe cada tema, que es la base de todo.

- [ ] Esquema YAML de un tema: id, rama, nivel, dependencias, puentes y ejercicios
- [ ] Script de Python que valida todos los temas (ids únicos, dependencias que existen, sin ciclos)
- [ ] Script que genera el JSON del mapa a partir del contenido
- [ ] 5 temas de ejemplo escritos completos
- [ ] Guía `CONTRIBUIR.md` para que otros puedan sumar temas

**Skills de este hito:** crear `/validar-contenido` y `/nuevo-tema`, y usarlas para escribir los 5 temas de ejemplo.

**Listo cuando:** agregás un tema nuevo con solo crear una carpeta, y el validador avisa si hay errores.

### H3. Mapa de estudio interactivo

**Objetivo:** el corazón de la app.

- [ ] Mapa con Cytoscape.js a partir del JSON generado
- [ ] Filtros por rama y por lenguaje
- [ ] Colores por estado: sin empezar, en curso, dominado
- [ ] Clic en un nodo: abre el tema y muestra qué conviene saber antes
- [ ] Selección de temas y armado de ruta personalizada en orden correcto
- [ ] Ruta compartible por link

**Skills de este hito:** `frontend-design` para el aspecto del mapa y `webapp-testing` para probar filtros, clics y armado de rutas.

**Listo cuando:** elegís 3 temas y la app te arma la ruta con sus requisitos previos.

### H4. Teoría, comparador y ejercicios

**Objetivo:** que se pueda estudiar y practicar de verdad.

- [ ] Página de tema con pestañas Teoría, Visualizador y Práctica
- [ ] Comparador lado a lado (Python, JavaScript, C)
- [ ] Ejercicios de 4 tipos: predecir salida, completar, encontrar el bug y traducir
- [ ] Corrección automática con casos de prueba y mensajes de error claros
- [ ] Pistas progresivas y solución al final

**Skills de este hito:** crear `/nuevo-ejercicio`; `webapp-testing` para verificar que la corrección automática marca bien aciertos y errores.

**Listo cuando:** resolvés un ejercicio, fallás un caso y la app te dice exactamente cuál.

### H5. Progreso y repaso

**Objetivo:** que la app recuerde lo que hiciste.

- [ ] Progreso guardado en IndexedDB
- [ ] Exportar e importar progreso en un archivo JSON
- [ ] Repaso espaciado de los ejercicios fallados
- [ ] Panel con temas fuertes, débiles y racha de días

**Listo cuando:** cerrás el navegador, volvés al otro día y la app te propone qué repasar.

### H6. Contenido del MVP y beta

**Objetivo:** suficiente contenido para que valga la pena usarla.

- [ ] Lenguajes: fundamentos de Python (variables, condicionales, bucles, funciones, listas)
- [ ] Algoritmos: complejidad, búsqueda binaria, ordenamiento y recursión, con animaciones
- [ ] Matemática: sistemas binario y hexadecimal, y combinatoria, con gráficos
- [ ] IA: visualizador de tokenización y guía básica de prompting
- [ ] Comentarios con Giscus en cada tema
- [ ] Beta con 5 a 10 personas y un formulario de feedback

**Skills de este hito:** `/nuevo-tema` y `/nuevo-ejercicio` para producir el contenido rápido, y `/validar-contenido` antes de cada publicación.

**Listo cuando:** al menos 5 personas completan una ruta y te dejan su opinión.

### H7. Visualizadores avanzados

**Objetivo:** las piezas más vistosas.

- [ ] Estructuras de datos manipulables: pila, cola, lista enlazada, árbol y grafo
- [ ] Ejecución paso a paso de Python, mostrando variables línea por línea
- [ ] Carrera de algoritmos de ordenamiento
- [ ] Gráfico de complejidad medida contra la teórica
- [ ] Tabla de programación dinámica que se llena en vivo

**Skills de este hito:** crear `/nuevo-visualizador` para que todas las animaciones tengan los mismos controles.

**Listo cuando:** cada rama tiene al menos un visualizador interactivo.

### H8. Laboratorio de IA

**Objetivo:** la rama IA completa, a costo cero.

- [ ] Playground de redes neuronales con TensorFlow.js
- [ ] Descenso de gradiente en una superficie 3D
- [ ] Embeddings en un mapa 2D y mapa de calor de atención (datos precalculados con Python)
- [ ] Control de temperatura y sampling
- [ ] Laboratorio de prompting con WebLLM, Ollama local o clave propia del usuario
- [ ] Desafíos de prompting con corrección automática del formato

**Listo cuando:** alguien sin conocimientos previos entrena una red y compara dos prompts.

### H9. Lanzamiento público y comunidad

**Objetivo:** abrir la app al mundo y que crezca con ayuda.

- [ ] Más lenguajes en el comparador (C++ y los que pida la comunidad)
- [ ] Modo docente: rutas para una clase y entrega de progreso exportado
- [ ] App instalable (PWA) que funciona sin internet
- [ ] Revisión de accesibilidad: contraste, teclado y lectores de pantalla
- [ ] Lanzamiento en comunidades de programación en español
- [ ] Página de donaciones (GitHub Sponsors o Cafecito)

**Skills de este hito:** crear `/revisar-accesibilidad` y pasarla por todas las páginas antes del lanzamiento.

**Listo cuando:** llega la primera contribución de contenido de alguien que no conocés.

## Formato del contenido

Cada tema es una carpeta dentro de `/content`, con un archivo YAML de datos y uno o más archivos Markdown de teoría. Así, sumar un tema no requiere tocar código.

```text
content/
  algoritmos/
    busqueda-binaria/
      tema.yaml
      teoria.md
      ejercicios/
        01-predecir-salida.yaml
        02-implementar.yaml
```

Ejemplo de `tema.yaml`:

```yaml
id: busqueda-binaria
titulo: Búsqueda binaria
rama: algoritmos
nivel: principiante
duracion_min: 30
depende_de:
  - bucles
  - listas
puentes:
  - logaritmos        # tema de la rama Matemática
lenguajes: [python, javascript, c]
visualizador: busqueda-binaria-animacion
```

Ejemplo de un ejercicio:

```yaml
id: bb-implementar
tipo: implementar      # predecir | completar | bug | traducir | implementar
lenguaje: python
enunciado: >
  Escribí busqueda_binaria(lista, objetivo) que devuelva
  el índice del objetivo, o -1 si no está.
codigo_inicial: |
  def busqueda_binaria(lista, objetivo):
      pass
pruebas:
  - entrada: [[1, 3, 5, 7, 9], 7]
    salida: 3
  - entrada: [[1, 3, 5, 7, 9], 4]
    salida: -1
pistas:
  - Mirá el elemento del medio.
  - Si es menor que el objetivo, descartá la mitad izquierda.
```

El script de validación en Python revisa que cada `id` sea único, que todo lo que aparece en `depende_de` y `puentes` exista, y que el mapa no tenga ciclos.

## Riesgos y próximos pasos

El mayor riesgo es abandonar el proyecto por su tamaño. Por eso cada hito termina con algo publicado, y el MVP se limita a pocos temas bien hechos.

| Riesgo | Cómo se mitiga |
| --- | --- |
| Proyecto demasiado grande | Un hito por vez; no se empieza el siguiente sin cerrar el anterior |
| Curva de JavaScript | Svelte, componentes difíciles armados con ayuda de IA y explicaciones en cada paso |
| Pyodide tarda en cargar | Carga diferida, solo en las páginas con ejercicios de Python, y queda en caché |
| Modelos de IA gratuitos limitados | Tres opciones para el usuario y desafíos que no dependen de un modelo grande |
| Escribir contenido lleva mucho tiempo | Formato simple, plantillas y contribuciones de la comunidad desde el H6 |
| Errores en el contenido | Validador automático y revisión por pull request |

**Próximos pasos:**

- [ ] Verificar que `lcvtacode` esté libre en GitHub y crear la organización
- [ ] Completar el H0
- [ ] Abrir una sesión con el prompt maestro y pegar el H1 como hito actual
