import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

test.describe('WCAG 2.1 AA / ДСТУ EN 301 549:2022 Accessibility (OLED Dark & High-Contrast Light)', () => {
  // Multiple full-page Axe scans across tabs and themes are legitimately slow on shared CI runners.
  test.setTimeout(120_000);

  test('App Shell passes Axe with 0 violations in High-Contrast Light and Soft Dark across all tabs', async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.goto('/uk/', { waitUntil: 'networkidle' });

    // 1. High-Contrast Light (default everywhere) — check all 3 primary tabs
    expect(await page.evaluate(() => document.documentElement.getAttribute('data-theme'))).toBeNull();
    for (const tabName of ['Енергія', 'Тарифи', 'Запаси']) {
      await page.getByRole('tab', { name: tabName }).click();
      const lightScan = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
      expect(lightScan.violations, `Axe violations on High-Contrast Light tab ${tabName}`).toEqual(
        [],
      );
    }

    // 2. Toggle Soft Dark and check primary tabs again
    await page.getByRole('button', { name: /^Темна$/i }).click();
    const themeAttr = await page.evaluate(() => document.documentElement.getAttribute('data-theme'));
    expect(themeAttr).toBe('oled-dark');

    for (const tabName of ['Енергія', 'Тарифи', 'Запаси']) {
      await page.getByRole('tab', { name: tabName }).click();
      const darkScan = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
      expect(darkScan.violations, `Axe violations on OLED Dark tab ${tabName}`).toEqual([]);
    }

    // 3. Verify primary tab tap targets are >= 48x48 px
    for (const tabName of ['Енергія', 'Тарифи', 'Запаси']) {
      const box = await page.getByRole('tab', { name: tabName }).boundingBox();
      expect(box).not.toBeNull();
      expect(box!.height).toBeGreaterThanOrEqual(48);
      expect(box!.width).toBeGreaterThanOrEqual(48);
    }
  });

  test('0 KB JS static compliance, blog pagination/categories & guide pages pass Axe in High-Contrast Light and OLED Dark', async ({
    page,
  }) => {
    const staticRoutes = [
      '/uk/guides/',
      '/uk/guides/page/2/',
      '/uk/guides/category/boiler/',
      '/uk/privacy/',
      '/uk/about/',
      '/uk/print-pack/',
      '/uk/guides/12v-dc-vs-230v-ac-xpon/',
      '/en/guides/tariff-arbitrage-vs-night-recharge/',
    ];

    for (const route of staticRoutes) {
      await page.goto(route, { waitUntil: 'networkidle' });

      const lightScan = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
      expect(lightScan.violations, `Axe violations on High-Contrast Light ${route}`).toEqual([]);

      // Toggle pure-CSS OLED Dark checkbox (0 bytes JS)
      await page.locator('label[for="css-theme-dark"]').click();
      const isChecked = await page.locator('#css-theme-dark').isChecked();
      expect(isChecked).toBe(true);

      const darkScan = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
      expect(darkScan.violations, `Axe violations on OLED Dark ${route}`).toEqual([]);
    }
  });

  test('v2.6: 375px with A+ (118.75%) and 320px narrow viewport reflow tabs to 2x2 with zero horizontal overflow and pass WCAG 2.2 AA', async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/uk/', { waitUntil: 'networkidle' });

    await page.locator('button[aria-controls="mobile-nav-drawer"]').click();
    const fontBtn = page
      .locator('#mobile-nav-drawer')
      .getByRole('button', { name: 'Великий шрифт A+' });
    await fontBtn.click();
    expect(
      await page.evaluate(() => document.documentElement.getAttribute('data-font-scale')),
    ).toBe('lg');
    await page.keyboard.press('Escape');
    await expect(page.locator('#mobile-nav-drawer')).toHaveCount(0);

    const tablistBox = await page
      .getByRole('tablist', { name: 'Домашній енергокомпас' })
      .boundingBox();
    expect(tablistBox!.height).toBeGreaterThanOrEqual(96);

    const overflow375 = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(overflow375).toBe(false);

    const scanAPlus = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
    expect(scanAPlus.violations).toEqual([]);

    // Verify narrow 320x568 with A+ active: equal BottleneckStrip pill heights, spanned 3rd tab (2+1), zero overflow
    await page.setViewportSize({ width: 320, height: 568 });
    const pillBoxes = await page
      .getByRole('region', { name: 'На скільки вистачить' })
      .locator('.bottleneck-pill')
      .evaluateAll((els) => els.map((el) => el.getBoundingClientRect().height));
    expect(pillBoxes).toHaveLength(3);
    expect(Math.max(...pillBoxes) - Math.min(...pillBoxes)).toBeLessThanOrEqual(2);

    const primaryTabs = page.getByRole('tablist', { name: 'Домашній енергокомпас' }).getByRole('tab');
    const tab1Box = await primaryTabs.nth(0).boundingBox();
    const tab3Box = await primaryTabs.nth(2).boundingBox();
    expect(tab3Box!.width).toBeGreaterThan(tab1Box!.width * 1.5);

    const overflow320APlus = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(overflow320APlus).toBe(false);

    // Reset A+ and verify narrow 320px viewport still reflows cleanly without horizontal overflow
    await page.locator('button[aria-controls="mobile-nav-drawer"]').click();
    await fontBtn.click();
    await page.keyboard.press('Escape');
    await expect(page.locator('#mobile-nav-drawer')).toHaveCount(0);
    await page.setViewportSize({ width: 320, height: 640 });
    const overflow320 = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(overflow320).toBe(false);
  });

  test('v3.2 WCAG 2.2 SC 2.4.11 (Focus Not Obscured): keyboard Tab order clears sticky strips in A+ mobile and desktop', async ({
    page,
  }) => {
    for (const vp of [
      { width: 375, height: 812, aPlus: true },
      { width: 1280, height: 800, aPlus: false },
    ]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto('/uk/', { waitUntil: 'networkidle' });
      if (vp.aPlus) {
        await page.locator('button[aria-controls="mobile-nav-drawer"]').click();
        await page
          .locator('#mobile-nav-drawer')
          .getByRole('button', { name: 'Великий шрифт A+' })
          .click();
        await page.keyboard.press('Escape');
        await expect(page.locator('#mobile-nav-drawer')).toHaveCount(0);
      }
      await page.getByRole('tab', { name: 'Енергія' }).focus();
      for (let i = 0; i < 10; i++) {
        await page.keyboard.press('Tab');
        const check = await page.evaluate(() => {
          const el = document.activeElement as HTMLElement | null;
          if (!el || el === document.body) return { ok: true, id: 'body' };
          const r = el.getBoundingClientRect();
          const sticky = document.querySelector<HTMLElement>('.bottleneck-strip, [data-sticky-strip]');
          const stickyBottom = sticky ? sticky.getBoundingClientRect().bottom : 0;
          const inViewport = r.bottom > 0 && r.top < window.innerHeight;
          // Element is not fully obscured underneath the sticky strip
          return {
            ok: !inViewport || r.bottom > stickyBottom + 2,
            id: el.id || el.tagName,
            top: r.top,
            bottom: r.bottom,
            stickyBottom,
          };
        });
        expect(check.ok, `Focus obscured at ${vp.width}px for ${JSON.stringify(check)}`).toBe(true);
      }
    }
  });

  test('v4.0: interactive controls use cursor: pointer, privacy spacing is non-zero, and external links include nofollow', async ({
    page,
  }) => {
    for (const route of ['/uk/', '/uk/guides/', '/ru/privacy/', '/uk/about/']) {
      await page.goto(route, { waitUntil: 'networkidle' });
      const badCursors = await page.evaluate(() => {
        const selector =
          'a[href], button:not(:disabled), [role="tab"], [role="button"], summary, label[for], select:not(:disabled), input[type="checkbox"]:not(:disabled), input[type="radio"]:not(:disabled), input[type="range"]:not(:disabled)';
        const bad: string[] = [];
        for (const el of document.querySelectorAll<HTMLElement>(selector)) {
          const rect = el.getBoundingClientRect();
          if (rect.width === 0 || rect.height === 0) continue;
          const style = window.getComputedStyle(el);
          if (style.visibility === 'hidden' || style.display === 'none') continue;
          if (style.cursor !== 'pointer') {
            bad.push(`${el.tagName}.${el.className}: "${style.cursor}"`);
          }
        }
        return bad;
      });
      expect(badCursors, `Non-pointer cursors on ${route}`).toEqual([]);

      const missingNofollow = await page.evaluate(() =>
        [...document.querySelectorAll<HTMLAnchorElement>('a[href^="https://"]')]
          .filter((a) => !(a.getAttribute('rel') ?? '').toLowerCase().split(/\s+/).includes('nofollow'))
          .map((a) => a.href),
      );
      expect(missingNofollow, `Missing nofollow on ${route}`).toEqual([]);
    }

    // Regression check for screenshot #1: /ru/privacy/ paragraph before nested .surface-elevated keeps clear gap >= 8px
    await page.goto('/ru/privacy/', { waitUntil: 'networkidle' });
    const privacyGap = await page.evaluate(() => {
      const box = document.querySelector<HTMLElement>('article section:nth-of-type(3) .surface-elevated');
      const prev = box?.previousElementSibling as HTMLElement | null;
      if (!box || !prev) return -1;
      return Math.round(box.getBoundingClientRect().top - prev.getBoundingClientRect().bottom);
    });
    expect(privacyGap).toBeGreaterThanOrEqual(8);
  });
});
