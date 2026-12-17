# Convenciones

## Idioma
- Contenido, documentación y comentarios en español.
- Nombres de variables y funciones: español cuando sea natural
  (`buscarTema`, `rutaPersonalizada`); se aceptan términos técnicos en
  inglés de uso común (`id`, `slug`, `props`).

## Nombres
- Carpetas y archivos de contenido: `kebab-case` sin tildes (`busqueda-binaria`).
- Componentes Svelte: `PascalCase.svelte` (`EditorCodigo.svelte`).
- TypeScript/JavaScript: `camelCase` para variables y funciones.
- Python: `snake_case` (PEP 8).
- Ids de temas: iguales al nombre de su carpeta.

## Código
- Simple antes que ingenioso. TypeScript sin tipos avanzados innecesarios.
- Comentarios en español en las partes no obvias.
- Formato: 2 espacios en JS/TS/Svelte/YAML, 4 en Python.

## Commits
Formato: `tipo: descripción corta en presente`
- Tipos: `feat`, `fix`, `docs`, `contenido`, `estilo`, `refactor`, `test`, `chore`.
- Ejemplo: `contenido: agrega tema búsqueda binaria`.

## Ramas
- `main` siempre publicable.
- Trabajo nuevo en ramas `h1-prototipo`, `tema-busqueda-binaria`, etc.
