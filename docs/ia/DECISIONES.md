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

## Pendientes (para más adelante)
- Java y otros compilados: cuando haya opción estable y gratuita en el navegador.
- Sincronización entre dispositivos: requiere servidor, fuera mientras el presupuesto sea cero.
- Dominio propio: solo si llegan donaciones.
