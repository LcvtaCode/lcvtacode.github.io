// Configuración de Astro + Starlight para LcvtaCode.
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import svelte from '@astrojs/svelte';

export default defineConfig({
  // Dirección pública del sitio (GitHub Pages de la organización).
  // Como el repo se llama lcvtacode.github.io, el sitio va en la raíz y no hace falta `base`.
  site: 'https://lcvtacode.github.io',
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
      // Menú lateral: el mapa (H3) y la sección generada a partir de la carpeta de teoría.
      sidebar: [
        { label: 'Mapa de estudio', link: '/mapa/' },
        { label: 'Teoría', items: [{ autogenerate: { directory: 'teoria' } }] },
      ],
    }),
    // Componentes interactivos (editor, visualizadores) en Svelte (D-002).
    svelte(),
  ],
});
