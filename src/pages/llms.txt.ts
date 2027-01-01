import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { BLOG_CATEGORIES } from '../core/blog/categories.js';
import { APP_VERSION, MAINTAINER_NAME, SITE_URL } from '../core/config/site.js';

export const GET: APIRoute = async () => {
  const guides = await getCollection('guides', (e) => e.data.locale === 'uk');
  const sorted = guides.sort((a, b) => a.data.order - b.data.order);

  const guideLines = sorted
    .map(
      (g) =>
        `- [${g.data.title}](${SITE_URL}/uk/guides/${g.data.slugKey}/) ([Markdown](${SITE_URL}/uk/guides/${g.data.slugKey}.md)): ${g.data.description}`,
    )
    .join('\n');

  const categoryLines = BLOG_CATEGORIES.map(
    (c) => `- [${c.slug}](${SITE_URL}/uk/guides/category/${c.slug}/)`,
  ).join('\n');

  const body = `# Домашній енергокомпас (Home Energy Compass)

> 100% client-side, offline-first static PWA & evergreen educational simulator (v${APP_VERSION}, Apache-2.0, AS IS) for residents of Ukraine. Zero backend, zero telemetry, zero ads, zero OPSEC/geo data. Maintainer: ${MAINTAINER_NAME} (Spain / EU) · Repository: https://github.com/energokompas/energokompas

## Interactive Simulator (Offline App Shell)
- [Ukrainian (Primary)](${SITE_URL}/uk/)
- [Russian](${SITE_URL}/ru/)
- [English](${SITE_URL}/en/)
- Key hash presets (scrubbed immediately via history.replaceState): \`#preset=xpon-12v-dc\`, \`#preset=cable-pd-check\`, \`#preset=tariff-night-recharge\`, \`#preset=room-cooling\`, \`#preset=solar-erb\`, \`#preset=family-60plus-care\`, \`#preset=boiler-ups\`, \`#preset=power-return-5m\`, \`#preset=hydroaccumulator\`, \`#preset=e10-storage\`, \`#preset=osbb-share\`, \`#preset=osbb-gen\`, \`#preset=solid-fuel-ups\`, \`#preset=tco-compare\`, \`#preset=house-credit-673\`, \`#preset=boiler-window\`, \`#preset=window-schedule\`, \`#preset=septic-backup\`, \`#preset=station-vs-inverter\`, \`#preset=fda-fridge\`, \`#preset=water-kmu-261\`, \`#preset=lifepo4-winter\`, \`#preset=svitlodim-2026\`, \`#preset=voltage-relay-return\`, \`#preset=summer-akb-storage\`, \`#preset=cooking-wh-budget\`, \`#preset=high-floor-water\`, \`#preset=no-gas-prep\`, \`#preset=tariff-post-apr2027\`, \`#preset=summer-heat-blackout\`

## Printable A4 Volunteer & Family Emergency Pack (0 KB JS)
- [Ukrainian A4 Print Pack](${SITE_URL}/uk/print-pack/)
- [Russian A4 Print Pack](${SITE_URL}/ru/print-pack/)
- [English A4 Print Pack](${SITE_URL}/en/print-pack/)

## Evergreen Educational Guides Hub (0 KB JS articles; symmetric Markdown mirrors at /{uk,ru,en}/guides/{slug}.md)
- [Ukrainian Guides Index](${SITE_URL}/uk/guides/)
- [Russian Guides Index](${SITE_URL}/ru/guides/)
- [English Guides Index](${SITE_URL}/en/guides/)

### Topic Categories (/uk/guides/category/{slug}/)
${categoryLines}

### Articles (${sorted.length} guides x 3 locales = ${sorted.length * 3} HTML + ${sorted.length * 3} .md)
${guideLines}

## Legal, Safety & Security (0 KB JS)
- [Privacy Notice (Art. 13 GDPR)](${SITE_URL}/uk/privacy/)
- [About & Methodology](${SITE_URL}/uk/about/)
- [RFC 9116 security.txt](${SITE_URL}/.well-known/security.txt)
`;

  return new Response(body, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
