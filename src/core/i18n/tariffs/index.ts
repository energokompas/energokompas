import type { TariffsDict } from '../types.js';
import type { Locale } from '../../state/schema.js';

const CACHE: Partial<Record<Locale, TariffsDict>> = {};

export function getCachedTariffsDict(locale: Locale): TariffsDict | null {
  return CACHE[locale] ?? null;
}

export async function loadTariffsDict(locale: Locale): Promise<TariffsDict> {
  const hit = CACHE[locale];
  if (hit) return hit;
  let loaded: TariffsDict;
  if (locale === 'ru') loaded = (await import('./tariffsRu.js')).tariffsRu;
  else if (locale === 'en') loaded = (await import('./tariffsEn.js')).tariffsEn;
  else loaded = (await import('./tariffsUk.js')).tariffsUk;
  CACHE[locale] = loaded;
  return loaded;
}
