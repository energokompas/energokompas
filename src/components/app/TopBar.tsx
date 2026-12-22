import { useEffect, useRef, useState } from 'react';
import type { Locale } from '../../core/state/index.js';
import { isTariffExpired } from '../../core/tariffs/index.js';
import { useApp } from './stateContext.js';

const SUPPORTED_LOCALES: readonly Locale[] = ['uk', 'ru', 'en'];
const LOCALE_NATIVE_LABELS: Record<Locale, string> = {
  uk: 'Українська',
  ru: 'Русский',
  en: 'English',
};

interface TopBarProps {
  readonly swNeedRefresh: boolean;
  readonly onUpdateApp: (() => Promise<void>) | null;
  readonly onCheckSwUpdate: (() => void) | null;
}

export function TopBar({ swNeedRefresh, onUpdateApp, onCheckSwUpdate }: TopBarProps) {
  const { state, dispatch, dict, todayIso } = useApp();
  const [isOffline, setIsOffline] = useState(false);
  const [cachedLocales, setCachedLocales] = useState<Record<Locale, boolean>>({
    uk: true,
    ru: true,
    en: true,
  });
  const [langOpen, setLangOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const langWrapRef = useRef<HTMLDivElement | null>(null);

  const tariffExpired = isTariffExpired(todayIso);
  const needsUpdate = swNeedRefresh || tariffExpired;

  useEffect(() => {
    const sync = () => setIsOffline(!window.navigator.onLine);
    sync();
    window.addEventListener('online', sync);
    window.addEventListener('offline', sync);
    return () => {
      window.removeEventListener('online', sync);
      window.removeEventListener('offline', sync);
    };
  }, []);

  useEffect(() => {
    if (!isOffline || typeof window === 'undefined' || !('caches' in window)) {
      setCachedLocales({ uk: true, ru: true, en: true });
      return;
    }
    let cancelled = false;
    void Promise.all([
      window.caches.match('/ru/').then((r) => Boolean(r)),
      window.caches.match('/en/').then((r) => Boolean(r)),
    ])
      .then(([hasRu, hasEn]) => {
        if (!cancelled) {
          setCachedLocales({ uk: true, ru: hasRu, en: hasEn });
        }
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [isOffline, langOpen, mobileMenuOpen]);

  // Close popovers/drawers on Escape or outside click
  useEffect(() => {
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') {
        setLangOpen(false);
        setMobileMenuOpen(false);
      }
    };
    const onPointerDown = (ev: MouseEvent) => {
      if (langWrapRef.current && !langWrapRef.current.contains(ev.target as Node)) {
        setLangOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('mousedown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('mousedown', onPointerDown);
    };
  }, []);

  const toggleTheme = () => {
    dispatch({
      type: 'SET_THEME',
      theme: state.theme === 'oled-dark' ? 'high-contrast-light' : 'oled-dark',
    });
  };

  const nextThemeLabel = state.theme === 'oled-dark' ? dict.themeLight : dict.themeDark;

  const handleStatusAction = () => {
    setLangOpen(false);
    setMobileMenuOpen(false);
    if (swNeedRefresh && onUpdateApp) {
      void onUpdateApp();
      return;
    }
    if (!isOffline && onCheckSwUpdate) {
      onCheckSwUpdate();
    }
    dispatch({ type: 'SET_TAB', tab: 'tariffs' });
    document.getElementById('main-content')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleJumpToFooterSettings = () => {
    setMobileMenuOpen(false);
    window.dispatchEvent(new CustomEvent('ek:open-footer-settings'));
    window.requestAnimationFrame(() => {
      document.getElementById('footer-settings-btn-slot')?.scrollIntoView({ behavior: 'smooth' });
    });
  };

  const updateFullReason = swNeedRefresh
    ? `${dict.pwaUpdateReady} (${dict.pwaUpdateReload})`
    : dict.tariffExpiredAlert;

  return (
    <>
      <header className="chrome-bar px-2 sm:px-4">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-1 sm:gap-2">
          {/* Left: Compact Brand Lockup + Unified Smart Status Slot */}
          <div className="flex min-w-0 items-center gap-1 sm:gap-2">
            <a
              href={`/${dict.locale}/`}
              className={`tap-target inline-flex min-w-0 items-center font-bold tracking-tight text-[var(--text-primary)] no-underline sm:gap-2 ${needsUpdate ? 'gap-1' : 'gap-1 sm:gap-1.5'}`}
            >
              <span
                className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-primary)] text-[var(--accent-on-primary)] sm:h-7 sm:w-7"
              >
                <svg className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true">
                  <use href="#ic-bolt" />
                </svg>
              </span>
              <span
                className={`truncate font-bold tracking-tight sm:text-base sm:font-extrabold ${needsUpdate ? 'text-[11.5px] min-[390px]:text-[12px]' : 'text-[12px] min-[390px]:text-[13px]'}`}
              >
                {dict.siteName}
              </span>
            </a>

            {needsUpdate ? (
              <>
                <button
                  type="button"
                  onClick={handleStatusAction}
                  title={updateFullReason}
                  className="header-status-btn"
                >
                  <span className="status-pill-update">
                    <span className="status-dot-stale" aria-hidden="true" />
                    <span className="sm:hidden">{dict.headerUpdateShort}</span>
                    <span className="hidden sm:inline">
                      {swNeedRefresh ? dict.headerUpdateBadge : dict.headerStaleBadge}
                    </span>
                  </span>
                  <span className="sr-only"> — {updateFullReason}</span>
                </button>
                {isOffline && (
                  <span role="status" aria-live="polite" className="sr-only">
                    {dict.offlineBadge}
                  </span>
                )}
              </>
            ) : isOffline ? (
              <span role="status" aria-live="polite" className="status-pill-warn shrink-0">
                {dict.offlineBadge}
              </span>
            ) : (
              <span
                role="status"
                aria-live="polite"
                title={dict.onlineBadge}
                className="inline-flex items-center sm:px-1"
              >
                <span className="status-dot-online" aria-hidden="true" />
                <span className="sr-only">{dict.onlineBadge}</span>
              </span>
            )}
          </div>

          {/* Center: Unified Top-Level Navigation (>= 768px), active marker ONLY on current page */}
          <nav aria-label={dict.siteName} className="hidden items-center gap-1.5 md:flex">
            <a href={`/${dict.locale}/`} aria-current="page" className="header-nav-link header-nav-link-active">
              {dict.navCalculator}
            </a>
            <a href={`/${dict.locale}/guides/`} className="header-nav-link">
              <svg className="h-4 w-4 shrink-0 opacity-80" aria-hidden="true">
                <use href="#ic-book" />
              </svg>
              <span>{dict.navGuidesShort}</span>
            </a>
            <a href={`/${dict.locale}/print-pack/`} className="header-nav-link">
              {dict.navPrintPack}
            </a>
          </nav>

          {/* Right: Clean Controls (Desktop: Lang Dropdown + A+ + 1-Button Theme; Mobile: Theme + Burger) */}
          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
            {/* Desktop Language Dropdown (>= 768px) */}
            <div ref={langWrapRef} className="relative hidden md:block">
              <button
                type="button"
                onClick={() => setLangOpen((o) => !o)}
                aria-haspopup="true"
                aria-expanded={langOpen}
                aria-label={`${dict.langLabel}: ${dict.locale.toUpperCase()}`}
                className="header-icon-btn"
              >
                <svg className="h-4 w-4 text-muted" aria-hidden="true">
                  <use href="#ic-globe" />
                </svg>
                <span className="uppercase">{dict.locale}</span>
                <span className="text-[11px] text-muted" aria-hidden="true">
                  ▾
                </span>
              </button>

              {langOpen && (
                <nav aria-label={dict.langLabel} className="header-popover">
                  {SUPPORTED_LOCALES.map((loc) => {
                    const active = loc === dict.locale;
                    const available = !isOffline || active || cachedLocales[loc];
                    if (!available) {
                      return (
                        <span
                          key={loc}
                          aria-disabled="true"
                          className="header-popover-item cursor-not-allowed opacity-55"
                        >
                          <span>{LOCALE_NATIVE_LABELS[loc]}</span>
                          <span className="text-[10px] text-muted">{dict.offlineLangUnavailable}</span>
                        </span>
                      );
                    }
                    return (
                      <a
                        key={loc}
                        href={`/${loc}/`}
                        hrefLang={loc}
                        aria-current={active ? 'page' : undefined}
                        className={
                          active
                            ? 'header-popover-item header-popover-item-active'
                            : 'header-popover-item'
                        }
                      >
                        <span>{LOCALE_NATIVE_LABELS[loc]}</span>
                        <span className="text-xs uppercase opacity-80">{loc}</span>
                      </a>
                    );
                  })}
                </nav>
              )}
            </div>

            {/* Desktop Font Scale Toggle A+ (>= 640px; mobile keeps compact A+ near tabs) */}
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
                  ? 'utility-pill-btn utility-pill-btn-active hidden font-extrabold sm:inline-flex'
                  : 'utility-pill-btn hidden font-extrabold sm:inline-flex'
              }
            >
              A+
            </button>

            {/* Theme Toggle with Icon + Desktop Text Label (48x48px on mobile, labeled on >=640px) */}
            <button
              type="button"
              onClick={toggleTheme}
              aria-pressed={state.theme === 'oled-dark'}
              aria-label={nextThemeLabel}
              title={nextThemeLabel}
              className="header-icon-btn px-0 sm:px-3"
            >
              {state.theme === 'oled-dark' ? (
                <svg className="h-5 w-5 shrink-0" aria-hidden="true">
                  <use href="#ic-sun" />
                </svg>
              ) : (
                <svg className="h-5 w-5 shrink-0" aria-hidden="true">
                  <use href="#ic-moon" />
                </svg>
              )}
              <span className="hidden text-xs font-semibold sm:inline">{nextThemeLabel}</span>
            </button>

            {/* Mobile Burger Menu Button (< 768px, 48x48px) */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((o) => !o)}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-nav-drawer"
              aria-label={mobileMenuOpen ? dict.menuCloseLabel : dict.menuOpenLabel}
              className="header-icon-btn px-0 md:hidden"
            >
              <svg className="h-5 w-5" aria-hidden="true">
                <use href={mobileMenuOpen ? '#ic-close' : '#ic-menu'} />
              </svg>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Burger Menu Drawer (< 768px) — Navigation + Languages + Page Links */}
      {mobileMenuOpen && (
        <section
          id="mobile-nav-drawer"
          aria-label={dict.menuOpenLabel}
          className="border-b-2 border-[var(--accent-primary)] bg-[var(--bg-surface)] px-4 py-4 md:hidden"
        >
          <div className="space-y-3">
            <div className="space-y-1.5">
              <div className="text-xs font-bold uppercase tracking-wider text-muted">
                {dict.langLabel}
              </div>
              <nav aria-label={dict.langLabel} className="grid grid-cols-3 gap-1.5">
                {SUPPORTED_LOCALES.map((loc) => {
                  const active = loc === dict.locale;
                  const available = !isOffline || active || cachedLocales[loc];
                  if (!available) {
                    return (
                      <span
                        key={loc}
                        aria-disabled="true"
                        className="segmented-item surface-elevated cursor-not-allowed flex-col py-1 text-[11px] opacity-55"
                      >
                        <span>{LOCALE_NATIVE_LABELS[loc]}</span>
                        <span className="text-[9px] leading-tight text-muted">
                          {dict.offlineLangUnavailable}
                        </span>
                      </span>
                    );
                  }
                  return (
                    <a
                      key={loc}
                      href={`/${loc}/`}
                      hrefLang={loc}
                      aria-current={active ? 'page' : undefined}
                      className={
                        active
                          ? 'segmented-item segmented-item-active text-xs'
                          : 'segmented-item surface-elevated text-xs'
                      }
                    >
                      {LOCALE_NATIVE_LABELS[loc]}
                    </a>
                  );
                })}
              </nav>
            </div>

            <div className="flex flex-wrap gap-2 border-t border-[var(--border-hairline)] pt-3 text-sm">
              <a href={`/${dict.locale}/guides/`} className="btn-secondary w-full justify-start text-xs">
                <svg className="h-4 w-4 shrink-0 opacity-80" aria-hidden="true">
                  <use href="#ic-book" />
                </svg>
                <span>{dict.navGuidesShort}</span>
              </a>
              <a href={`/${dict.locale}/print-pack/`} className="btn-secondary w-full text-xs">
                {dict.navPrintPack}
              </a>
              <a href={`/${dict.locale}/about/`} className="btn-secondary flex-1 text-xs">
                {dict.navAbout}
              </a>
              <a href={`/${dict.locale}/privacy/`} className="btn-secondary flex-1 text-xs">
                {dict.navPrivacy}
              </a>
              <button
                type="button"
                onClick={handleJumpToFooterSettings}
                className="btn-secondary w-full text-xs"
              >
                <svg className="h-4 w-4 shrink-0" aria-hidden="true">
                  <use href="#ic-settings" />
                </svg>
                <span>{dict.settingsOpen}</span>
              </button>
            </div>
          </div>
        </section>
      )}
    </>
  );
}
