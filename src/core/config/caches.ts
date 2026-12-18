/**
 * Single source of truth for Workbox & runtime Cache Storage names.
 * Shared across AppShell, GuidesTab, FooterSettings, privacy notice, and SW generation.
 */
export const CACHE_NAMES = {
  locales: 'energokompas-locales-v1',
  guides: 'energokompas-guides-v1',
  staticPages: 'energokompas-static-v1',
  guidesSvg: 'energokompas-svg-v1',
} as const;

export const ALL_RUNTIME_CACHE_NAMES = [
  CACHE_NAMES.guides,
  CACHE_NAMES.guidesSvg,
  CACHE_NAMES.staticPages,
  CACHE_NAMES.locales,
] as const;
