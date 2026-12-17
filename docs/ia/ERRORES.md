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
