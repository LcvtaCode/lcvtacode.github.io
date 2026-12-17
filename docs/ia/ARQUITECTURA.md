# Arquitectura

Estado: H0. Todavía no hay código; esta es la estructura prevista.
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
  src/                     # (H1) sitio Astro + Starlight
    components/            # componentes Svelte (editor, visualizadores, mapa)
  public/                  # archivos estáticos
  .github/workflows/       # (H1) deploy a GitHub Pages
```

## Flujo de datos (previsto)
1. El contenido se escribe en `content/` (YAML + Markdown).
2. `scripts/` lo valida y genera el JSON del mapa.
3. Astro construye páginas estáticas; los componentes Svelte se hidratan
   en el navegador.
4. El progreso del usuario vive en IndexedDB (sin servidor).
