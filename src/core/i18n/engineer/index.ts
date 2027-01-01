import type { Locale } from '../../state/schema.js';
import type { EngineerDict } from './types.js';

export type { EngineerDict } from './types.js';

const CACHE: Partial<Record<Locale, EngineerDict>> = {};

export function getCachedEngineerDict(locale: Locale): EngineerDict | null {
  return CACHE[locale] ?? null;
}

export async function loadEngineerDict(locale: Locale): Promise<EngineerDict> {
  const hit = CACHE[locale];
  if (hit) return hit;
  let loaded: EngineerDict;
  if (locale === 'ru') loaded = (await import('./engineerRu.js')).engineerRu;
  else if (locale === 'en') loaded = (await import('./engineerEn.js')).engineerEn;
  else loaded = (await import('./engineerUk.js')).engineerUk;
  CACHE[locale] = loaded;
  return loaded;
}
