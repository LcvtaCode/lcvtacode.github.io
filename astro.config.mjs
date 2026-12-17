// Configuración de Astro + Starlight para LcvtaCode.
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import svelte from '@astrojs/svelte';
import { existsSync, readFileSync } from 'node:fs';
import { sidebarDeTemas } from './src/lib/temas.js';

// El menú de temas sale del mapa que genera Python antes de dev y build (D-016, D-020).
// Si todavía no existe (por ejemplo, al correr `astro` directo), el menú queda sin temas.
const rutaMapa = new URL('./src/generated/mapa.json', import.meta.url);
const mapa = existsSync(rutaMapa) ? JSON.parse(readFileSync(rutaMapa, 'utf8')) : { ramas: [], temas: [] };

export default defineConfig({
  // Dirección pública del sitio (GitHub Pages de la organización).
  // Como el repo se llama lcvtacode.github.io, el sitio va en la raíz y no hace falta `base`.
  site: 'https://lcvtacode.github.io',
  // Direcciones viejas que siguen funcionando (D-020).
  redirects: {
    '/teoria/busqueda-binaria/': '/temas/busqueda-binaria/',
  },
  integrations: [
    starlight({
      title: 'LcvtaCode',
      description: 'Estudiá programación, algoritmos, matemática e IA gratis y en español.',
      // Sitio en un solo idioma: español, sin prefijo /es/ en las URLs.
      defaultLocale: 'root',
      locales: {
        root: { label: 'Español', lang: 'es' },
      },
      social: [
        { icon: 'github', label: 'GitHub', href: 'https://github.com/LcvtaCode/lcvtacode.github.io' },
      ],
      // Menú lateral: el mapa (H3) y los temas de content/, por rama y en orden de estudio.
      sidebar: [
        { label: 'Mapa de estudio', link: '/mapa/' },
        { label: 'Mi progreso', link: '/progreso/' },
        ...sidebarDeTemas(mapa),
      ],
    }),
    // Componentes interactivos (editor, visualizadores) en Svelte (D-002).
    svelte(),
  ],
});
