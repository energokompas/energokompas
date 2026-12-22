import { getCollection } from 'astro:content';
import type { APIRoute } from 'astro';
import { categorySlugForCluster } from '../../core/blog/categories.js';
import { getDictionary, SUPPORTED_LOCALES } from '../../core/i18n/index.js';
import { ogClusterForGuide, type OgCluster } from '../../core/seo/ogCluster.js';
import type { Locale } from '../../core/state/schema.js';

export function getStaticPaths() {
  return SUPPORTED_LOCALES.map((lang) => ({ params: { lang } }));
}

function clusterTitleForLocale(dict: ReturnType<typeof getDictionary>, cluster: OgCluster): string {
  switch (cluster) {
    case 'osbb':
      return dict.clusterOsbb;
    case 'boiler':
      return dict.clusterBoiler;
    case 'water':
      return dict.clusterWater;
    case 'tariff':
      return dict.clusterTariff;
    case '60plus':
      return dict.cluster60plus;
    case 'generator':
      return dict.clusterGenerator;
    case 'solar':
      return dict.clusterSolar;
  }
}

export const GET: APIRoute = async ({ params }) => {
  const lang = params.lang as Locale;
  const dict = getDictionary(lang);
  const allGuides = await getCollection('guides', (entry) => entry.data.locale === lang);
  const guides = allGuides
    .sort((a, b) => a.data.order - b.data.order)
    .map((entry) => {
      const cluster = ogClusterForGuide(entry.data.slugKey);
      return {
        slugKey: entry.data.slugKey,
        href: `/${lang}/guides/${entry.data.slugKey}/`,
        title: entry.data.title,
        description: entry.data.description,
        cluster,
        categorySlug: categorySlugForCluster(cluster),
        clusterTitle: clusterTitleForLocale(dict, cluster),
        calculatorHref: `/${lang}/${entry.data.calculatorHashPreset}`,
        lastReviewed: entry.data.dateModified ?? entry.data.lastReviewed ?? '2026-12-20',
        ...(entry.data.diagramSvg ? { diagramSvg: entry.data.diagramSvg } : {}),
      };
    });

  return new Response(JSON.stringify(guides), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
};
