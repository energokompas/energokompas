import {
  Component,
  Suspense,
  lazy,
  useEffect,
  useMemo,
  useState,
  type ErrorInfo,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import { CACHE_NAMES } from '../../core/config/caches.js';
import { calculateAutonomy } from '../../core/energy/index.js';
import type { AppDict } from '../../core/i18n/types.js';
import type { ActiveTab } from '../../core/state/index.js';
import { encodeSnapshotHash } from '../../core/state/index.js';
import { evaluateFridgeOutage } from '../../core/v2/index.js';
import { AlertBanner } from './AlertBanner.js';
import { BottleneckStrip } from './BottleneckStrip.js';
import { EnergyTab } from './EnergyTab.js';
import { FooterSettings } from './FooterSettings.js';
import { detectInAppWebView } from './inAppWebView.js';
import { AppProvider, useApp } from './stateContext.js';
import { TopBar } from './TopBar.js';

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

interface AppShellProps {
  readonly dict: AppDict;
}

function AppShellInner() {
  const { state, dispatch, dict, presetApplied, lastPresetId, storageWriteWarn, requestOpenOsbb } =
    useApp();
  const [swNeedRefresh, setSwNeedRefresh] = useState(false);
  const [updateSwFn, setUpdateSwFn] = useState<(() => Promise<void>) | null>(null);
  const [checkSwUpdateFn, setCheckSwUpdateFn] = useState<(() => void) | null>(null);
  const [showIosItpBanner, setShowIosItpBanner] = useState(false);
  const [showInAppBanner, setShowInAppBanner] = useState(false);
  const [bannerSnapCopied, setBannerSnapCopied] = useState(false);
  const [emergencyCardOpen, setEmergencyCardOpen] = useState(false);
  const [activeScenario, setActiveScenario] = useState<'apt' | 'parents' | 'osbb'>('apt');

  useEffect(() => {
    if (lastPresetId === 'family-60plus-care') setActiveScenario('parents');
    else if (lastPresetId === 'osbb-share' || lastPresetId === 'osbb-gen') setActiveScenario('osbb');
    else if (presetApplied && state.uiMode === 'simple' && state.fontScale === 'lg') {
      setActiveScenario('parents');
    }
  }, [lastPresetId, presetApplied, state.uiMode, state.fontScale]);

  const emergencySummary = useMemo(() => {
    if (!emergencyCardOpen) return null;
    const e = state.energy;
    const aut = calculateAutonomy({
      capacityWh: e.capacityWh,
      chemistry: e.chemistry,
      dod: e.dod,
      soh: e.soh,
      tempC: e.tempC,
      acEff: e.acEff,
      dcEff: e.dcEff,
      idleW: e.idleW,
      dcIdleW: e.dcIdleW,
      peukertExponent: e.peukertExponent,
      acLoadW: e.acLoadW,
      dcLoadW: e.xponLoadW,
      mode: e.coeffMode,
    });
    const fr = evaluateFridgeOutage({
      elapsedHours: state.v2.fridgeElapsedHours,
      fridgeDoorOpened: state.v2.fridgeDoorOpened,
      freezerLoad: state.v2.fridgeFreezerLoad,
      above4CHours: state.v2.fridgeAbove4CHours,
      ambientTempC: state.resources.ambientTempC,
    });
    return { aut, fr };
  }, [emergencyCardOpen, state.energy, state.v2, state.resources.ambientTempC]);

  // Detect iOS Safari outside standalone PWA mode (7-day ITP eviction warning) & Vite chunk preload errors
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onPreloadError = (ev: Event) => {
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

    return () => {
      window.removeEventListener('vite:preloadError', onPreloadError);
    };
  }, []);

  // Register Workbox Service Worker strictly inside App Shell (registerType: 'prompt')
  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
    let active = true;

    const handleControllerChange = () => {
      window.location.reload();
    };

    navigator.serviceWorker
      .register('/sw.js', { scope: '/' })
      .then((reg) => {
        if (!active) return;

        if (/^\/(ru|en)\/$/.test(window.location.pathname) && 'caches' in window && window.navigator.onLine) {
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
          const win = window as Window & {
            requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
          };
          if (typeof win.requestIdleCallback === 'function') {
            win.requestIdleCallback(() => void warmLocaleCaches(), { timeout: 2500 });
          } else {
            window.setTimeout(() => void warmLocaleCaches(), 500);
          }
        }

        setCheckSwUpdateFn(() => () => {
          void reg.update().catch(() => {
            // Ignore offline update check failures
          });
        });

        const wireWaiting = (worker: ServiceWorker) => {
          setUpdateSwFn(() => async () => {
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
        <div className="sticky top-0 z-30 sm:top-16">
          <BottleneckStrip
            rightControls={
              <>
                <button
                  type="button"
                  aria-pressed={state.fontScale === 'lg'}
                  aria-label={dict.fontScaleBtnLabel}
                  title={dict.fontScaleBtnLabel}
                  onClick={() =>
                    dispatch({
                      type: 'SET_FONT_SCALE',
                      fontScale: state.fontScale === 'lg' ? 'normal' : 'lg',
                    })
                  }
                  className={
                    state.fontScale === 'lg'
                      ? 'utility-pill-btn utility-pill-btn-active font-extrabold'
                      : 'utility-pill-btn font-extrabold'
                  }
                >
                  A+
                </button>
                <button
                  type="button"
                  aria-pressed={emergencyCardOpen}
                  onClick={() => setEmergencyCardOpen((v) => !v)}
                  className={
                    emergencyCardOpen
                      ? 'utility-pill-btn utility-pill-btn-active'
                      : 'utility-pill-btn'
                  }
                >
                  {dict.emergencyCardOpenBtn}
                </button>
              </>
            }
          />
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
            <div role="status" aria-live="polite" className="alert-ok text-sm font-semibold">
              {dict.presetAppliedBanner}
            </div>
          )}

          {emergencyCardOpen && emergencySummary ? (
            <section
              className="surface-card space-y-4 border-2 border-[var(--accent-primary)] p-5"
              aria-label={dict.emergencyCardTitle}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h1 className="text-lg font-extrabold sm:text-xl">
                  {dict.emergencyCardTitle}
                </h1>
                <button
                  type="button"
                  onClick={() => setEmergencyCardOpen(false)}
                  className="btn-primary text-xs sm:text-sm"
                >
                  {dict.emergencyCardCloseBtn}
                </button>
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="metric-hero">
                  <div className="text-xs font-semibold text-muted">{dict.acRuntimeLabel}</div>
                  <div className="text-2xl font-extrabold tabular-nums">
                    {emergencySummary.aut.ac.conservativeHours !== null
                      ? `${emergencySummary.aut.ac.conservativeHours.toFixed(1)} ${dict.bottleneckUnitHours}`
                      : '—'}
                  </div>
                </div>
                <div className="metric-hero-accent">
                  <div className="text-xs font-bold text-[var(--accent-primary)]">
                    {dict.dcRuntimeLabel}
                  </div>
                  <div className="text-2xl font-extrabold text-[var(--accent-primary)] tabular-nums">
                    {emergencySummary.aut.dc.realisticHours !== null
                      ? `${emergencySummary.aut.dc.realisticHours.toFixed(1)} ${dict.bottleneckUnitHours}`
                      : '—'}
                  </div>
                </div>
                <div className="metric-hero">
                  <div className="text-xs font-semibold text-muted">{dict.fridgeTimerTitle}</div>
                  <div className="text-2xl font-extrabold tabular-nums">
                    {emergencySummary.fr.fridgeRemainingHours.toFixed(1)} /{' '}
                    {emergencySummary.fr.fridgeLimitHours} {dict.bottleneckUnitHours}
                  </div>
                </div>
              </div>
              <div className="alert-danger space-y-1">
                <div className="text-xl font-extrabold tracking-wide tabular-nums sm:text-2xl">
                  101 · 102 · 103 · 104 · 112
                </div>
                <div className="text-xs font-semibold">1549 «СТРУМ» · {dict.powerReturnTitle}</div>
              </div>
              {state.v2.electricStoveOnly && (
                <AlertBanner tier="warn" badge={dict.alertBadgeWarn} title={dict.electricStoveTitle}>
                  <p className="text-xs leading-relaxed">{dict.electricStoveBody}</p>
                </AlertBanner>
              )}
            </section>
          ) : (
            <>
              {/* v5.0 Level 1 Workspace Row: 3 Primary Tabs + Simple/Engineer + Mobile Utility */}
              <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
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

                <div className="flex flex-wrap items-center justify-between gap-1.5 lg:shrink-0">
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

                  {/* Mobile A+ and Emergency Card (hidden on >= sm where they live in top strip) */}
                  <div className="flex items-center gap-1.5 sm:hidden">
                    <button
                      type="button"
                      aria-pressed={state.fontScale === 'lg'}
                      aria-label={dict.fontScaleBtnLabel}
                      title={dict.fontScaleBtnLabel}
                      onClick={() =>
                        dispatch({
                          type: 'SET_FONT_SCALE',
                          fontScale: state.fontScale === 'lg' ? 'normal' : 'lg',
                        })
                      }
                      className={
                        state.fontScale === 'lg'
                          ? 'utility-pill-btn utility-pill-btn-active px-2.5 font-extrabold'
                          : 'utility-pill-btn px-2.5 font-extrabold'
                      }
                    >
                      A+
                    </button>
                    <button
                      type="button"
                      aria-pressed={emergencyCardOpen}
                      onClick={() => setEmergencyCardOpen((v) => !v)}
                      className={
                        emergencyCardOpen
                          ? 'utility-pill-btn utility-pill-btn-active px-2.5'
                          : 'utility-pill-btn px-2.5'
                      }
                    >
                      {dict.emergencyCardOpenBtn}
                    </button>
                  </div>
                </div>
              </div>

              {/* v5.0 Level 2 Quiet Row: Quick Scenarios + Collapsible AS IS Notice */}
              <div className="flex flex-col gap-1.5 lg:flex-row lg:items-center lg:justify-between">
                <div className="grid grid-cols-3 gap-1.5 lg:flex lg:items-center lg:gap-1.5" role="group" aria-label={dict.siteName}>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveScenario('apt');
                      setEmergencyCardOpen(false);
                      dispatch({ type: 'SET_UI_MODE', uiMode: 'simple' });
                      dispatch({ type: 'SET_TAB', tab: 'energy' });
                      dispatch({ type: 'SET_CHEMISTRY', chemistry: 'LiFePO4' });
                      dispatch({ type: 'PATCH_ENERGY', patch: { capacityWh: 1024 } });
                    }}
                    className={
                      activeScenario === 'apt' && state.activeTab === 'energy'
                        ? 'btn-chip btn-chip-active px-2.5 text-xs sm:px-3.5'
                        : 'btn-chip bg-[var(--bg-surface)] px-2.5 text-xs shadow-xs sm:px-3.5'
                    }
                  >
                    {dict.scenarioApartmentBtn}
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
                        ? 'btn-chip btn-chip-active px-2.5 text-xs sm:px-3.5'
                        : 'btn-chip bg-[var(--bg-surface)] px-2.5 text-xs shadow-xs sm:px-3.5'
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
                        ? 'btn-chip btn-chip-active px-2.5 text-xs sm:px-3.5'
                        : 'btn-chip bg-[var(--bg-surface)] px-2.5 text-xs shadow-xs sm:px-3.5'
                    }
                  >
                    {dict.scenarioOsbbBtn}
                  </button>
                </div>

                <details className="asis-disclosure lg:shrink-0">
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
                  <p className="border-t border-[var(--border-hairline)] px-3.5 py-2.5 text-xs leading-relaxed text-muted lg:max-w-xl">
                    {dict.asIsDisclaimer}
                  </p>
                </details>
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
                    {currentTab === 'resources' && <ResourcesTab />}
                  </Suspense>
                </TabErrorBoundary>
              </div>

              <TabErrorBoundary title={dict.lazyErrorTitle} retryLabel={dict.lazyErrorRetry}>
                <Suspense fallback={null}>
                  <GuidesTab />
                </Suspense>
              </TabErrorBoundary>
            </>
          )}
        </main>
        <FooterSettings />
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
