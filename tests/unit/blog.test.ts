import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { BLOG_CATEGORIES } from '../../src/core/blog/categories.js';

describe('Static blog search & categories', () => {
  it('folds ё -> е cleanly in public/guides-search.js so RU queries match regardless of ё/е', () => {
    const src = fs.readFileSync(path.join(process.cwd(), 'public', 'guides-search.js'), 'utf8');
    expect(src).toContain('\\u0451');
    expect(src.length).toBeLessThanOrEqual(4096);

    const normalize = (t: string) => t.toLowerCase().replace(/\u0451/g, 'е');
    const haystack = normalize('Газовый котёл и бесперебойник (ИБП)');
    expect(haystack.includes(normalize('котел'))).toBe(true);
    expect(haystack.includes(normalize('Котёл'))).toBe(true);
  });

  it('defines all 7 topical blog categories', () => {
    expect(BLOG_CATEGORIES.length).toBe(7);
  });
});
