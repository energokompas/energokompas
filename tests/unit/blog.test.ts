import { describe, expect, it } from 'vitest';
import {
  BLOG_CATEGORIES,
  BLOG_PAGE_SIZE,
  categorySlugForCluster,
  clusterForCategorySlug,
  paginateBlogItems,
} from '../../src/core/blog/categories.js';

describe('Blog categories & static pagination helpers', () => {
  it('maps all 7 clusters <-> unique URL-safe category slugs cleanly', () => {
    expect(BLOG_CATEGORIES).toHaveLength(7);
    const slugs = new Set(BLOG_CATEGORIES.map((c) => c.slug));
    expect(slugs.size).toBe(7);

    for (const c of BLOG_CATEGORIES) {
      expect(categorySlugForCluster(c.cluster)).toBe(c.slug);
      expect(clusterForCategorySlug(c.slug)).toBe(c.cluster);
    }
    expect(clusterForCategorySlug('unknown-cat')).toBeNull();
  });

  it('paginates 30 articles into 3 static pages of 10 with clamped bounds', () => {
    const items = Array.from({ length: 30 }, (_, i) => i + 1);
    const p1 = paginateBlogItems(items, 1, BLOG_PAGE_SIZE);
    const p2 = paginateBlogItems(items, 2, BLOG_PAGE_SIZE);
    const p3 = paginateBlogItems(items, 3, BLOG_PAGE_SIZE);
    const pOver = paginateBlogItems(items, 99, BLOG_PAGE_SIZE);

    expect(p1.totalPages).toBe(3);
    expect(p1.items).toHaveLength(10);
    expect(p1.items[0]).toBe(1);
    expect(p2.items).toHaveLength(10);
    expect(p2.items[0]).toBe(11);
    expect(p3.items).toHaveLength(10);
    expect(p3.items[9]).toBe(30);
    expect(pOver.page).toBe(3);
    expect(pOver.items[0]).toBe(21);
  });
});
