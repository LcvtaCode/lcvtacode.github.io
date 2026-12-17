// Pistas y solución de los ejercicios de un tema, en /temas/<id>/ayuda.json (D-023).
// Van aparte del HTML de la página: Ejercicio.svelte las pide la primera vez que
// alguien toca "Ver una pista" o "Ver la solución".
import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';

export async function getStaticPaths() {
  const temas = await getCollection('temas');
  return temas.map((tema) => ({ params: { id: tema.id } }));
}

export const GET: APIRoute = async ({ params }) => {
  const ejercicios = (await getCollection('ejercicios')).filter((e) => e.id.startsWith(`${params.id}/`));
  const ayuda = Object.fromEntries(
    ejercicios.map((e) => [e.data.id, { pistas: e.data.pistas ?? [], solucion: e.data.solucion ?? '' }]),
  );
  return new Response(JSON.stringify(ayuda), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
};
