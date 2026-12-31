import { BLOG_CATEGORIES, BLOG_PAGE_SIZE } from '../../core/blog/categories.js';
import { CACHE_NAMES } from '../../core/config/caches.js';
import type { Locale } from '../../core/state/index.js';
import type { GuideCardMeta } from './stateContext.js';

const GUIDES_META_CACHE = new Map<string, readonly GuideCardMeta[]>();
export const GUIDES_CACHED_EVENT = 'ek:guides-cached';

export async function loadGuidesMeta(locale: Locale): Promise<readonly GuideCardMeta[]> {
  const existing = GUIDES_META_CACHE.get(locale);
  if (existing) return existing;
  try {
    const resp = await fetch(`/${locale}/guides-meta.json`, { credentials: 'same-origin' });
    const list = resp.ok ? ((await resp.json()) as GuideCardMeta[]) : [];
    const safe = Array.isArray(list) ? list : [];
    GUIDES_META_CACHE.set(locale, safe);
    return safe;
  } catch {
    return [];
  }
}

export async function countCachedGuides(
  guides: readonly GuideCardMeta[],
): Promise<number> {
  if (typeof window === 'undefined' || !('caches' in window) || guides.length === 0) return 0;
  try {
    const cache = await window.caches.open(CACHE_NAMES.guides);
    const hits = await Promise.all(guides.map((g) => cache.match(g.href)));
    return hits.filter(Boolean).length;
  } catch {
    return 0;
  }
}

export async function warmAllOfflineGuides(
  locale: Locale,
  guidesInput?: readonly GuideCardMeta[],
  onProgress?: (savedCount: number) => void,
): Promise<number> {
  if (typeof window === 'undefined' || !('caches' in window)) return 0;
  const guides = guidesInput && guidesInput.length > 0 ? guidesInput : await loadGuidesMeta(locale);

  if ('storage' in navigator && typeof navigator.storage.persist === 'function') {
    void navigator.storage.persist().catch(() => undefined);
  }
  const [guidesCache, svgCache, staticCache] = await Promise.all([
    window.caches.open(CACHE_NAMES.guides),
    window.caches.open(CACHE_NAMES.guidesSvg),
    window.caches.open(CACHE_NAMES.staticPages),
  ]);
  const totalPages = Math.max(1, Math.ceil(guides.length / BLOG_PAGE_SIZE));
  const paginatedUrls = Array.from(
    { length: Math.max(0, totalPages - 1) },
    (_, i) => `/${locale}/guides/page/${i + 2}/`,
  );
  const cssHrefs = new Set<string>();

  await Promise.all(
    [
      `/${locale}/guides-meta.json`,
      `/${locale}/guides/`,
      '/guides-search.js',
      ...paginatedUrls,
      ...BLOG_CATEGORIES.map((c) => `/${locale}/guides/category/${c.slug}/`),
    ].map(async (url) => {
      try {
        const resp = await fetch(url, { credentials: 'same-origin' });
        if (resp.ok) {
          if (url === `/${locale}/guides/`) {
            const htmlText = await resp.clone().text();
            for (const m of htmlText.matchAll(/href=["'](\/_astro\/[^"']+\.css)["']/g)) {
              if (m[1]) cssHrefs.add(m[1]);
            }
          }
          await guidesCache.put(url, resp.clone());
        }
      } catch {
        // Ignore when offline
      }
    }),
  );

  await Promise.all(
    [...cssHrefs].map(async (cssUrl) => {
      try {
        const cssResp = await fetch(cssUrl, { credentials: 'same-origin' });
        if (cssResp.ok) {
          await guidesCache.put(cssUrl, cssResp.clone());
        }
      } catch {
        // Ignore CSS warm errors
      }
    }),
  );

  let savedArticles = 0;
  const BATCH_SIZE = 5;
  for (let i = 0; i < guides.length; i += BATCH_SIZE) {
    const batch = guides.slice(i, i + BATCH_SIZE);
    await Promise.all(
      batch.map(async (g) => {
        try {
          const resp = await fetch(g.href, { credentials: 'same-origin' });
          if (resp.ok) {
            await guidesCache.put(g.href, resp.clone());
            savedArticles++;
          }
          if (g.diagramSvg) {
            const svgResp = await fetch(g.diagramSvg, { credentials: 'same-origin' });
            if (svgResp.ok) {
              await svgCache.put(g.diagramSvg, svgResp.clone());
            }
          }
        } catch {
          // Continue remaining articles if partial/offline
        }
      }),
    );
    onProgress?.(savedArticles);
  }

  await Promise.all(
    [
      `/${locale}/`,
      `/${locale}/privacy/`,
      `/${locale}/about/`,
      `/${locale}/print-pack/`,
    ].map(async (staticUrl) => {
      try {
        const staticResp = await fetch(staticUrl, { credentials: 'same-origin' });
        if (staticResp.ok) {
          const targetCache =
            staticUrl === `/${locale}/`
              ? await window.caches.open(CACHE_NAMES.locales)
              : staticCache;
          await targetCache.put(staticUrl, staticResp.clone());
        }
      } catch {
        // Ignore optional static page errors
      }
    }),
  );

  window.dispatchEvent(
    new CustomEvent(GUIDES_CACHED_EVENT, { detail: { locale, savedArticles, total: guides.length } }),
  );
  return savedArticles;
}
