import { useEffect, useState } from 'react';
import {
  countCachedGuides,
  GUIDES_CACHED_EVENT,
  loadGuidesMeta,
  warmAllOfflineGuides,
} from './offlineGuides.js';
import { useApp, type GuideCardMeta } from './stateContext.js';

export function GuidesTab() {
  const { dict } = useApp();
  const [guides, setGuides] = useState<readonly GuideCardMeta[]>([]);
  const [cacheState, setCacheState] = useState<'idle' | 'saving' | 'done'>('idle');
  const [cachedCount, setCachedCount] = useState(0);

  useEffect(() => {
    let cancelled = false;
    void loadGuidesMeta(dict.locale).then(async (list) => {
      if (cancelled) return;
      setGuides(list);
      const count = await countCachedGuides(list);
      if (!cancelled && count > 0) {
        setCachedCount(count);
        if (count >= list.length) setCacheState('done');
      }
    });
    const onCached = (ev: Event) => {
      const detail = (ev as CustomEvent<{ locale: string; savedArticles: number; total: number }>).detail;
      if (detail?.locale === dict.locale) {
        setCachedCount(detail.savedArticles);
        setCacheState('done');
      }
    };
    window.addEventListener(GUIDES_CACHED_EVENT, onCached);
    return () => {
      cancelled = true;
      window.removeEventListener(GUIDES_CACHED_EVENT, onCached);
    };
  }, [dict.locale]);

  const handleSaveAllOffline = async () => {
    setCacheState('saving');
    setCachedCount(0);
    try {
      const saved = await warmAllOfflineGuides(dict.locale, guides, (count) => {
        setCachedCount(count);
      });
      setCachedCount(saved);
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
          <h2 id="guides-offline-strip-heading" className="text-base font-bold sm:text-lg">
            {dict.guidesOfflineStripTitle}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void handleSaveAllOffline()}
            disabled={cacheState === 'saving'}
            className="btn-secondary text-xs sm:text-sm"
          >
            {cacheState === 'saving'
              ? `${dict.guidesSavingOffline} (${cachedCount}/${guides.length || 30})`
              : cacheState === 'done'
                ? `${dict.guidesSavedOffline} (${cachedCount}/${guides.length})`
                : dict.guidesSaveOfflineBtn}
          </button>

          <a href={`/${dict.locale}/guides/`} className="btn-primary text-xs sm:text-sm">
            {dict.guidesAllCta} →
          </a>
        </div>
      </div>

      {featured.length > 0 && (
        <ul className="grid gap-2 sm:grid-cols-3">
          {featured.map((guide) => (
            <li key={guide.slugKey} className="min-w-0">
              <a
                href={guide.href}
                className="flex min-h-[48px] items-center justify-between gap-2 rounded-xl bg-[var(--bg-elevated)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] no-underline transition-colors hover:text-[var(--accent-primary)]"
              >
                <span className="line-clamp-2 leading-snug">{guide.title}</span>
                <span aria-hidden="true" className="shrink-0 font-bold text-[var(--accent-primary)]">
                  →
                </span>
              </a>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
