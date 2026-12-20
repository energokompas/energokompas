import { getCollection } from 'astro:content';
import type { APIRoute } from 'astro';
import { SUPPORTED_LOCALES } from '../../core/i18n/index.js';
import type { Locale } from '../../core/state/schema.js';

export function getStaticPaths() {
  return SUPPORTED_LOCALES.map((lang) => ({ params: { lang } }));
}

export const GET: APIRoute = async ({ params }) => {
  const lang = params.lang as Locale;
  const allGuides = await getCollection('guides', (entry) => entry.data.locale === lang);
  const guides = allGuides
    .sort((a, b) => a.data.order - b.data.order)
    .map((entry) => ({
      slugKey: entry.data.slugKey,
      href: `/${lang}/guides/${entry.data.slugKey}/`,
      title: entry.data.title,
      description: entry.data.description,
      ...(entry.data.diagramSvg ? { diagramSvg: entry.data.diagramSvg } : {}),
    }));

  return new Response(JSON.stringify(guides), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
};
