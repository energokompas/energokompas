import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { MAINTAINER_NAME, SITE_URL } from '../core/config/site.js';

export const GET: APIRoute = async () => {
  const guides = await getCollection('guides', (e) => e.data.locale === 'uk');
  const sorted = guides.sort((a, b) => a.data.order - b.data.order);

  const guideLines = sorted
    .map((g) => `- [${g.data.title}](${SITE_URL}/uk/guides/${g.data.slugKey}/): ${g.data.description}`)
    .join('\n');

  const body = `# Домашній енергокомпас (Home Energy Compass)

> 100% client-side, offline-first static PWA & evergreen educational simulator (Apache-2.0, AS IS) for residents of Ukraine. Zero backend, zero telemetry, zero ads, zero OPSEC/geo data. Maintainer: ${MAINTAINER_NAME} (Spain / EU).

## Interactive Simulator (App Shell)
- [Ukrainian (Primary)](${SITE_URL}/uk/)
- [Russian](${SITE_URL}/ru/)
- [English](${SITE_URL}/en/)

## Evergreen Educational Guides (0 KB JS)
${guideLines}

## Legal & Transparency (0 KB JS)
- [Privacy Notice (Art. 13 GDPR)](${SITE_URL}/uk/privacy/)
- [About & Methodology](${SITE_URL}/uk/about/)
`;

  return new Response(body, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
