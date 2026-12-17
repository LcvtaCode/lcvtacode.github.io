# Arquitectura

Estado: H1 cerrado (sitio Starlight, editor de Python, animación y deploy). Próximo: H2.
Se actualiza al cerrar cada hito.

## Carpetas
```text
lcvtacode/
  CLAUDE.md, AGENTS.md     # contexto para agentes de IA
  docs/ia/                 # memoria, errores, plan, decisiones, etc.
  .claude/skills/          # skills del proyecto
  content/                 # (H2) temas en Markdown + YAML, una carpeta por tema
    <rama>/<tema>/tema.yaml, teoria.md, ejercicios/*.yaml
  scripts/                 # (H2) Python: validar contenido, generar JSON del mapa
    copiar-pyodide.mjs     # (H1) copia Pyodide a public/pyodide/ antes de dev/build
  src/                     # (H1) sitio Astro + Starlight
    content/docs/          # páginas de Starlight (teoría, por ahora)
    components/            # componentes Svelte (EditorPython, AnimacionBusquedaBinaria, mapa)
    lib/                   # JS sin interfaz: python-worker.js, lógica de cada animación
  public/                  # favicon.svg, robots.txt; pyodide/ se genera y no se sube
  .github/workflows/       # deploy.yml: build y publicación en GitHub Pages
```

## Flujo de datos (previsto)
1. El contenido se escribe en `content/` (YAML + Markdown).
2. `scripts/` lo valida y genera el JSON del mapa.
3. Astro construye páginas estáticas; los componentes Svelte se hidratan
   en el navegador.
4. El progreso del usuario vive en IndexedDB (sin servidor).
