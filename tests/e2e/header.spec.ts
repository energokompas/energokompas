import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

test.describe('Section 1 — Header: single-row layout, language dropdown, 1-button theme, burger menu', () => {
  test.setTimeout(90_000);

  test('desktop 1280px: single compact row, language dropdown with real SEO links, 1-button theme, Escape closes', async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/uk/', { waitUntil: 'networkidle' });

    const header = page.locator('header').first();
    const box = await header.boundingBox();
    expect(box).not.toBeNull();
    expect(box!.height).toBeLessThanOrEqual(72);

    // Burger must be hidden on desktop; Settings button lives in <footer>, NOT in <header>
    await expect(page.getByRole('button', { name: 'Відкрити меню' })).toBeHidden();
    await expect(
      header.getByRole('button', { name: 'Налаштування та локальні дані' }),
    ).toHaveCount(0);

    const footerSettingsBtn = page
      .locator('footer')
      .getByRole('button', { name: 'Налаштування та локальні дані' });
    await expect(footerSettingsBtn).toBeVisible();
    await footerSettingsBtn.click();
    const footerPanel = page.locator('footer #footer-settings-panel');
    await expect(footerPanel).toBeVisible();
    await expect(footerPanel.getByRole('button', { name: 'Експортувати JSON локально' })).toBeVisible();
    await footerPanel.getByRole('button', { name: 'Закрити налаштування' }).click();
    await expect(footerPanel).toBeHidden();

    // Desktop top nav highlights Guides (without numeric counter badge) & Print A4
    const guidesLink = header.getByRole('link', { name: 'Гайди', exact: true });
    await expect(guidesLink).toBeVisible();
    await expect(header.locator('.header-nav-badge')).toHaveCount(0);
    await expect(header.getByRole('link', { name: 'Друк A4' })).toBeVisible();

    // Language dropdown exposes real <a href hreflang> links (crawlable, no JS select)
    await page.getByRole('button', { name: /Мова/ }).click();
    const langNav = page.getByRole('navigation', { name: 'Мова' });
    await expect(langNav.getByRole('link')).toHaveCount(3);
    await expect(langNav.locator('a[hreflang="ru"]')).toHaveAttribute('href', '/ru/');
    await expect(langNav.locator('a[hreflang="en"]')).toHaveAttribute('href', '/en/');
    await page.keyboard.press('Escape');
    await expect(langNav).toBeHidden();

    // Exactly one theme control, >= 48x48, starts in Light even under OS dark, toggles data-theme & aria-pressed
    const themeBtn = page.getByRole('button', { name: /^Темна$/ });
    await expect(themeBtn).toHaveCount(1);
    const tbox = await themeBtn.boundingBox();
    expect(tbox!.width).toBeGreaterThanOrEqual(48);
    expect(tbox!.height).toBeGreaterThanOrEqual(48);
    expect(
      await page.evaluate(() => document.documentElement.getAttribute('data-theme')),
    ).toBeNull();
    await expect(themeBtn).toHaveAttribute('aria-pressed', 'false');
    await themeBtn.click();
    expect(
      await page.evaluate(() => document.documentElement.getAttribute('data-theme')),
    ).toBe('oled-dark');
    await expect(themeBtn).toHaveAttribute('aria-pressed', 'true');
    await themeBtn.click();
    expect(
      await page.evaluate(() => document.documentElement.getAttribute('data-theme')),
    ).toBeNull();
    await expect(themeBtn).toHaveAttribute('aria-pressed', 'false');

    // Desktop (>= 1024px) hides redundant BottleneckStrip and places A+ in TopBar + Water vital in Hero
    await expect(page.getByRole('region', { name: 'На скільки вистачить' })).toBeHidden();
    await expect(header.getByRole('button', { name: 'Великий шрифт A+' })).toBeVisible();

    // Clicking "До запасів" in Hero switches directly to Resources tab & water calculator
    await page
      .locator('section.hero-dashboard')
      .getByRole('button', { name: /До запасів/ })
      .click();
    await expect(page.getByRole('tab', { name: 'Запаси' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await expect(page.locator('#water-heading')).toBeVisible();

    // WAI-ARIA tablist roving focus across 3 tabs: ArrowRight from Resources wraps to Energy
    const resourcesTab = page.locator('#tab-resources');
    await resourcesTab.focus();
    await page.keyboard.press('ArrowRight');
    expect(await page.evaluate(() => document.activeElement?.id)).toBe('tab-energy');
    await page.keyboard.press('ArrowRight');
    expect(await page.evaluate(() => document.activeElement?.id)).toBe('tab-tariffs');
    await page.keyboard.press('Home');
    expect(await page.evaluate(() => document.activeElement?.id)).toBe('tab-energy');

    // Primary tablist sits ABOVE the compact AS IS <details> disclosure
    const tablistBox = await page
      .getByRole('tablist', { name: 'Домашній енергокомпас' })
      .boundingBox();
    const asisBox = await page.locator('details.asis-disclosure').boundingBox();
    expect(tablistBox!.y).toBeLessThan(asisBox!.y);

    // Section 4: Hero human hours+minutes readout (without decimal duplicate in Simple mode) + progress bars align horizontally
    await expect(page.locator('section.hero-dashboard')).toContainText('12 год 30 хв - 15 год');
    await expect(page.locator('section.hero-dashboard')).not.toContainText('12.50-15.03');
    await expect(
      page.getByRole('button', { name: 'Показати інженерні розрахунки (7)' }),
    ).toBeVisible();
    const progBoxes = await page.locator('section.hero-dashboard progress').evaluateAll((els) =>
      els.map((el) => el.getBoundingClientRect().y),
    );
    expect(Math.abs(progBoxes[0]! - progBoxes[1]!)).toBeLessThanOrEqual(2);

    const step1Heights = await Promise.all([
      page.locator('#en-chem').boundingBox(),
      page.locator('#en-cap').boundingBox(),
      page.locator('#en-temp').boundingBox(),
    ]);
    expect(Math.abs(step1Heights[0]!.height - step1Heights[1]!.height)).toBeLessThanOrEqual(2);
    expect(Math.abs(step1Heights[1]!.height - step1Heights[2]!.height)).toBeLessThanOrEqual(2);

    // Switch to Engineer mode and verify all 7 closed accordion chevrons align on the exact same right X coordinate
    await page.getByRole('button', { name: 'Інженер', exact: true }).click();
    await expect(page.locator('details.accordion-card')).toHaveCount(7);
    const chevronXs = await page
      .locator('details.accordion-card > summary .accordion-chevron')
      .evaluateAll((els) => els.map((el) => (el as HTMLElement).offsetLeft));
    expect(chevronXs.length).toBe(7);
    for (const x of chevronXs) {
      expect(Math.abs(x - chevronXs[0]!)).toBeLessThanOrEqual(2);
    }

    // NumericInput ergonomics: Backspace-clearing 512 and typing 600 yields exact "600" (no "10600")
    const capInput = page.locator('#en-cap');
    await capInput.click();
    await capInput.selectText();
    await page.keyboard.press('Backspace');
    expect(await capInput.inputValue()).toBe('');
    await page.keyboard.type('600');
    expect(await capInput.inputValue()).toBe('600');

    // NumericInput negative temperature: typing "-" then "5" yields "-5" and shows inline lockout
    const tempInput = page.locator('#en-temp');
    await tempInput.click();
    await tempInput.selectText();
    await page.keyboard.press('Backspace');
    await page.keyboard.type('-5');
    expect(await tempInput.inputValue()).toBe('-5');
    await expect(
      page.locator('section[aria-labelledby="station-heading"] .alert-danger'),
    ).toBeVisible();

    // SmartAccordion: fixing polarity error inside Accordion 6 must NOT slam it closed
    const acc6 = page.locator('details.accordion-card').nth(3);
    await acc6.locator('summary.accordion-summary').click();
    await page.locator('#cb-cpol').selectOption('center_negative');
    await page.locator('#cb-cpol').selectOption('center_positive');
    expect(await acc6.evaluate((el) => (el as HTMLDetailsElement).open)).toBe(true);

    // Household appliance preset + quick-jump accordion
    await page.getByRole('button', { name: /Телевізор \+ світло ~70 Вт/ }).click();
    await expect(page.locator('section.hero-dashboard')).toContainText('при 70 Вт');
    await page.getByRole('button', { name: /Холодильник \/ котел ↓/ }).click();
    expect(await page.locator('#acc-inverter').evaluate((el) => (el as HTMLDetailsElement).open)).toBe(
      true,
    );

    // Section 6 (Tariffs): 1-number paper receipt mode (#tf-total) + Backspace on #syn-price
    await page.getByRole('tab', { name: 'Тарифи' }).click();
    const tfTotal = page.locator('#tf-total');
    await expect(tfTotal).toHaveValue('300');
    await page.getByRole('button', { name: /Бойлер гріє вночі/ }).click();
    await expect(page.locator('section[aria-labelledby="tariff-calc-heading"]')).toContainText(
      'Ніч 23-07: 165',
    );
    const synPrice = page.locator('#syn-price');
    await synPrice.click();
    await synPrice.selectText();
    await page.keyboard.press('Backspace');
    expect(await synPrice.inputValue()).toBe('');
    await page.keyboard.type('15000');
    expect(await synPrice.inputValue()).toBe('15000');

    // Section 7 (Resources): #wt-age disabled when tap water is 0L; Backspace on #wt-sealed works cleanly
    await page.getByRole('tab', { name: 'Запаси' }).click();
    await expect(page.locator('#wt-age')).toBeDisabled();
    const wtSealed = page.locator('#wt-sealed');
    await wtSealed.click();
    await wtSealed.selectText();
    await page.keyboard.press('Backspace');
    expect(await wtSealed.inputValue()).toBe('');
    await page.keyboard.type('40');
    expect(await wtSealed.inputValue()).toBe('40');
  });

  test('mobile 375px: header stays one row, no horizontal overflow, burger drawer works and is accessible', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/uk/', { waitUntil: 'networkidle' });

    const header = page.locator('header').first();
    const box = await header.boundingBox();
    expect(box!.height).toBeLessThanOrEqual(72);

    // Settings gear removed from header on mobile as well (now lives in footer)
    await expect(
      header.getByRole('button', { name: 'Налаштування та локальні дані' }),
    ).toHaveCount(0);
    const brandClipped = await header
      .locator('a[href="/uk/"] span.truncate')
      .evaluate((el) => el.scrollWidth > el.clientWidth);
    expect(brandClipped).toBe(false);

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(overflow).toBe(false);

    const burger = page.getByRole('button', { name: 'Відкрити меню' });
    const bb = await burger.boundingBox();
    expect(bb!.width).toBeGreaterThanOrEqual(48);
    expect(bb!.height).toBeGreaterThanOrEqual(48);

    await burger.click();
    await expect(header.getByRole('button', { name: 'Закрити меню' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
    const drawer = page.locator('#mobile-nav-drawer');
    await expect(drawer.getByRole('link', { name: 'Русский' })).toBeVisible();
    await expect(drawer.getByRole('link', { name: 'Гайди', exact: true })).toBeVisible();
    await expect(drawer.getByRole('link', { name: 'Друк A4' })).toBeVisible();
    await expect(drawer.getByRole('link', { name: 'Про проєкт' })).toBeVisible();
    await expect(drawer.getByRole('link', { name: 'Приватність (GDPR)' })).toBeVisible();

    const scan = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
    expect(scan.violations).toEqual([]);

    await page.keyboard.press('Escape');
    await expect(drawer).toBeHidden();

    // Even at 360px inner width (375px minus 15px classic scrollbar), full UK title does not clip
    // and BottleneckStrip stays strictly on 1 compact row (<= 60px tall)
    await page.setViewportSize({ width: 360, height: 800 });
    const clippedAt360 = await header
      .locator('a[href="/uk/"] span.truncate')
      .evaluate((el) => el.scrollWidth > el.clientWidth);
    expect(clippedAt360).toBe(false);

    const mobileStripBox = await page
      .getByRole('region', { name: 'На скільки вистачить' })
      .boundingBox();
    expect(mobileStripBox!.height).toBeLessThanOrEqual(60);

    // Mobile 4-tab bar stays on 1 compact row (1x4, <= 72px tall) & BottleneckStrip jumps to Water
    const mobileTablistBox = await page
      .getByRole('tablist', { name: 'Домашній енергокомпас' })
      .boundingBox();
    expect(mobileTablistBox!.height).toBeLessThanOrEqual(72);

    await page
      .getByRole('region', { name: 'На скільки вистачить' })
      .getByRole('button', { name: /Вода/ })
      .click();
    await expect(page.getByRole('tab', { name: 'Запаси' })).toHaveAttribute('aria-selected', 'true');
  });

  test('smart status indicator: shows stale-data pill after 2027-04-30 and SW update pill when waiting worker exists', async ({
    page,
  }) => {
    // Signal B: Offline-capable device clock past CMU No. 1245 validity (2027-04-30)
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.clock.install({ time: new Date('2027-05-02T12:00:00') });
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/uk/', { waitUntil: 'networkidle' });

    const staleBtn = page.locator('header button.header-status-btn');
    await expect(staleBtn).toBeVisible();
    await expect(staleBtn).toContainText('Дані застаріли · Оновити');
    const sbox = await staleBtn.boundingBox();
    expect(sbox!.width).toBeGreaterThanOrEqual(48);
    expect(sbox!.height).toBeGreaterThanOrEqual(48);

    // WCAG 2.1 AA contrast & semantics check with coral-red pill visible in Light & Dark modes
    const lightScan = await new AxeBuilder({ page }).include('header').withTags(WCAG_TAGS).analyze();
    expect(lightScan.violations).toEqual([]);

    await page.getByRole('button', { name: /^Темна$/ }).click();
    const darkScan = await new AxeBuilder({ page }).include('header').withTags(WCAG_TAGS).analyze();
    expect(darkScan.violations).toEqual([]);

    // Clicking stale indicator opens Tariffs tab where full explanation & custom rates live
    await staleBtn.click();
    await expect(page.getByRole('tab', { name: 'Тарифи' })).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByRole('alert')).toContainText('30.04.2027');
  });

  test('smart status indicator: waiting Service Worker shows "Доступне оновлення" and posts SKIP_WAITING on click', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      (window as unknown as { __skipWaitingCalled?: boolean }).__skipWaitingCalled = false;
      const fakeWaiting = {
        state: 'installed',
        postMessage(msg: { type?: string }) {
          if (msg && msg.type === 'SKIP_WAITING') {
            (window as unknown as { __skipWaitingCalled?: boolean }).__skipWaitingCalled = true;
          }
        },
      };
      Object.defineProperty(navigator, 'serviceWorker', {
        configurable: true,
        value: {
          controller: {},
          ready: Promise.resolve({}),
          addEventListener() {},
          removeEventListener() {},
          register: () =>
            Promise.resolve({
              waiting: fakeWaiting,
              installing: null,
              update: () => Promise.resolve(),
              addEventListener() {},
            }),
        },
      });
    });

    await page.emulateMedia({ colorScheme: 'dark' });
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/uk/', { waitUntil: 'networkidle' });

    const updateBtn = page.locator('header button.header-status-btn');
    await expect(updateBtn).toBeVisible();
    await expect(updateBtn).toContainText('Доступне оновлення');

    // Tablet 768px keeps brand legible (>80px) without overlap and uses compact "Оновити"
    await page.setViewportSize({ width: 768, height: 1024 });
    await expect(updateBtn.locator('span.lg\\:hidden')).toHaveText('Оновити');
    const brandBox = await page.locator('header a').first().boundingBox();
    const firstNavBox = await page.locator('header nav a').first().boundingBox();
    expect(brandBox!.width).toBeGreaterThan(80);
    expect(brandBox!.x + brandBox!.width).toBeLessThanOrEqual(firstNavBox!.x + 1);

    // Mobile 375px shows concise "Оновити"
    await page.setViewportSize({ width: 375, height: 812 });
    await expect(updateBtn.locator('span.lg\\:hidden')).toHaveText('Оновити');

    await updateBtn.click();
    expect(
      await page.evaluate(
        () => (window as unknown as { __skipWaitingCalled?: boolean }).__skipWaitingCalled,
      ),
    ).toBe(true);
  });

  test('static 0-JS page at 375px: header one row, burger via <details>, no overflow, still 0 scripts', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/uk/privacy/', { waitUntil: 'networkidle' });

    const hdr = await page.locator('header').first().boundingBox();
    expect(hdr!.height).toBeLessThanOrEqual(72);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth),
    ).toBe(false);

    const executableScripts = await page.locator('script:not([type="application/ld+json"])').count();
    expect(executableScripts).toBe(0);

    await page.getByRole('group').filter({ has: page.locator('summary[aria-label="Відкрити меню"]') }).locator('summary').click();
    await expect(page.getByRole('link', { name: 'English' }).first()).toBeVisible();
  });
});
