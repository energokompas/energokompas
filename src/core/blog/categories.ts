import type { OgCluster } from '../seo/ogCluster.js';

export type BlogCategorySlug =
  | 'boiler'
  | 'family'
  | 'water'
  | 'battery'
  | 'osbb'
  | 'generator'
  | 'solar';

export interface BlogCategoryDef {
  readonly cluster: OgCluster;
  readonly slug: BlogCategorySlug;
}

export const BLOG_CATEGORIES: readonly BlogCategoryDef[] = [
  { cluster: 'boiler', slug: 'boiler' },
  { cluster: '60plus', slug: 'family' },
  { cluster: 'water', slug: 'water' },
  { cluster: 'tariff', slug: 'battery' },
  { cluster: 'osbb', slug: 'osbb' },
  { cluster: 'generator', slug: 'generator' },
  { cluster: 'solar', slug: 'solar' },
] as const;

export const BLOG_PAGE_SIZE = 10;

export function categorySlugForCluster(cluster: OgCluster): BlogCategorySlug {
  const found = BLOG_CATEGORIES.find((c) => c.cluster === cluster);
  return found ? found.slug : 'battery';
}

export function clusterForCategorySlug(slug: string): OgCluster | null {
  const found = BLOG_CATEGORIES.find((c) => c.slug === slug);
  return found ? found.cluster : null;
}

export function paginateBlogItems<T>(
  items: readonly T[],
  pageNumber: number,
  pageSize: number = BLOG_PAGE_SIZE,
): {
  readonly items: readonly T[];
  readonly page: number;
  readonly totalPages: number;
} {
  const safeSize = Math.max(1, Math.floor(pageSize));
  const totalPages = Math.max(1, Math.ceil(items.length / safeSize));
  const safePage = Math.min(totalPages, Math.max(1, Math.floor(pageNumber)));
  const start = (safePage - 1) * safeSize;
  return {
    items: items.slice(start, start + safeSize),
    page: safePage,
    totalPages,
  };
}
