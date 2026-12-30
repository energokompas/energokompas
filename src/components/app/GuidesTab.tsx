import { useEffect, useState } from 'react';
import { BLOG_CATEGORIES, BLOG_PAGE_SIZE } from '../../core/blog/categories.js';
import { CACHE_NAMES } from '../../core/config/caches.js';
import { useApp, type GuideCardMeta } from './stateContext.js';

const GUIDES_META_CACHE = new Map<string, readonly GuideCardMeta[]>();

export function GuidesTab() {
  const { dict } = useApp();
  const [guides, setGuides] = useState<readonly GuideCardMeta[]>(
    () => GUIDES_META_CACHE.get(dict.locale) ?? [],
  );
  const [cacheState, setCacheState] = useState<'idle' | 'saving' | 'done'>('idle');
  const [cachedCount, setCachedCount] = useState(0);

  useEffect(() => {
    const existing = GUIDES_META_CACHE.get(dict.locale);
    if (existing) {
      setGuides(existing);
      return;
    }
    let cancelled = false;
    const metaUrl = `/${dict.locale}/guides-meta.json`;
    void fetch(metaUrl, { credentials: 'same-origin' })
      .then((resp) => (resp.ok ? (resp.json() as Promise<GuideCardMeta[]>) : []))
      .then((list) => {
        if (cancelled) return;
        const safe = Array.isArray(list) ? list : [];
        GUIDES_META_CACHE.set(dict.locale, safe);
        setGuides(safe);
      })
      .catch(() => {
        if (!cancelled) setGuides([]);
      });
    return () => {
      cancelled = true;
    };
  }, [dict.locale]);

  const handleSaveAllOffline = async () => {
    if (typeof window === 'undefined' || !('caches' in window)) return;
    setCacheState('saving');
    setCachedCount(0);
    try {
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
        (_, i) => `/${dict.locale}/guides/page/${i + 2}/`,
      );
      const cssHrefs = new Set<string>();
      // Ensure blog index, search script, category pages, pagination & guides-meta.json are cached for offline switching
      await Promise.all(
        [
          `/${dict.locale}/guides-meta.json`,
          `/${dict.locale}/guides/`,
          '/guides-search.js',
          ...paginatedUrls,
          ...BLOG_CATEGORIES.map((c) => `/${dict.locale}/guides/category/${c.slug}/`),
        ].map(async (url) => {
          try {
            const resp = await fetch(url, { credentials: 'same-origin' });
            if (resp.ok) {
              if (url === `/${dict.locale}/guides/`) {
                const htmlText = await resp.clone().text();
                for (const m of htmlText.matchAll(/href=["'](\/_astro\/[^"']+\.css)["']/g)) {
                  if (m[1]) cssHrefs.add(m[1]);
                }
              }
              await guidesCache.put(url, resp.clone());
            }
          } catch {
            // Ignore if already offline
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
            // Ignore CSS warm errors when offline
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
              // Continue caching remaining items if offline/partial
            }
          }),
        );
        setCachedCount(savedArticles);
      }
      await Promise.all(
        [
          `/${dict.locale}/`,
          `/${dict.locale}/privacy/`,
          `/${dict.locale}/about/`,
          `/${dict.locale}/print-pack/`,
        ].map(async (staticUrl) => {
          try {
            const staticResp = await fetch(staticUrl, { credentials: 'same-origin' });
            if (staticResp.ok) {
              const targetCache =
                staticUrl === `/${dict.locale}/`
                  ? await window.caches.open(CACHE_NAMES.locales)
                  : staticCache;
              await targetCache.put(staticUrl, staticResp.clone());
            }
          } catch {
            // Ignore optional static page errors
          }
        }),
      );
      setCachedCount(savedArticles);
      setCacheState('done');
    } catch {
      setCacheState('idle');
    }
  };

  const featured = guides.slice(0, 3);

  return (
    <section
      className="surface-card flex flex-col gap-3 p-4 sm:p-5"
      aria-labelledby="guides-offline-strip-heading"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-tint)] text-[var(--accent-primary)]"
            aria-hidden="true"
          >
            <svg className="h-4 w-4" aria-hidden="true">
              <use href="#ic-book" />
            </svg>
          </span>
          <div className="min-w-0">
            <h2 id="guides-offline-strip-heading" className="text-sm font-extrabold sm:text-base">
              {dict.guidesOfflineStripTitle}
            </h2>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleSaveAllOffline}
            disabled={cacheState === 'saving' || guides.length === 0}
            className="btn-primary px-3.5 text-xs sm:text-sm"
          >
            <span>
              {cacheState === 'saving'
                ? `${dict.guidesSavingOffline} (${cachedCount}/${guides.length})`
                : dict.guidesSaveOfflineBtn}
            </span>
          </button>
          <a href={`/${dict.locale}/guides/`} className="btn-secondary px-3.5 text-xs sm:text-sm">
            <span>{dict.guidesAllCta} →</span>
          </a>
        </div>
      </div>

      {cacheState === 'done' && (
        <div className="flex items-center">
          <span role="status" aria-live="polite" className="status-pill-ok text-xs sm:text-sm">
            {dict.guidesSavedOffline} ({cachedCount}/{guides.length})
          </span>
        </div>
      )}

      {featured.length > 0 && (
        <div className="grid gap-2 border-t border-[var(--border-hairline)] pt-3 md:grid-cols-3">
          {featured.map((guide) => (
            <a
              key={guide.slugKey}
              href={guide.href}
              className="surface-elevated tap-target flex items-center justify-between gap-2 px-3.5 py-2.5 text-xs font-semibold text-[var(--text-primary)] no-underline hover:border-[var(--accent-primary)] sm:text-sm"
            >
              <span className="line-clamp-2">{guide.title}</span>
              <span aria-hidden="true" className="shrink-0 text-[var(--accent-primary)]">
                →
              </span>
            </a>
          ))}
        </div>
      )}
    </section>
  );
}
