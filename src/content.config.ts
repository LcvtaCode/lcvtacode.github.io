// Colecciones de contenido. Starlight lee las páginas de src/content/docs/.
// En H2 se decide si la teoría pasa a la carpeta content/ de la raíz.
import { defineCollection } from 'astro:content';
import { docsLoader } from '@astrojs/starlight/loaders';
import { docsSchema } from '@astrojs/starlight/schema';

export const collections = {
  docs: defineCollection({ loader: docsLoader(), schema: docsSchema() }),
};
