import fs from 'node:fs';
import path from 'node:path';
import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { MAINTAINER_NAME, SITE_URL } from '../../../core/config/site.js';
import { getDictionary } from '../../../core/i18n/index.js';
import type { Locale } from '../../../core/state/schema.js';

export async function getStaticPaths() {
  const entries = await getCollection('guides');
  return entries.map((entry) => ({
    params: { lang: entry.data.locale, slug: entry.data.slugKey },
    props: { entry },
  }));
}

function stripFrontmatter(raw: string): string {
  const match = raw.match(/^---\r?\n[\s\S]*?\r?\n---\r?\n([\s\S]*)$/);
  return (match?.[1] ?? raw).trim();
}

export const GET: APIRoute = async ({ props }) => {
  const { entry } = props as Awaited<ReturnType<typeof getStaticPaths>>[number]['props'];
  const lang = entry.data.locale as Locale;
  const dict = getDictionary(lang);
  const mdPath = path.join(process.cwd(), 'src', 'content', 'guides', lang, `${entry.data.slugKey}.md`);
  const raw = fs.readFileSync(mdPath, 'utf8');
  const body = stripFrontmatter(raw);

  const canonicalUrl = `${SITE_URL}/${lang}/guides/${entry.data.slugKey}/`;
  const calcUrl = `${SITE_URL}/${lang}/${entry.data.calculatorHashPreset}`;
  const faqBlock =
    entry.data.faq && entry.data.faq.length > 0
      ? `\n\n## FAQ\n\n${entry.data.faq.map((q) => `### ${q.q}\n${q.a}`).join('\n\n')}`
      : '';
  const sourcesBlock = entry.data.sources.map((s) => `- [${s.label}](${s.url})`).join('\n');

  const doc = `# ${entry.data.title}

> ${entry.data.description}

- **Canonical URL:** ${canonicalUrl}
- **Interactive Calculator Preset:** ${calcUrl}
- **License / Status:** Apache-2.0 (AS IS) · ${MAINTAINER_NAME} · Zero Telemetry

## ${dict.guidesSafetyHeading}

${entry.data.safetyNotice}

---

${body}${faqBlock}

## ${dict.guidesSourcesTitle}

${sourcesBlock}
`;

  return new Response(doc, {
    headers: { 'Content-Type': 'text/markdown; charset=utf-8' },
  });
};
