import {
  Component,
  Suspense,
  lazy,
  useEffect,
  useRef,
  useState,
  type ErrorInfo,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import { CACHE_NAMES } from '../../core/config/caches.js';
import type { AppDict } from '../../core/i18n/types.js';
import type { ActiveTab } from '../../core/state/index.js';
import { encodeSnapshotHash } from '../../core/state/index.js';
import { AlertBanner } from './AlertBanner.js';
import { BottleneckStrip } from './BottleneckStrip.js';
import { EnergyTab } from './EnergyTab.js';
import { detectInAppWebView } from './inAppWebView.js';
import {
  countCachedGuides,
  GUIDES_CACHED_EVENT,
  loadGuidesMeta,
  warmAllOfflineGuides,
} from './offlineGuides.js';
import { AppProvider, useApp } from './stateContext.js';
import { TopBar } from './TopBar.js';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const IOS_ITP_DISMISSED_KEY = 'energokompas:ios-itp-dismissed:v1';

class TabErrorBoundary extends Component<
  { readonly title: string; readonly retryLabel: string; readonly children: ReactNode },
  { readonly hasError: boolean }
> {
  override state = { hasError: false };

  static getDerivedStateFromError(): { readonly hasError: boolean } {
    return { hasError: true };
  }

  override componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Handled via fallback UI
  }

  override render() {
    if (this.state.hasError) {
      return (
        <div role="alert" className="surface-card space-y-3 p-5">
          <p className="text-sm font-semibold">{this.props.title}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="btn-secondary text-sm"
          >
            {this.props.retryLabel}
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

const TariffsTab = lazy(() => import('./TariffsTab.js').then((m) => ({ default: m.TariffsTab })));
const ResourcesTab = lazy(() =>
  import('./ResourcesTab.js').then((m) => ({ default: m.ResourcesTab })),
);
const GuidesTab = lazy(() => import('./GuidesTab.js').then((m) => ({ default: m.GuidesTab })));
const QuickSetupWizard = lazy(() =>
  import('./QuickSetupWizard.js').then((m) => ({ default: m.QuickSetupWizard })),
);
const EmergencyCardDialog = lazy(() =>
  import('./EmergencyCardDialog.js').then((m) => ({ default: m.EmergencyCardDialog })),
);
const FooterSettings = lazy(() =>
  import('./FooterSettings.js').then((m) => ({ default: m.FooterSettings })),
);

interface AppShellProps {
  readonly dict: AppDict;
}

function AppShellInner() {
  const {
    state,
    dispatch,
    dict,
    presetApplied,
    canUndoPreset,
    undoPreset,
    flushStorageNow,
    lastPresetId,
    storageWriteWarn,
    showQuickWizard,
    requestOpenOsbb,
  } = useApp();
  const [swNeedRefresh, setSwNeedRefresh] = useState(false);
  const [swReady, setSwReady] = useState(false);
  const [updateSwFn, setUpdateSwFn] = useState<(() => Promise<void>) | null>(null);
  const [checkSwUpdateFn, setCheckSwUpdateFn] = useState<(() => void) | null>(null);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [shieldGuidesCached, setShieldGuidesCached] = useState(0);
  const [shieldGuidesTotal, setShieldGuidesTotal] = useState(43);
  const [shieldSaving, setShieldSaving] = useState(false);
  const [showIosItpBanner, setShowIosItpBanner] = useState(false);
  const [showInAppBanner, setShowInAppBanner] = useState(false);
  const [bannerSnapCopied, setBannerSnapCopied] = useState(false);
  const [emergencyCardOpen, setEmergencyCardOpen] = useState(false);
  const emergencyCloseRestoreRef = useRef<HTMLElement | null>(null);
  const [activeScenario, setActiveScenario] = useState<'apt' | 'house' | 'parents' | 'osbb'>('apt');

  useEffect(() => {
    if (lastPresetId === 'family-60plus-care') setActiveScenario('parents');
    else if (
      lastPresetId === 'osbb-share' ||
      lastPresetId === 'osbb-gen' ||
      lastPresetId === 'svitlodim-2026'
    ) {
      setActiveScenario('osbb');
    } else if (
      lastPresetId === 'solid-fuel-ups' ||
      lastPresetId === 'septic-backup' ||
      lastPresetId === 'house-credit-673'
    ) {
      setActiveScenario('house');
    } else if (presetApplied && state.uiMode === 'simple' && state.fontScale === 'lg') {
      setActiveScenario('parents');
    }
  }, [lastPresetId, presetApplied, state.uiMode, state.fontScale]);

  const openEmergencyCard = () => {
    if (typeof document !== 'undefined' && document.activeElement instanceof HTMLElement) {
      emergencyCloseRestoreRef.current = document.activeElement;
    }
    setEmergencyCardOpen(true);
  };

  const closeEmergencyCard = () => {
    setEmergencyCardOpen(false);
    emergencyCloseRestoreRef.current?.focus();
    emergencyCloseRestoreRef.current = null;
  };

  // Detect iOS Safari outside standalone PWA mode (7-day ITP eviction warning) & Vite chunk preload errors
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onPreloadError = (ev: Event) => {
      if (!window.navigator.onLine) {
        return;
      }
      try {
        const key = 'energokompas:preload-reload-ts';
        const now = Date.now();
        const prev = Number(window.sessionStorage.getItem(key) || '0');
        if (Number.isFinite(prev) && now - prev < 30_000) {
          return;
        }
        window.sessionStorage.setItem(key, String(now));
      } catch {
        // Ignore sessionStorage SecurityError
      }
      ev.preventDefault();
      window.location.reload();
    };
    window.addEventListener('vite:preloadError', onPreloadError);

    try {
      const dismissed = window.localStorage.getItem(IOS_ITP_DISMISSED_KEY) === '1';
      const ua = window.navigator.userAgent || '';
      const isIos =
        /iPad|iPhone|iPod/.test(ua) ||
        (ua.includes('Macintosh') && window.navigator.maxTouchPoints > 1);
      const isStandalone =
        window.matchMedia?.('(display-mode: standalone)').matches ||
        (window.navigator as { standalone?: boolean }).standalone === true;
      if (!dismissed && isIos && !isStandalone) {
        setShowIosItpBanner(true);
      }
    } catch {
      // Ignore storage/navigator errors
    }

    if (detectInAppWebView()) {
      setShowInAppBanner(true);
    }

    const onInstallPrompt = (ev: Event) => {
      ev.preventDefault();
      setInstallPrompt(ev as BeforeInstallPromptEvent);
    };
    const onAppInstalled = () => setInstallPrompt(null);
    window.addEventListener('beforeinstallprompt', onInstallPrompt);
    window.addEventListener('appinstalled', onAppInstalled);

    return () => {
      window.removeEventListener('vite:preloadError', onPreloadError);
      window.removeEventListener('beforeinstallprompt', onInstallPrompt);
      window.removeEventListener('appinstalled', onAppInstalled);
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    void loadGuidesMeta(dict.locale).then(async (list) => {
      if (cancelled) return;
      if (list.length > 0) setShieldGuidesTotal(list.length);
      const count = await countCachedGuides(list);
      if (!cancelled) setShieldGuidesCached(count);
    });
    const onCached = (ev: Event) => {
      const detail = (ev as CustomEvent<{ locale: string; savedArticles: number; total: number }>).detail;
      if (detail?.locale === dict.locale) {
        setShieldGuidesCached(detail.savedArticles);
        if (detail.total > 0) setShieldGuidesTotal(detail.total);
      }
    };
    window.addEventListener(GUIDES_CACHED_EVENT, onCached);
    return () => {
      cancelled = true;
      window.removeEventListener(GUIDES_CACHED_EVENT, onCached);
    };
  }, [dict.locale]);

  const handleShieldSaveGuides = async () => {
    setShieldSaving(true);
    try {
      const saved = await warmAllOfflineGuides(dict.locale, undefined, (c) =>
        setShieldGuidesCached(c),
      );
      setShieldGuidesCached(saved);
    } finally {
      setShieldSaving(false);
    }
  };

  // Register Workbox Service Worker strictly inside App Shell (registerType: 'prompt')
  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
    let active = true;

    const handleControllerChange = () => {
      flushStorageNow();
      window.location.reload();
    };

    navigator.serviceWorker
      .register('/sw.js', { scope: '/' })
      .then((reg) => {
        if (!active) return;

        // Warm secondary tabs and OSBB hub (+ active non-default locale shell) into CacheFirst/SWR caches cleanly after SW controls client
        void navigator.serviceWorker.ready.then(() => {
          if (active) setSwReady(true);
          if (!active || !window.navigator.onLine) return;
          void import('./EnergyEngineerSections.js').catch(() => {});
          void import('./TariffsTab.js').catch(() => {});
          void import('./ResourcesTab.js').catch(() => {});
          void import('./GuidesTab.js').catch(() => {});
          void import('./EmergencyCardDialog.js').catch(() => {});
          void import('./FooterSettings.js').catch(() => {});
          void import('../osbb/OsbbToolsHub.js').catch(() => {});
          if (dict.locale === 'ru') void import('../../core/i18n/osbb/ru.js').catch(() => {});
          else if (dict.locale === 'en') void import('../../core/i18n/osbb/en.js').catch(() => {});
          else void import('../../core/i18n/osbb/uk.js').catch(() => {});

          const win = window as Window & {
            requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
          };

          if (/^\/(ru|en)\/$/.test(window.location.pathname) && 'caches' in window) {
            const locPath = window.location.pathname;
            const warmLocaleCaches = async () => {
              try {
                const [locCache, guidesCache, staticCache] = await Promise.all([
                  window.caches.open(CACHE_NAMES.locales),
                  window.caches.open(CACHE_NAMES.guides),
                  window.caches.open(CACHE_NAMES.staticPages),
                ]);
                const pairs: readonly [string, Cache][] = [
                  [locPath, locCache],
                  [`${locPath}guides-meta.json`, guidesCache],
                  [`${locPath}privacy/`, staticCache],
                  [`${locPath}about/`, staticCache],
                ];
                await Promise.all(
                  pairs.map(async ([url, targetCache]) => {
                    const resp = await fetch(url, { credentials: 'same-origin' });
                    if (resp.ok) await targetCache.put(url, resp);
                  }),
                );
              } catch {
                // Ignore offline cache warm errors
              }
            };
            if (typeof win.requestIdleCallback === 'function') {
              win.requestIdleCallback(() => void warmLocaleCaches(), { timeout: 600 });
            } else {
              window.setTimeout(() => void warmLocaleCaches(), 200);
            }
          }
        });

        setCheckSwUpdateFn(() => () => {
          void reg.update().catch(() => {
            // Ignore offline update check failures
          });
        });

        const wireWaiting = (worker: ServiceWorker) => {
          setUpdateSwFn(() => async () => {
            flushStorageNow();
            navigator.serviceWorker.addEventListener('controllerchange', handleControllerChange, {
              once: true,
            });
            worker.postMessage({ type: 'SKIP_WAITING' });
          });
          setSwNeedRefresh(true);
        };

        if (reg.waiting) {
          wireWaiting(reg.waiting);
        }

        reg.addEventListener('updatefound', () => {
          const installing = reg.installing;
          if (!installing) return;
          installing.addEventListener('statechange', () => {
            if (
              active &&
              installing.state === 'installed' &&
              navigator.serviceWorker.controller
            ) {
              wireWaiting(installing);
            }
          });
        });
      })
      .catch(() => {
        // Ignore registration errors in restricted contexts
      });

    return () => {
      active = false;
    };
  }, []);

  const currentTab: ActiveTab = state.activeTab === 'guides' ? 'energy' : state.activeTab;

  const tabs: ReadonlyArray<{ readonly id: ActiveTab; readonly label: string; readonly icon: string }> = [
    { id: 'energy', label: dict.tabEnergy, icon: '#ic-bolt' },
    { id: 'tariffs', label: dict.tabTariffs, icon: '#ic-tariff' },
    { id: 'resources', label: dict.tabResources, icon: '#ic-water' },
  ];

  const handleTabKeyDown = (ev: KeyboardEvent<HTMLButtonElement>, idx: number) => {
    let nextIdx: number | null = null;
    if (ev.key === 'ArrowRight') nextIdx = (idx + 1) % tabs.length;
    else if (ev.key === 'ArrowLeft') nextIdx = (idx - 1 + tabs.length) % tabs.length;
    else if (ev.key === 'Home') nextIdx = 0;
    else if (ev.key === 'End') nextIdx = tabs.length - 1;

    if (nextIdx !== null) {
      ev.preventDefault();
      const target = tabs[nextIdx];
      if (target) {
        dispatch({ type: 'SET_TAB', tab: target.id });
        document.getElementById(`tab-${target.id}`)?.focus();
      }
    }
  };

  return (
    <div className="flex flex-1 flex-col">
      <div id="ek-app-content" className="flex flex-1 flex-col">
        <div className="sm:sticky sm:top-0 sm:z-40">
          <TopBar
            swNeedRefresh={swNeedRefresh}
            onUpdateApp={updateSwFn}
            onCheckSwUpdate={checkSwUpdateFn}
          />
        </div>
        <div className="sticky top-0 z-30 md:top-16 lg:hidden">
          <BottleneckStrip />
        </div>

        <main id="main-content" className="mx-auto w-full max-w-6xl flex-1 space-y-3 px-3 py-3 sm:space-y-5 sm:px-4 sm:py-5">
          {showIosItpBanner && (
            <AlertBanner tier="warn" badge={dict.alertBadgeWarn} title={dict.iosItpTitle}>
              <div className="space-y-2.5">
                <p className="leading-relaxed">{dict.iosItpBody}</p>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const url = `${window.location.origin}/${dict.locale}/${encodeSnapshotHash(state)}`;
                      void navigator.clipboard
                        ?.writeText(url)
                        .then(() => {
                          setBannerSnapCopied(true);
                          window.setTimeout(() => setBannerSnapCopied(false), 3000);
                        })
                        .catch(() => {});
                    }}
                    className="btn-secondary shrink-0 px-3 text-xs"
                    aria-live="polite"
                  >
                    {bannerSnapCopied ? dict.familyProfileCopied : dict.copySnapshotSafariBtn}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowIosItpBanner(false);
                      try {
                        window.localStorage.setItem(IOS_ITP_DISMISSED_KEY, '1');
                      } catch {
                        // Ignore storage errors
                      }
                    }}
                    className="btn-secondary shrink-0 px-3 text-xs"
                  >
                    {dict.iosItpDismiss}
                  </button>
                </div>
              </div>
            </AlertBanner>
          )}

          {showInAppBanner && (
            <AlertBanner tier="info" badge={dict.alertBadgeInfo} title={dict.inAppBrowserTitle}>
              <div className="space-y-2.5">
                <p className="leading-relaxed">{dict.inAppBrowserBody}</p>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const url = `${window.location.origin}/${dict.locale}/${encodeSnapshotHash(state)}`;
                      void navigator.clipboard
                        ?.writeText(url)
                        .then(() => {
                          setBannerSnapCopied(true);
                          window.setTimeout(() => setBannerSnapCopied(false), 3000);
                        })
                        .catch(() => {});
                    }}
                    className="btn-secondary shrink-0 px-3 text-xs"
                    aria-live="polite"
                  >
                    {bannerSnapCopied ? dict.familyProfileCopied : dict.copySnapshotSafariBtn}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowInAppBanner(false)}
                    className="btn-secondary shrink-0 px-3 text-xs"
                  >
                    {dict.inAppBrowserDismiss}
                  </button>
                </div>
              </div>
            </AlertBanner>
          )}

          {storageWriteWarn && (
            <AlertBanner tier="warn" badge={dict.alertBadgeWarn} title={dict.alertBadgeWarn}>
              <p className="leading-relaxed">{dict.storageQuotaWarn}</p>
            </AlertBanner>
          )}

          {presetApplied && (
            <div
              role="status"
              aria-live="polite"
              className="fixed inset-x-3 bottom-3 z-40 mx-auto flex max-w-md items-center justify-between gap-3 rounded-xl border border-[var(--ok-text)] bg-[var(--bg-surface)] px-4 py-2.5 text-sm font-semibold shadow-lg"
            >
              <span>{dict.presetAppliedToast}</span>
              {canUndoPreset && (
                <button
                  type="button"
                  onClick={undoPreset}
                  className="btn-secondary min-h-[40px] shrink-0 px-3 text-xs font-bold"
                >
                  {dict.presetUndoBtn}
                </button>
              )}
            </div>
          )}

          {emergencyCardOpen && (
            <Suspense fallback={null}>
              <EmergencyCardDialog onClose={closeEmergencyCard} />
            </Suspense>
          )}
          <>
              {showQuickWizard && (
                <Suspense fallback={null}>
                  <QuickSetupWizard onSelectScenario={setActiveScenario} />
                </Suspense>
              )}

              {/* Compact Top Offline Shield: App readiness + Guides count + PWA Install */}
              <div className="surface-elevated flex flex-wrap items-center justify-between gap-2 rounded-xl px-3 py-1.5 text-xs">
                <div className="flex flex-wrap items-center gap-2 font-semibold text-muted">
                  <span className="inline-flex items-center gap-1.5 text-[var(--text-primary)]">
                    <span
                      className={swReady ? 'status-dot-online' : 'status-dot-stale'}
                      aria-hidden="true"
                    />
                    <span>{dict.offlineShieldAppReady}</span>
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">
                    {dict.offlineShieldGuidesStatus
                      .replace('{cached}', String(shieldGuidesCached))
                      .replace('{total}', String(shieldGuidesTotal))}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {shieldGuidesCached < shieldGuidesTotal && (
                    <button
                      type="button"
                      disabled={shieldSaving}
                      onClick={() => void handleShieldSaveGuides()}
                      className="btn-secondary min-h-[48px] px-3 py-1.5 text-xs font-semibold"
                    >
                      {shieldSaving ? dict.guidesSavingOffline : dict.offlineShieldDownloadBtn}
                    </button>
                  )}
                  {installPrompt && (
                    <button
                      type="button"
                      onClick={() => {
                        void installPrompt.prompt().then(() => setInstallPrompt(null)).catch(() => {});
                      }}
                      className="btn-primary min-h-[48px] px-3 py-1.5 text-xs font-semibold"
                    >
                      {dict.offlineShieldInstallBtn}
                    </button>
                  )}
                </div>
              </div>

              {/* v5.4 Decluttered Tabs + Mode Toggle + Emergency Card (A+ lives solely in TopBar) */}
              <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
                <nav
                  role="tablist"
                  aria-label={dict.siteName}
                  className="primary-tablist flex-1"
                >
                  {tabs.map((tab, idx) => {
                    const active = currentTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        id={`tab-${tab.id}`}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        aria-controls={`panel-${tab.id}`}
                        tabIndex={active ? 0 : -1}
                        onClick={() => dispatch({ type: 'SET_TAB', tab: tab.id })}
                        onKeyDown={(ev) => handleTabKeyDown(ev, idx)}
                        className={
                          active
                            ? 'primary-tab-item primary-tab-item-active'
                            : 'primary-tab-item'
                        }
                      >
                        <svg className="h-4 w-4 shrink-0 sm:h-5 sm:w-5" aria-hidden="true">
                          <use href={tab.icon} />
                        </svg>
                        <span className="truncate">{tab.label}</span>
                      </button>
                    );
                  })}
                </nav>

                <div className="flex flex-wrap items-center justify-between gap-2 lg:shrink-0">
                  <div
                    className="segmented-shell inline-grid grid-cols-2"
                    role="group"
                    aria-label={dict.uiModeGroupLabel}
                  >
                    <button
                      type="button"
                      aria-pressed={state.uiMode === 'simple'}
                      onClick={() => dispatch({ type: 'SET_UI_MODE', uiMode: 'simple' })}
                      className={
                        state.uiMode === 'simple'
                          ? 'segmented-item segmented-item-active px-2.5 text-xs sm:px-3 sm:text-sm'
                          : 'segmented-item px-2.5 text-xs sm:px-3 sm:text-sm'
                      }
                    >
                      {dict.uiModeSimpleBtn}
                    </button>
                    <button
                      type="button"
                      aria-pressed={state.uiMode === 'expert'}
                      onClick={() => dispatch({ type: 'SET_UI_MODE', uiMode: 'expert' })}
                      className={
                        state.uiMode === 'expert'
                          ? 'segmented-item segmented-item-active px-2.5 text-xs sm:px-3 sm:text-sm'
                          : 'segmented-item px-2.5 text-xs sm:px-3 sm:text-sm'
                      }
                    >
                      {dict.uiModeExpertBtn}
                    </button>
                  </div>

                  <button
                    type="button"
                    aria-haspopup="dialog"
                    aria-expanded={emergencyCardOpen}
                    onClick={() => (emergencyCardOpen ? closeEmergencyCard() : openEmergencyCard())}
                    className={
                      emergencyCardOpen
                        ? 'utility-pill-btn utility-pill-btn-active px-3'
                        : 'utility-pill-btn px-3'
                    }
                  >
                    {dict.emergencyCardOpenBtn}
                  </button>
                </div>
              </div>

              {/* Compact 4-Profile Scenario Bar */}
              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4 lg:flex lg:items-center lg:gap-1.5" role="group" aria-label={dict.siteName}>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveScenario('apt');
                      setEmergencyCardOpen(false);
                      dispatch({ type: 'SET_UI_MODE', uiMode: 'simple' });
                      dispatch({ type: 'SET_TAB', tab: 'energy' });
                      dispatch({ type: 'SET_CHEMISTRY', chemistry: 'LiFePO4' });
                      dispatch({ type: 'PATCH_ENERGY', patch: { capacityWh: 1024, dcIdleW: 4 } });
                    }}
                    className={
                      activeScenario === 'apt' && state.activeTab === 'energy'
                        ? 'btn-chip btn-chip-scenario-active px-2 text-xs sm:px-3.5'
                        : 'btn-chip bg-[var(--bg-surface)] px-2 text-xs shadow-xs sm:px-3.5'
                    }
                  >
                    {dict.scenarioApartmentBtn}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveScenario('house');
                      setEmergencyCardOpen(false);
                      dispatch({ type: 'SET_UI_MODE', uiMode: 'simple' });
                      dispatch({ type: 'SET_TAB', tab: 'energy' });
                      dispatch({ type: 'SET_CHEMISTRY', chemistry: 'LiFePO4' });
                      dispatch({ type: 'PATCH_ENERGY', patch: { capacityWh: 5120, dcIdleW: 0, idleW: 40, acEff: 0.88 } });
                    }}
                    className={
                      activeScenario === 'house'
                        ? 'btn-chip btn-chip-scenario-active px-2 text-xs sm:px-3.5'
                        : 'btn-chip bg-[var(--bg-surface)] px-2 text-xs shadow-xs sm:px-3.5'
                    }
                  >
                    {dict.scenarioHouseBtn}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveScenario('parents');
                      setEmergencyCardOpen(false);
                      dispatch({ type: 'APPLY_PRESET', presetId: 'family-60plus-care' });
                    }}
                    className={
                      activeScenario === 'parents'
                        ? 'btn-chip btn-chip-scenario-active px-2 text-xs sm:px-3.5'
                        : 'btn-chip bg-[var(--bg-surface)] px-2 text-xs shadow-xs sm:px-3.5'
                    }
                  >
                    {dict.scenarioParents60Btn}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveScenario('osbb');
                      setEmergencyCardOpen(false);
                      requestOpenOsbb();
                    }}
                    className={
                      activeScenario === 'osbb' && state.activeTab === 'resources'
                        ? 'btn-chip btn-chip-scenario-active px-2 text-xs sm:px-3.5'
                        : 'btn-chip bg-[var(--bg-surface)] px-2 text-xs shadow-xs sm:px-3.5'
                    }
                  >
                    {dict.scenarioOsbbBtn}
                  </button>
              </div>

              <div
                id={`panel-${currentTab}`}
                role="tabpanel"
                aria-labelledby={`tab-${currentTab}`}
              >
                {currentTab === 'energy' && (
                  <EnergyTab isParentsScenario={activeScenario === 'parents'} />
                )}
                <TabErrorBoundary title={dict.lazyErrorTitle} retryLabel={dict.lazyErrorRetry}>
                  <Suspense
                    fallback={
                      <div
                        className="surface-card min-h-[120px] space-y-3 p-6 text-sm text-muted"
                        role="status"
                        aria-live="polite"
                      >
                        <div className="h-4 w-40 rounded bg-[var(--bg-elevated)]" aria-hidden="true" />
                        <div className="h-3 w-full rounded bg-[var(--bg-elevated)]" aria-hidden="true" />
                        <p className="text-xs">{dict.loadingSectionLabel}</p>
                      </div>
                    }
                  >
                    {currentTab === 'tariffs' && <TariffsTab />}
                    {currentTab === 'resources' && (
                      <ResourcesTab isHouseScenario={activeScenario === 'house'} />
                    )}
                  </Suspense>
                </TabErrorBoundary>
              </div>

              <details className="asis-disclosure">
                <summary className="asis-summary">
                  <span className="inline-flex min-w-0 items-center gap-1.5">
                    <svg
                      className="h-4 w-4 shrink-0 text-[var(--accent-primary)]"
                      aria-hidden="true"
                    >
                      <use href="#ic-shield" />
                    </svg>
                    <span className="font-semibold leading-snug text-muted">
                      {state.uiMode === 'simple' ? dict.asIsSimpleBadge : dict.asIsBadge}
                    </span>
                  </span>
                  <span className="asis-chevron" aria-hidden="true">
                    ▾
                  </span>
                </summary>
                <p className="border-t border-[var(--border-hairline)] px-3.5 py-2.5 text-xs leading-relaxed text-muted lg:max-w-3xl">
                  {dict.asIsDisclaimer}
                </p>
              </details>

              <TabErrorBoundary title={dict.lazyErrorTitle} retryLabel={dict.lazyErrorRetry}>
                <Suspense fallback={null}>
                  <GuidesTab />
                </Suspense>
              </TabErrorBoundary>
            </>
        </main>
        <Suspense fallback={null}>
          <FooterSettings />
        </Suspense>
      </div>
      <div id="ek-print-root" />
    </div>
  );
}

export function AppShell({ dict }: AppShellProps) {
  return (
    <AppProvider dict={dict}>
      <AppShellInner />
    </AppProvider>
  );
}
