import { useEffect, useState } from 'react';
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
      // Ensure locale index + guides-meta.json are cached for cold offline switching
      const metaUrl = `/${dict.locale}/guides-meta.json`;
      try {
        const metaResp = await fetch(metaUrl, { credentials: 'same-origin' });
        if (metaResp.ok) {
          await guidesCache.put(metaUrl, metaResp.clone());
        }
      } catch {
        // Ignore if already offline
      }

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
        [`/${dict.locale}/`, `/${dict.locale}/privacy/`, `/${dict.locale}/about/`].map(
          async (staticUrl) => {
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
          },
        ),
      );
      setCachedCount(savedArticles);
      setCacheState('done');
    } catch {
      setCacheState('idle');
    }
  };

  return (
    <div className="space-y-6">
      <header className="space-y-1.5">
        <h1 className="m-0 text-2xl font-extrabold tracking-tight sm:text-3xl">
          {dict.guidesTitle}
        </h1>
        <p className="m-0 text-base leading-relaxed text-muted">{dict.guidesSubtitle}</p>
      </header>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={handleSaveAllOffline}
          disabled={cacheState === 'saving' || guides.length === 0}
          className="btn-primary text-sm"
        >
          <svg className="h-5 w-5" aria-hidden="true">
            <use href="#ic-book" />
          </svg>
          <span>
            {cacheState === 'saving'
              ? `${dict.guidesSavingOffline} (${cachedCount}/${guides.length})`
              : dict.guidesSaveOfflineBtn}
          </span>
        </button>

        {cacheState === 'done' && (
          <span role="status" aria-live="polite" className="status-pill-ok text-xs sm:text-sm">
            ✓ {dict.guidesSavedOffline} ({cachedCount}/{guides.length})
          </span>
        )}
      </div>

      <div className="grid gap-4">
        {guides.map((guide, idx) => (
          <article key={guide.slugKey} className="surface-card space-y-3 p-5 sm:p-6">
            <div className="flex items-start gap-3">
              <span className="step-badge" aria-hidden="true">
                {idx + 1}
              </span>
              <div className="space-y-1.5">
                <h2 className="m-0 text-lg font-bold leading-snug sm:text-xl">{guide.title}</h2>
                <p className="m-0 text-sm leading-relaxed text-muted">{guide.description}</p>
              </div>
            </div>
            <div className="pl-11">
              <a href={guide.href} className="btn-secondary text-sm">
                <span>{dict.guidesOpenCta} →</span>
              </a>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
