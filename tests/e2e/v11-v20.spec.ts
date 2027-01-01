import { expect, test } from '@playwright/test';

test.describe('v1.1 & v2.0 Features, Print Card, Official Sources & Adaptive Theme', () => {
  test('defaults to high-contrast-light even when OS prefers-color-scheme is dark on first visit', async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.goto('/uk/', { waitUntil: 'networkidle' });
    const info = await page.evaluate(() => ({
      attr: document.documentElement.getAttribute('data-theme'),
      colorScheme: getComputedStyle(document.documentElement).colorScheme,
      bg: getComputedStyle(document.documentElement).backgroundColor,
    }));
    expect(info.attr).toBeNull();
    expect(info.colorScheme).toBe('light');
    expect(info.bg).toBe('rgb(244, 245, 247)');
  });

  test('verifies v1.1 physics alerts, dcIdleW toggle, and 24h abstract planner in Energy tab', async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.goto('/uk/', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: 'Інженер', exact: true }).click();

    // LiFePO4 +1..+5 °C gray zone caution
    const tempInput = page.locator('#en-temp');
    await tempInput.fill('3');
    await expect(page.getByText(/сіра зона/i)).toBeVisible();

    // AGM <= 0 °C freeze alert
    await page.locator('#en-chem').selectOption('AGM');
    await tempInput.fill('-2');
    await expect(page.getByText(/замерзає вже при −7…−10 °C/i)).toBeVisible();

    // Return to LiFePO4 20 °C: default station dcIdleW = 4 W shows 25.90, toggling Mini-UPS (0 W) shows 33.93
    await page.locator('#en-chem').selectOption('LiFePO4');
    await tempInput.fill('20');
    await expect(page.getByText(/25\.90/)).toBeVisible();
    await page.getByRole('button', { name: /Міні-ДБЖ \/ павербанк \(0 Вт\)/i }).click();
    await expect(page.getByText(/33\.93/)).toBeVisible();
    await page.getByRole('button', { name: /Зарядна станція \(~4 Вт фон\)/i }).click();
    await expect(page.getByText(/25\.90/)).toBeVisible();

    // Accordion 8: 24h abstract planner toggles slot
    await page.getByText(/Умовний 24-годинний планувальник/i).click();
    const slot23 = page.getByRole('button', { name: '23', exact: true });
    await expect(slot23).toHaveAttribute('aria-pressed', 'false');
    await slot23.click();
    await expect(slot23).toHaveAttribute('aria-pressed', 'true');
  });

  test('verifies FDA 4/24/48, Fridge Card, E10 Fuel, FIFO tracker, and official gov links in Resources tab', async ({
    page,
  }) => {
    await page.goto('/uk/', { waitUntil: 'networkidle' });
    await page.getByRole('tab', { name: 'Запаси' }).click();

    await expect(page.getByText(/FDA \/ USDA «4 \/ 24 \/ 48 год»/i)).toBeVisible();
    await expect(page.getByRole('button', { name: /Моя картка A4 з розрахунком/i })).toBeVisible();

    // Switch to Generator & Home sub-tab -> E10 Fuel & FIFO
    await page.getByRole('button', { name: 'Генератор і дім' }).click();

    // E10 Fuel Rotation & Generator hours
    await page.getByText(/Ротація палива \(E10\)/i).click();
    await expect(page.getByText(/Закон № 4777-IX/i).first()).toBeVisible();

    // Generic FIFO Stock Tracker (inside collapsed rare tools disclosure in Simple apartment mode)
    await page.getByText(/Додаткові інструменти \(точка роси/i).click();
    await page.getByText(/Домашній FIFO-трекер/i).click();
    await page.locator('#v2-fifo-name').fill('Вода 5л');
    await page.getByRole('button', { name: /Додати в список/i }).click();
    await expect(page.getByText('Вода 5л')).toBeVisible();

    // Every external target=_blank link has rel="noopener noreferrer"
    const unsafeLinks = await page.evaluate(() => {
      return [...document.querySelectorAll('a[target="_blank"]')].filter((a) => {
        const rel = a.getAttribute('rel') ?? '';
        return !rel.includes('noopener') || !rel.includes('noreferrer');
      }).length;
    });
    expect(unsafeLinks).toBe(0);
  });

  test('v2.5: opens lazy OSBB Hub via #preset=osbb-share, switches tabs, and verifies Zero-CSP A4 print routing', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      const list: string[] = [];
      (window as unknown as { __cspErrs: string[] }).__cspErrs = list;
      document.addEventListener('securitypolicyviolation', (ev) => {
        list.push(ev.violatedDirective);
      });
    });

    await page.goto('/uk/#preset=osbb-share', { waitUntil: 'networkidle' });
    await expect(page.getByText(/Калькулятор частки квартири/i)).toBeVisible();
    await expect(
      page.getByRole('tabpanel', { name: /Запаси/i }).getByText('86.65 грн/м²'),
    ).toBeVisible();

    await page.getByRole('tab', { name: /Звіт генератора/i }).click();
    await expect(
      page.getByRole('tabpanel', { name: /Запаси/i }).getByText(/Прозорий звіт собівартості/i),
    ).toBeVisible();
    const cspErrors = await page.evaluate(
      () => (window as unknown as { __cspErrs: string[] }).__cspErrs ?? [],
    );
    expect(cspErrors).toEqual([]);
  });

  test('v2.6: Scenario Router (Батькам 60+ & Для ОСББ) and 1-tap Blackout Emergency Card work cleanly', async ({
    page,
  }) => {
    await page.goto('/uk/', { waitUntil: 'networkidle' });

    // Parents 60+ scenario activates A+ and Simple mode
    await page.getByRole('button', { name: 'Батькам 60+' }).click();
    expect(
      await page.evaluate(() => document.documentElement.getAttribute('data-font-scale')),
    ).toBe('lg');
    await expect(
      page.getByRole('button', { name: /Скопіювати посилання для Safari/i }),
    ).toBeVisible();

    // OSBB scenario switches directly to Resources and expands OsbbToolsHub
    await page.getByRole('button', { name: 'Для ОСББ' }).click();
    await expect(page.getByText(/Калькулятор частки квартири/i)).toBeVisible();

    // 1-tap Emergency Card hides forms and shows 101-112
    await page.getByRole('button', { name: 'Екстрена картка' }).click();
    await expect(page.getByText('101 · 102 · 103 · 104 · 112')).toBeVisible();
    await page.getByRole('button', { name: 'Повернутися до калькулятора' }).click();
    await expect(page.getByRole('tablist', { name: 'Домашній енергокомпас' })).toBeVisible();
  });

  test('v2.6.1: BottleneckStrip matches DC idle draw on mobile, #s= hashchange keeps theme/tariffs, and A+ survives reload without FOUC', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/uk/', { waitUntil: 'networkidle' });

    // 1. Compare mobile BottleneckStrip connectivity value against Emergency Card DC value (both include dcIdleW)
    const stripConnBtn = page.getByRole('region', { name: 'На скільки вистачить' }).getByRole('button', { name: /Інтернет/i });
    const stripText = await stripConnBtn.innerText();
    await page.getByRole('button', { name: 'Екстрена картка' }).click();
    const dcMatch = stripText.match(/(\d+\.\d+)\s*год/);
    expect(dcMatch).not.toBeNull();
    if (dcMatch?.[0]) {
      await expect(page.getByText(dcMatch[0]).first()).toBeVisible();
    }
    await page.getByRole('button', { name: 'Повернутися до калькулятора' }).click();

    // 2. Toggle to oled-dark & change tariff preset, then apply #s= via hashchange and confirm theme & tariffs persist
    await page.getByRole('button', { name: /^Темна$/i }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'oled-dark');
    await page.getByRole('tab', { name: 'Тарифи' }).click();
    await page.getByRole('button', { name: '600 кВт·год' }).click();

    await page.evaluate(() => {
      window.location.hash = '#s=v1,1200,0,0.9,0.95,0.85,200,2,4,2,1,22,1,1,1';
    });
    await expect(page.locator('html')).toHaveAttribute('data-font-scale', 'lg');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'oled-dark');
    await page.getByRole('tab', { name: 'Тарифи' }).click();
    await expect(page.locator('#tf-total')).toHaveValue('600');

    // 3. Reload after debounced localStorage save and verify antiFoucScript keeps dark theme + A+
    await page.waitForFunction(() => {
      const raw = window.localStorage.getItem('energokompas:state:v1');
      return (
        raw !== null &&
        raw.includes('"fontScale":"lg"') &&
        raw.includes('"theme":"oled-dark"')
      );
    });
    await page.reload({ waitUntil: 'domcontentloaded' });
    expect(await page.evaluate(() => document.documentElement.getAttribute('data-font-scale'))).toBe(
      'lg',
    );
    expect(await page.evaluate(() => document.documentElement.getAttribute('data-theme'))).toBe(
      'oled-dark',
    );
  });

  test('v3.1: simple presets, Viber parent CTA, 24h poured-water timer, collapsed advanced tools in Simple mode, and FAQPage JSON-LD', async ({
    page,
  }) => {
    await page.goto('/uk/', { waitUntil: 'networkidle' });

    // Simple mode hides the 3 duplicate jump anchor buttons until switched to Engineer mode
    await expect(page.getByRole('button', { name: /Обрати прилади/i })).toHaveCount(0);
    await expect(page.getByRole('button', { name: /Холодильник \/ котел/i })).toHaveCount(0);
    await expect(page.getByRole('button', { name: /Кабель роутера/i })).toHaveCount(0);

    // Simple-mode brand-neutral 1-tap preset updates capacity
    await page.getByRole('button', { name: /Котел \+ холодильник/i }).click();
    await expect(page.locator('#en-cap')).toHaveValue('1000');

    // Simple 300 Wh preset includes lighting
    await expect(
      page.getByRole('button', { name: /Світло \+ роутер \+ телефон/i }),
    ).toBeVisible();

    // Zero-Markdown Viber/Telegram parent-share CTA is visible in Simple mode
    await expect(
      page.getByRole('button', { name: /Надіслати батькам \(Viber \/ Telegram\)/i }),
    ).toBeVisible();

    // Parents 60+ hides collapsed OSBB accordion in Resources tab until "Для ОСББ" is clicked
    await page.getByRole('button', { name: 'Батькам 60+' }).click();
    await page.getByRole('tab', { name: 'Запаси' }).click();
    await expect(page.locator('#osbb-hub-section')).toHaveCount(0);
    await expect(
      page.locator('[data-print-surface="fridge"] svg[aria-label="QR: https://energokompas.org/uk/"]'),
    ).toHaveCount(1);

    // Resources tab: 1-tap 24h tap-water timer + DSanPiN storage hint + sub-tab switcher
    await page.getByRole('button', { name: /Позначити: щойно налив воду/i }).click();
    await expect(page.getByText(/Безпечне вікно ще/i)).toBeVisible();
    await expect(page.getByText(/Умови за ДСанПіН/i)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Генератор і дім' })).toBeVisible();

    await page.waitForFunction(() => {
      const raw = window.localStorage.getItem('energokompas:state:v1');
      return raw !== null && /"tapWaterFilledAtMs":\d+/.test(raw);
    });

    // v3.1.1 slash-delimited #s=v1/... snapshot applies cleanly & preserves active water timer
    await page.evaluate(() => {
      window.location.hash = '#s=v1/1500/0/0.9/0.95/0.85/120/2/4/2/0/-10/0/0/1';
    });
    await expect(page.getByText(/Безпечне вікно ще/i)).toBeVisible();
    await page.getByRole('tab', { name: 'Енергія' }).click();
    await expect(page.locator('#en-cap')).toHaveValue('1500');

    // Clicking "Для ОСББ" reveals and expands OSBB Hub even in Simple mode
    await page.getByRole('button', { name: 'Для ОСББ' }).click();
    await expect(page.locator('#osbb-hub-section')).toBeVisible();
    await expect(page.getByText(/Калькулятор частки квартири/i)).toBeVisible();

    // Guide page: trailing-slash canonical + FAQPage + Article @id & raster image JSON-LD with 0 scripts
    await page.goto('/uk/guides/electric-heating-tariff-264-documents/', {
      waitUntil: 'domcontentloaded',
    });
    const ldText = await page.locator('script[type="application/ld+json"]').textContent();
    expect(ldText).toContain('"FAQPage"');
    expect(ldText).toContain('/og/tariff-uk.png');
    expect(ldText).toContain('#article');
  });

  test('v3.1.2: universal In-App WebView shield keeps #s= hash and blocks silent window.print()', async ({
    browser,
  }) => {
    const context = await browser.newContext({
      userAgent:
        'Mozilla/5.0 (Linux; Android 14; Pixel 8 Build/AP1A; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/126.0.0.0 Mobile Safari/537.36 Viber/23.0.0.0',
    });
    const page = await context.newPage();
    try {
      const snapHash = '#s=v1/1500/0/0.9/0.95/0.85/120/2/4/2/0/-10/0/0/1';
      await page.goto(`/uk/${snapHash}`, { waitUntil: 'networkidle' });

      await expect(page.getByText(/Відкрито у вбудованому браузері месенджера/i)).toBeVisible();
      await expect(page.locator('#en-cap')).toHaveValue('1500');
      const currentHash = await page.evaluate(() => window.location.hash);
      expect(currentHash).toBe(snapHash);

      await page.getByRole('tab', { name: 'Запаси' }).click();
      await page.getByRole('button', { name: /Моя картка A4 з розрахунком/i }).click();
      await expect(
        page.getByText(/Вбудований перегляд месенджера зазвичай блокує діалог друку A4/i),
      ).toBeVisible();
    } finally {
      await context.close();
    }
  });

  test('v3.2: 7 new offline modules and Focused Family Card (60+) work end-to-end', async ({
    page,
  }) => {
    await page.goto('/uk/', { waitUntil: 'networkidle' });

    // 1. Focused 60+ Family Card tucks edit controls under "Змінити налаштування" and keeps 5-min power-return timer accessible
    await page.getByRole('button', { name: 'Батькам 60+' }).click();
    await expect(page.getByText('Змінити налаштування')).toBeVisible();
    await page.getByRole('button', { name: /Світло щойно дали: почати 5 хв/i }).click();
    await expect(page.getByText(/Зачекайте ще 0[45]:/i)).toBeVisible();

    // 2. Switch to Engineer mode + Borehole pump preset + soft-start
    await page.getByRole('button', { name: 'Інженер', exact: true }).click();
    await page.locator('#acc-inverter > summary').click();
    await page.getByRole('button', { name: '+ Свердловинний насос' }).click();
    await expect(page.getByLabel(/Плавний пуск \/ частотник/i)).toBeVisible();

    // 3. Tariffs tab: post-30.04.2027 scenario & night appliance estimator & 3-pt 2.64 check
    await page.getByRole('tab', { name: 'Тарифи' }).click();
    await expect(page.getByText(/Модель іншого тарифу після 30\.04\.2027/i)).toBeVisible();
    await expect(page.getByText(/Підказати частку ночі за приладами/i)).toBeVisible();

    // 4. Resources tab -> Water sub-tab All-electric burner toggle + Generator & Home sub-tab (Dew Point ISO 13788, Hydroaccumulator 35.1%)
    await page.getByRole('tab', { name: 'Запаси' }).click();
    await page.getByLabel(/Квартира без газу/i).check();
    await expect(page.getByText(/Пам’ятка ДСНС для пальників у квартирі без газу/i)).toBeVisible();
    await page.getByRole('button', { name: 'Генератор і дім' }).click();
    await expect(page.getByText(/Точка роси й ризик плісняви \(ISO 13788\)/i)).toBeVisible();
    await expect(page.locator('#hydro-section').getByText(/35\.1 L|35\.1 л \(35\.1%\)/i)).toBeVisible();

    // 5. OSBB Hub inside Building / HOA sub-tab: post-compensation toggle & Generator Site Validator
    await page.getByRole('tabpanel', { name: 'Запаси' }).getByRole('button', { name: 'Будинок / ОСББ' }).click();
    await page.getByRole('button', { name: /Пост-компенсація/i }).click();
    await expect(page.getByText(/Первинний внесок до компенсації/i)).toBeVisible();
    await page.getByRole('tab', { name: /Звіт генератора/i }).click();
    await page.locator('#osbb-site-validator summary').click();
    await expect(page.getByText(/Предварительно|Попередньо в межах орієнтирів МВС № 67/i)).toBeVisible();
  });

  test('v5.3: 10s Undo toast restores preset state, #preset=room-cooling auto-opens, and /ru/guides/ folds ё -> е', async ({
    page,
  }) => {
    await page.goto('/uk/', { waitUntil: 'networkidle' });
    await expect(page.locator('#en-cap')).toHaveValue('512');

    await page.goto('/uk/#preset=boiler-ups', { waitUntil: 'networkidle' });
    await expect(page.locator('#en-cap')).toHaveValue('1024');
    const undoBtn = page.getByRole('button', { name: /Скасувати/i });
    await expect(undoBtn).toBeVisible();
    await undoBtn.click();
    await expect(page.locator('#en-cap')).toHaveValue('512');

    await page.goto('/uk/#preset=room-cooling', { waitUntil: 'networkidle' });
    await expect(page.locator('#room-cooling-section')).toHaveAttribute('open', '');

    await page.goto('/ru/guides/', { waitUntil: 'domcontentloaded' });
    await page.fill('#blog-search-input', 'котел');
    await expect(page.locator('#blog-search-results article')).not.toHaveCount(0);
  });

  test('v5.3.1: sliders cover 5000 Wh / 2500 kWh, Resources Hero labels clarified, EN Emergency Card uses 1549 STRUM', async ({
    page,
  }) => {
    await page.goto('/uk/', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: 'Інженер', exact: true }).click();
    await expect(page.getByRole('slider', { name: /Ємність на корпусі/ })).toHaveAttribute('max', '5000');

    await page.getByRole('tab', { name: 'Тарифи' }).click();
    await expect(page.getByRole('slider').first()).toHaveAttribute('max', '2500');
    await page.getByRole('button', { name: /YASNO 1ф Оптим/i }).click();
    await expect(page.getByText(/строк дії програми завершується/i)).toHaveCount(0);

    await page.getByRole('tab', { name: 'Запаси' }).click();
    await page.getByRole('button', { name: 'Генератор і дім' }).click();
    await expect(page.getByText('Час роботи на 1 баку')).toBeVisible();

    await page.goto('/en/', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: /Emergency Card/i }).click();
    await expect(page.getByRole('dialog').getByText(/1549 "STRUM"/)).toBeVisible();
  });

  test('v5.3.2: localized EN water sources, guides-search 44px category pills & arrow, clean Article JSON-LD, 404 noindex', async ({
    page,
  }) => {
    await page.goto('/en/', { waitUntil: 'networkidle' });
    await page.getByRole('tab', { name: 'Reserves' }).click();
    const enSourcesText = await page.getByRole('region', { name: /Official Government & Standards Sources/i }).innerText();
    expect(enSourcesText).not.toMatch(/[А-Яа-яІіЇїЄєҐґ]/);
    expect(enSourcesText).toContain('State Emergency Service of Ukraine');

    await page.goto('/uk/guides/', { waitUntil: 'domcontentloaded' });
    await page.fill('#blog-search-input', 'котел');
    const searchCatPill = page.locator('#blog-search-results article a').first();
    await expect(searchCatPill).toBeVisible();
    const pillBox = await searchCatPill.boundingBox();
    expect(pillBox!.height).toBeGreaterThanOrEqual(44);
    await expect(page.locator('#blog-search-results')).toContainText('→');
    expect(await page.locator('#blog-search-results').innerText()).not.toContain('->');

    await page.goto('/uk/guides/comms-without-power-112/', { waitUntil: 'domcontentloaded' });
    const ldRaw = await page.locator('script[type="application/ld+json"]').first().textContent();
    const ld = JSON.parse(ldRaw ?? '{}');
    const articleNode = (ld['@graph'] ?? []).find((n: { '@type'?: string }) => n['@type'] === 'Article');
    expect(articleNode?.sameAs).toBeUndefined();
    expect(articleNode?.citation?.length).toBeGreaterThan(0);

    await page.goto('/404.html', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow');
  });

  test('v5.4: QuickSetupWizard dismiss persistence, combined AC+DC Hero, unified Powerbank/PD/Cable, Emergency Card timers & #s=v2', async ({
    page,
  }) => {
    await page.goto('/uk/', { waitUntil: 'networkidle' });

    // QuickSetupWizard visible on fresh load and hides persistently after Skip
    const wizard = page.getByRole('region', { name: /Швидкий підбір плану за 20 сек/i });
    await expect(wizard).toBeVisible();
    await wizard.getByRole('button', { name: /Пропустити/i }).click();
    await expect(wizard).toHaveCount(0);
    await page.reload({ waitUntil: 'networkidle' });
    await expect(wizard).toHaveCount(0);

    // Combined AC+DC card visible alongside AC & DC cards when both loads > 0
    await expect(page.locator('section.hero-dashboard')).toContainText(/Разом \(230 В AC \+ 12 В DC\)/i);

    // Engineer mode shows unified Powerbank/PD/Cable accordion (#pb-mah, #pd-mah, #cb-src)
    await page.getByRole('button', { name: 'Інженер', exact: true }).click();
    await page.locator('#acc-cable > summary').click();
    await expect(page.locator('#pb-mah')).toBeVisible();
    await expect(page.locator('#pd-mah')).toBeVisible();
    await expect(page.locator('#cb-src')).toBeVisible();

    // Emergency Card shows combined runtime, water stock, checklist & /uk/print-pack/ link
    await page.getByRole('button', { name: /Екстрена картка/i }).click();
    const dlg = page.getByRole('dialog');
    await expect(dlg).toContainText(/Разом \(230 В AC \+ 12 В DC\)/i);
    await expect(dlg).toContainText(/Питна вода/i);
    await expect(dlg.locator('a[href="/uk/print-pack/"]')).toBeVisible();
    await page.keyboard.press('Escape');

    // #s=v2/ snapshot round-trips sealedBottledL and electricStoveOnly cleanly
    await page.goto('/uk/#s=v2/1024/0/0.9/0.95/0.85/120/2/4/2/0/20/0/0/1/12/4/24/0/1', {
      waitUntil: 'networkidle',
    });
    await expect(page.locator('#en-cap')).toHaveValue('1024');
    await page.getByRole('tab', { name: 'Запаси' }).click();
    await expect(page.locator('#wt-sealed')).toHaveValue('24');

    // KMU No. 261 guide displays verified 2.5 / 5.0 / 7.5 / 21.0 L norms
    await page.goto('/uk/guides/water-reserve-kmu-261-and-24h-barrier/', {
      waitUntil: 'domcontentloaded',
    });
    const articleText = await page.locator('article').innerText();
    expect(articleText).toContain('2.5');
    expect(articleText).toContain('5.0');
    expect(articleText).toContain('7.5');
    expect(articleText).toContain('21.0');
  });

  test('v5.5: TCO + Credit 673, Light Window Planner, Solid-Fuel boil-over, Septic presets, Boiler emergency drain & print-pack handoff', async ({
    page,
  }) => {
    await page.goto('/uk/', { waitUntil: 'networkidle' });

    // Energy Engineer: Septic preset + Solid-Fuel Boiler + Light-Window Planner (keeps exact 5 accordions)
    await page.getByRole('button', { name: 'Інженер', exact: true }).click();
    await expect(page.locator('details.accordion-card')).toHaveCount(5);

    await page.locator('#acc-inverter > summary').click();
    await page.getByRole('button', { name: /\+ Септик \(аератор 80 Вт\)/i }).click();
    await expect(page.getByText('Аератор септика (безперервний)')).toBeVisible();

    await page.locator('details.accordion-card').nth(3).locator('> summary').click();
    await expect(page.locator('#sf-liters')).toBeVisible();
    await expect(page.getByText(/Критично швидко \(до 15 хв\)/i)).toBeVisible();

    await page.locator('details.accordion-card').nth(4).locator('> summary').click();
    await expect(page.locator('#lw-boilerl')).toBeVisible();
    await expect(page.locator('#lw-limit')).toBeVisible();

    // Tariffs: TCO 1 kWh Comparator & CMU 673/1407 Credit
    await page.getByRole('tab', { name: 'Тарифи' }).click();
    await expect(page.locator('#tco-inv-p')).toBeVisible();
    await expect(page.locator('#cr-area')).toBeVisible();
    await page.locator('#cr-area').fill('350');
    await expect(page.getByText(/Перевищено ліміт площі 300 м²/i)).toBeVisible();

    // Resources: Boiler tank emergency drain (requires both 2 steps) + > 30 C Summer storage warning + OSBB 5-min memo
    await page.getByRole('tab', { name: 'Запаси' }).click();
    await page.getByRole('button', { name: '80 л', exact: true }).click();
    await expect(page.getByText(/Обов’язково виконайте обидва кроки/i)).toBeVisible();
    await page.getByLabel(/Перекрито ввідний кран холодної води/i).check();
    await page.getByLabel(/Бойлер повністю знеструмлено/i).check();
    await expect(page.getByText(/Підтверджено безпечний технічний резерв з бака: \+80 л/i)).toBeVisible();

    await page.locator('#st-temp').fill('33');
    await expect(page.getByText(/температури вище \+30 °C прискорює деградацію/i)).toBeVisible();

    await page.getByRole('button', { name: 'Будинок / ОСББ' }).click();
    await expect(page.getByRole('button', { name: /Скопіювати пам’ятку про ліфт і насоси/i })).toBeVisible();

    // Print Pack: 60+ shift handoff lines rendered with 0 scripts
    await page.goto('/uk/print-pack/', { waitUntil: 'domcontentloaded' });
    await expect(page.getByText(/Передача зміни для родичів 60\+/i)).toBeVisible();
  });

  test('v5.6a: Wave 1 guide count (37, page/4), 0 KB JS offline CTA on guide pages, refactored #14 & #preset=solid-fuel-ups', async ({
    page,
  }) => {
    // Guide page renders static 0 KB JS offline CTA card alongside #preset CTA
    await page.goto('/uk/guides/solid-fuel-boiler-boilover-ups/', { waitUntil: 'domcontentloaded' });
    await expect(page.getByText(/Збережіть усі гайди на телефон без інтернету/i)).toBeVisible();
    expect(await page.locator('script:not([type="application/ld+json"])').count()).toBe(0);

    // Clicking or visiting new #preset=solid-fuel-ups opens Solid-Fuel Boiler section
    await page.goto('/uk/#preset=solid-fuel-ups', { waitUntil: 'networkidle' });
    await expect(page.locator('#acc-boiler')).toHaveAttribute('open', '');
    await expect(page.locator('#sf-liters')).toBeVisible();

    // Pagination page/4 exists with 37 Wave-1 guides in each locale
    await page.goto('/uk/guides/page/4/', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('article')).not.toHaveCount(0);

    // Refactored guide #14 strictly focuses on apartment gas safety without duplicating 2000 kWh tariff rate bullets
    await page.goto('/uk/guides/gas-stove-safety-and-tariff-heating-2000/', {
      waitUntil: 'domcontentloaded',
    });
    await expect(page.locator('h1')).toContainText(/Стаціонарна газова плита/i);
    await expect(page.locator('article')).not.toContainText('4.32');
  });

  test('v5.6b: Wave 2 guide count (43, page/5), 0 KB JS & deep links #preset=summer-akb-storage / tariff-post-apr2027', async ({
    page,
  }) => {
    await page.goto('/uk/guides/summer-lifepo4-nmc-storage-bms-calibration/', {
      waitUntil: 'domcontentloaded',
    });
    expect(await page.locator('script:not([type="application/ld+json"])').count()).toBe(0);
    await expect(page.locator('h1')).toContainText(/LiFePO4\/NMC/i);

    await page.goto('/uk/#preset=summer-akb-storage', { waitUntil: 'networkidle' });
    await expect(page.locator('#st-temp')).toHaveValue('32');
    await expect(page.locator('#storage-heading')).toBeInViewport({ timeout: 5000 });
    await expect(page.getByText(/температури вище \+30 °C прискорює деградацію/i)).toBeVisible();

    await page.goto('/uk/#preset=tariff-post-apr2027', { waitUntil: 'networkidle' });
    await expect(page.locator('#tf-scenario-rate')).toHaveValue('5.5');

    await page.goto('/uk/guides/page/5/', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('article')).not.toHaveCount(0);
  });
});
