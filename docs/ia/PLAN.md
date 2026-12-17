# Plan con hitos

Del H0 al H6 forman el MVP. Cada hito termina con algo publicado y
funcionando. El agente tilda; el autor aprueba. El hito actual se marca
con 👉.

## ✅ H0. Preparación (cerrado 2026-12-17)
**Objetivo:** tener las herramientas listas y saber usarlas lo justo.

- [x] Instalar Node.js, Python, Git, VS Code y Claude Code
- [x] Crear la cuenta y la organización `lcvtacode` en GitHub
- [x] ~~Hacer un tutorial corto de Git~~ (salteado por decisión del autor; se aprende sobre la marcha con ramas y PR desde H1)
- [x] ~~Repasar lo básico de JavaScript moderno~~ (salteado por decisión del autor; se explica sobre la marcha en H1)
- [x] Crear los archivos de contexto: `CLAUDE.md`, `AGENTS.md` y `docs/ia/`
- [x] Crear las skills `/inicio-sesion` y `/cierre-sesion` en `.claude/skills/`
- [x] Probar el ciclo completo: abrir una sesión, pedir una tarea mínima y cerrarla

**Listo cuando:** subís el repositorio a GitHub desde tu compu y, al abrir
Claude Code, el agente arranca resumiendo lo que dice MEMORY.md.

## 👉 H1. Prototipo para validar el stack
**Objetivo:** comprobar que todo funciona junto antes de invertir tiempo.

- [ ] Sitio Astro + Starlight con una página de teoría en Markdown
- [ ] Un editor CodeMirror que ejecuta Python con Pyodide y muestra la salida
- [ ] Una animación simple (búsqueda binaria) en un componente Svelte
- [ ] Deploy automático a `lcvtacode.github.io` con GitHub Actions

**Skills:** `frontend-design` (y opcional `theme-factory`), `webapp-testing`.
**Listo cuando:** abrís el link desde el celular, corrés código Python y ves la animación.

## H2. Formato del contenido
**Objetivo:** definir cómo se escribe cada tema, que es la base de todo.

- [ ] Esquema YAML de un tema: id, rama, nivel, dependencias, puentes y ejercicios
- [ ] Script de Python que valida todos los temas (ids únicos, dependencias que existen, sin ciclos)
- [ ] Script que genera el JSON del mapa a partir del contenido
- [ ] 5 temas de ejemplo escritos completos
- [ ] Guía `CONTRIBUIR.md` para que otros puedan sumar temas

**Skills:** crear `/validar-contenido` y `/nuevo-tema`.
**Listo cuando:** agregás un tema nuevo con solo crear una carpeta, y el validador avisa si hay errores.

## H3. Mapa de estudio interactivo
**Objetivo:** el corazón de la app.

- [ ] Mapa con Cytoscape.js a partir del JSON generado
- [ ] Filtros por rama y por lenguaje
- [ ] Colores por estado: sin empezar, en curso, dominado
- [ ] Clic en un nodo: abre el tema y muestra qué conviene saber antes
- [ ] Selección de temas y armado de ruta personalizada en orden correcto
- [ ] Ruta compartible por link

**Skills:** `frontend-design`, `webapp-testing`.
**Listo cuando:** elegís 3 temas y la app te arma la ruta con sus requisitos previos.

## H4. Teoría, comparador y ejercicios
**Objetivo:** que se pueda estudiar y practicar de verdad.

- [ ] Página de tema con pestañas Teoría, Visualizador y Práctica
- [ ] Comparador lado a lado (Python, JavaScript, C)
- [ ] Ejercicios de 4 tipos: predecir salida, completar, encontrar el bug y traducir
- [ ] Corrección automática con casos de prueba y mensajes de error claros
- [ ] Pistas progresivas y solución al final

**Skills:** crear `/nuevo-ejercicio`; `webapp-testing`.
**Listo cuando:** resolvés un ejercicio, fallás un caso y la app te dice exactamente cuál.

## H5. Progreso y repaso
**Objetivo:** que la app recuerde lo que hiciste.

- [ ] Progreso guardado en IndexedDB
- [ ] Exportar e importar progreso en un archivo JSON
- [ ] Repaso espaciado de los ejercicios fallados
- [ ] Panel con temas fuertes, débiles y racha de días

**Listo cuando:** cerrás el navegador, volvés al otro día y la app te propone qué repasar.

## H6. Contenido del MVP y beta
**Objetivo:** suficiente contenido para que valga la pena usarla.

- [ ] Lenguajes: fundamentos de Python (variables, condicionales, bucles, funciones, listas)
- [ ] Algoritmos: complejidad, búsqueda binaria, ordenamiento y recursión, con animaciones
- [ ] Matemática: sistemas binario y hexadecimal, y combinatoria, con gráficos
- [ ] IA: visualizador de tokenización y guía básica de prompting
- [ ] Comentarios con Giscus en cada tema
- [ ] Beta con 5 a 10 personas y un formulario de feedback

**Skills:** `/nuevo-tema`, `/nuevo-ejercicio`, `/validar-contenido`.
**Listo cuando:** al menos 5 personas completan una ruta y te dejan su opinión.

## H7. Visualizadores avanzados
**Objetivo:** las piezas más vistosas.

- [ ] Estructuras de datos manipulables: pila, cola, lista enlazada, árbol y grafo
- [ ] Ejecución paso a paso de Python, mostrando variables línea por línea
- [ ] Carrera de algoritmos de ordenamiento
- [ ] Gráfico de complejidad medida contra la teórica
- [ ] Tabla de programación dinámica que se llena en vivo

**Skills:** crear `/nuevo-visualizador`.
**Listo cuando:** cada rama tiene al menos un visualizador interactivo.

## H8. Laboratorio de IA
**Objetivo:** la rama IA completa, a costo cero.

- [ ] Playground de redes neuronales con TensorFlow.js
- [ ] Descenso de gradiente en una superficie 3D
- [ ] Embeddings en un mapa 2D y mapa de calor de atención (datos precalculados con Python)
- [ ] Control de temperatura y sampling
- [ ] Laboratorio de prompting con WebLLM, Ollama local o clave propia del usuario
- [ ] Desafíos de prompting con corrección automática del formato

**Listo cuando:** alguien sin conocimientos previos entrena una red y compara dos prompts.

## H9. Lanzamiento público y comunidad
**Objetivo:** abrir la app al mundo y que crezca con ayuda.

- [ ] Más lenguajes en el comparador (C++ y los que pida la comunidad)
- [ ] Modo docente: rutas para una clase y entrega de progreso exportado
- [ ] App instalable (PWA) que funciona sin internet
- [ ] Revisión de accesibilidad: contraste, teclado y lectores de pantalla
- [ ] Lanzamiento en comunidades de programación en español
- [ ] Página de donaciones (GitHub Sponsors o Cafecito)

**Skills:** crear `/revisar-accesibilidad`.
**Listo cuando:** llega la primera contribución de contenido de alguien que no conocés.
