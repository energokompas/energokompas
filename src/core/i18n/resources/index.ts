import type { ResourcesDict } from '../types.js';
import type { Locale } from '../../state/schema.js';

const CACHE: Partial<Record<Locale, ResourcesDict>> = {};

export function getCachedResourcesDict(locale: Locale): ResourcesDict | null {
  return CACHE[locale] ?? null;
}

export async function loadResourcesDict(locale: Locale): Promise<ResourcesDict> {
  const hit = CACHE[locale];
  if (hit) return hit;
  let loaded: ResourcesDict;
  if (locale === 'ru') loaded = (await import('./resourcesRu.js')).resourcesRu;
  else if (locale === 'en') loaded = (await import('./resourcesEn.js')).resourcesEn;
  else loaded = (await import('./resourcesUk.js')).resourcesUk;
  CACHE[locale] = loaded;
  return loaded;
}
