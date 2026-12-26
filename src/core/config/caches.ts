/**
 * Single source of truth for Workbox & runtime Cache Storage names.
 * Shared across AppShell, GuidesTab, FooterSettings, privacy notice, and SW generation.
 */
export const CACHE_NAMES = {
  locales: 'energokompas-locales-v2',
  guides: 'energokompas-guides-v2',
  staticPages: 'energokompas-static-v2',
  guidesSvg: 'energokompas-svg-v2',
  tabs: 'energokompas-tabs-v2',
  osbb: 'energokompas-osbb-v2',
} as const;

export const ALL_RUNTIME_CACHE_NAMES = [
  CACHE_NAMES.guides,
  CACHE_NAMES.guidesSvg,
  CACHE_NAMES.staticPages,
  CACHE_NAMES.locales,
  CACHE_NAMES.tabs,
  CACHE_NAMES.osbb,
] as const;
