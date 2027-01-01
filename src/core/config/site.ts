/**
 * Single Source of Truth for Maintainer Identity, Privacy Contact & Site URL.
 * Do NOT hardcode maintainer name, email, or site URL anywhere else in the codebase.
 */

export const MAINTAINER_NAME = 'Artur Yusupov' as const;

export const PRIVACY_EMAIL = 'privacy@energokompas.org' as const;

export const SITE_URL = 'https://energokompas.org' as const;

export const APP_VERSION = '5.6.0' as const;
export const STATIC_LASTMOD = '2027-01-01' as const;

export const PROJECT_LICENSE = 'Apache-2.0' as const;
export const STORAGE_KEY = 'energokompas:state:v1' as const;

export const HUMANITARIAN_LINKS = {
  united24Medical: 'https://u24.gov.ua/medical-aid',
  united24Demining: 'https://u24.gov.ua/humanitarian-demining',
  redCrossUa: 'https://redcross.org.ua',
} as const;

export const AEPD_URL = 'https://www.aepd.es' as const;
