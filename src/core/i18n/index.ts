import type { Locale } from '../state/schema.js';
import { en } from './en.js';
import { ru } from './ru.js';
import type { AppDict, StaticOnlyKeys, TranslationDict } from './types.js';
import { uk } from './uk.js';

export type { AppDict, TranslationDict } from './types.js';

export const SUPPORTED_LOCALES: readonly Locale[] = ['uk', 'ru', 'en'] as const;
export const DEFAULT_LOCALE: Locale = 'uk';

const DICTIONARIES: Record<Locale, TranslationDict> = { uk, ru, en };

const STATIC_ONLY_KEY_SET: ReadonlySet<string> = new Set<StaticOnlyKeys>([
  'htmlLang',
  'ogLocale',
  'siteTagline',
  'skipToContent',
  'themeLabel',
  'guidesCalcPresetCta',
  'guidesBackToApp',
  'guidesSourcesTitle',
  'guidesSafetyHeading',
  'guideOfflineCtaTitle',
  'guideOfflineCtaBody',
  'guideOfflineCtaBtn',
  'externalNewTab',
  'humanitarianTitle',
  'humanitarianBody',
  'humanitarianU24Medical',
  'humanitarianU24Demining',
  'humanitarianRedCross',
  'footerLicenseLine',
  'privacyPageTitle',
  'privacyMetaDesc',
  'privacyControllerHeading',
  'privacyControllerBodyPrefix',
  'privacyControllerBodySuffix',
  'privacyZeroCollectionHeading',
  'privacyZeroCollectionBody',
  'privacyCloudflareHeading',
  'privacyCloudflareBody',
  'privacyRightsHeading',
  'privacyRightsBody',
  'privacyAepdLinkLabel',
  'aboutPageTitle',
  'aboutMetaDesc',
  'aboutMissionHeading',
  'aboutMissionBody',
  'aboutMethodologyHeading',
  'aboutMethodologyBody',
  'aboutScopeHeading',
  'aboutScopeBody',
  'aboutLicenseHeading',
  'aboutLicenseBody',
  'aboutA11yHeading',
  'aboutA11yBody',
  'notFoundTitle',
  'notFoundBody',
  'notFoundBackHome',
  'aboutPrintPackTitle',
  'aboutPrintPackBody',
  'aboutPrintPackBtn',
  'printPackPageTitle',
  'printPackMetaDesc',
  'printPackHeading',
  'printPackSubtitle',
  'printPackBackAbout',
  'printPackPrintHint',
  'printPackPage1Heading',
  'printPackContactsBlank',
  'printPackWaterHeading',
  'printPackWaterBody',
  'printPackFridgeHeading',
  'printPackFridgeBody',
  'printPackPage2Heading',
  'printPackBurnerHeading',
  'printPackBurnerItems',
  'printPackReturnHeading',
  'printPackReturnItems',
  'printPackHandoffHeading',
  'printPackHandoffBlank',
  'printPackFooterNote',
  'guidesHubAllClusters',
  'guidesHubSubtitle',
  'clusterOsbb',
  'clusterBoiler',
  'clusterWater',
  'clusterTariff',
  'cluster60plus',
  'clusterGenerator',
  'clusterSolar',
  'blogCategoriesTitle',
  'blogAllPosts',
  'blogQuickScenariosTitle',
  'blogFeaturedBadge',
  'blogSearchLabel',
  'blogSearchPlaceholder',
  'blogSearchClear',
  'blogSearchEmpty',
  'blogPrevPage',
  'blogNextPage',
  'blogPageLabel',
  'blogMobileSidebarSummary',
  'blogPrintCtaCardTitle',
  'blogScenario12v',
  'blogScenarioBoiler',
  'blogScenarioWater',
  'blogScenarioOsbb',
  'guidesLastReviewedLabel',
  'guidesRelatedTitle',
  'blogNoscriptSearch',
  'blogSearchResultsTitle',
]);

export function isLocale(value: string | undefined): value is Locale {
  return value === 'uk' || value === 'ru' || value === 'en';
}

export function getDictionary(locale: Locale): TranslationDict {
  return DICTIONARIES[locale];
}

export function getAppDictionary(locale: Locale): AppDict {
  const full = DICTIONARIES[locale];
  const entries = Object.entries(full).filter(([k]) => !STATIC_ONLY_KEY_SET.has(k));
  return Object.fromEntries(entries) as unknown as AppDict;
}

export interface PluralUnitForms {
  readonly one: string;
  readonly few?: string;
  readonly many: string;
}

/**
 * Native Intl.PluralRules unit formatter (zero external i18n dependencies).
 */
export function formatPluralUnits(locale: Locale, count: number, forms: PluralUnitForms): string {
  const rule = new Intl.PluralRules(locale).select(Math.abs(count));
  const label =
    rule === 'one'
      ? forms.one
      : rule === 'few' && forms.few
        ? forms.few
        : forms.many;
  return `${count} ${label}`;
}
