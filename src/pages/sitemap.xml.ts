import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { BLOG_CATEGORIES, BLOG_PAGE_SIZE } from '../core/blog/categories.js';
import { SITE_URL } from '../core/config/site.js';
import { SUPPORTED_LOCALES } from '../core/i18n/index.js';

const STATIC_LASTMOD = '2026-12-20';

export const GET: APIRoute = async () => {
  const entries = await getCollection('guides');
  const slugLastMod = new Map<string, string>();
  for (const e of entries) {
    const d = e.data.dateModified ?? e.data.lastReviewed ?? STATIC_LASTMOD;
    const prev = slugLastMod.get(e.data.slugKey);
    if (!prev || d > prev) slugLastMod.set(e.data.slugKey, d);
  }
  const slugKeys = [...slugLastMod.keys()].sort();

  const ukCount = entries.filter((e) => e.data.locale === 'uk').length;
  const totalPages = Math.max(1, Math.ceil(ukCount / BLOG_PAGE_SIZE));
  const paginatedRoutes = Array.from({ length: Math.max(0, totalPages - 1) }, (_, i) => `/guides/page/${i + 2}/`);
  const categoryRoutes = BLOG_CATEGORIES.map((c) => `/guides/category/${c.slug}/`);

  const staticRoutes = [
    '/',
    '/guides/',
    ...paginatedRoutes,
    ...categoryRoutes,
    '/privacy/',
    '/about/',
    '/print-pack/',
  ];
  const allRoutes: Array<{ suffix: string; lastmod: string }> = [
    ...staticRoutes.map((suffix) => ({ suffix, lastmod: STATIC_LASTMOD })),
    ...slugKeys.map((slug) => ({
      suffix: `/guides/${slug}/`,
      lastmod: slugLastMod.get(slug) ?? STATIC_LASTMOD,
    })),
  ];

  const urls: string[] = [];
  for (const { suffix, lastmod } of allRoutes) {
    for (const lang of SUPPORTED_LOCALES) {
      const loc = `${SITE_URL}/${lang}${suffix}`;
      const alternates = SUPPORTED_LOCALES.map(
        (altLang) =>
          `    <xhtml:link rel="alternate" hreflang="${altLang}" href="${SITE_URL}/${altLang}${suffix}" />`,
      ).join('\n');
      urls.push(
        `  <url>\n    <loc>${loc}</loc>\n    <lastmod>${lastmod}</lastmod>\n${alternates}\n    <xhtml:link rel="alternate" hreflang="x-default" href="${SITE_URL}/uk${suffix}" />\n  </url>`,
      );
    }
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls.join('\n')}
</urlset>
`;

  return new Response(xml, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
};
