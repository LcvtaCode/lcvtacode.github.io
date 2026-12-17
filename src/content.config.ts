// Colecciones de contenido.
// - docs: páginas de Starlight (inicio y mapa) en src/content/docs/.
// - temas, teorias, comparaciones y ejercicios: la fuente única de cada tema en content/ (D-020).
//   No llevan esquema de Astro: el contenido ya lo revisa scripts/validar_contenido.py,
//   que corre antes de dev y build (D-016).
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { docsLoader } from '@astrojs/starlight/loaders';
import { docsSchema } from '@astrojs/starlight/schema';
import { temaDeRuta } from './lib/temas.js';

// Los tres usan el id del tema (nombre de su carpeta) para poder cruzarlos.
const porTema = ({ entry }: { entry: string }) => temaDeRuta(entry);

export const collections = {
  docs: defineCollection({ loader: docsLoader(), schema: docsSchema() }),
  temas: defineCollection({
    loader: glob({ base: './content', pattern: '*/*/tema.yaml', generateId: porTema }),
  }),
  teorias: defineCollection({
    loader: glob({ base: './content', pattern: '*/*/teoria.md', generateId: porTema }),
  }),
  comparaciones: defineCollection({
    loader: glob({ base: './content', pattern: '*/*/comparacion.yaml', generateId: porTema }),
  }),
  ejercicios: defineCollection({
    // Id del ejercicio: el de su YAML (únicos en todo el contenido, lo revisa el validador).
    loader: glob({
      base: './content',
      pattern: '*/*/ejercicios/*.yaml',
      generateId: ({ entry, data }) => `${temaDeRuta(entry)}/${String(data.id)}`,
    }),
  }),
};
