import { expect, test } from '@playwright/test';

const LOCAL_ORIGIN = 'http://127.0.0.1:8788';

test.describe('Zero Network Egress, Hardened _headers, #preset= Scrub & Offline Mode', () => {
  test('emits strictly 0 external network requests and 0 CSP errors across all key routes', async ({
    page,
  }) => {
    const externalRequests: string[] = [];
    const cspErrors: string[] = [];

    await page.addInitScript(() => {
      (window as unknown as { __cspViolations: string[] }).__cspViolations = [];
      document.addEventListener('securitypolicyviolation', (ev) => {
        (window as unknown as { __cspViolations: string[] }).__cspViolations.push(
          `${ev.violatedDirective}:${ev.blockedURI}`,
        );
      });
    });

    page.on('request', (req) => {
      const url = req.url();
      if (url.startsWith('data:') || url.startsWith('blob:')) return;
      if (!url.startsWith(LOCAL_ORIGIN)) {
        externalRequests.push(url);
      }
    });

    page.on('console', (msg) => {
      if (msg.type() === 'error' && /content security policy|csp/i.test(msg.text())) {
        cspErrors.push(msg.text());
      }
    });

    const routes = [
      '/uk/',
      '/ru/',
      '/en/',
      '/uk/guides/',
      '/uk/guides/page/2/',
      '/uk/guides/category/boiler/',
      '/uk/privacy/',
      '/uk/about/',
      '/uk/print-pack/',
      '/uk/guides/12v-dc-vs-230v-ac-xpon/',
      '/uk/guides/cable-9v-12v-pd-multimeter/',
      '/uk/guides/tariff-arbitrage-vs-night-recharge/',
      '/uk/guides/osbb-energy-financing-2027-eopora-credits/',
    ];

    for (const route of routes) {
      const resp = await page.goto(route, { waitUntil: 'networkidle' });
      expect(resp?.status(), `HTTP status for ${route}`).toBe(200);
      const violations = await page.evaluate(
        () => (window as unknown as { __cspViolations?: string[] }).__cspViolations ?? [],
      );
      expect(violations, `CSP securitypolicyviolation events on ${route}`).toEqual([]);
    }

    expect(externalRequests, 'External network egress detected').toEqual([]);
    expect(cspErrors, 'CSP violations detected in console').toEqual([]);
  });

  test('serves hardened dist/_headers via wrangler dev (CSP sha256, Permissions-Policy, sw.js no-cache)', async ({
    page,
    request,
  }) => {
    const appResp = await request.get('/uk/');
    expect(appResp.status()).toBe(200);
    const headers = appResp.headers();

    const csp = headers['content-security-policy'] ?? '';
    expect(csp).toContain("default-src 'none'");
    expect(csp).toContain("script-src 'self'");
    expect(csp).toContain("'sha256-");
    expect(csp).not.toContain("'unsafe-inline'");
    expect(csp).not.toContain("'unsafe-eval'");
    expect(csp).toContain("style-src 'self'");
    expect(csp).toContain("object-src 'none'");

    const perms = headers['permissions-policy'] ?? '';
    expect(perms).toContain('geolocation=()');
    expect(perms).toContain('camera=()');
    expect(perms).toContain('microphone=()');
    expect(perms).toContain('payment=()');
    expect(perms).toContain('usb=()');
    expect(perms).toContain('display-capture=()');
    expect(perms).toContain('bluetooth=()');
    expect(perms).not.toContain('interest-cohort=()');

    expect(headers['referrer-policy']).toBe('no-referrer');
    expect(headers['x-content-type-options']).toBe('nosniff');
    expect(headers['x-frame-options']).toBe('DENY');
    expect(headers['strict-transport-security']).toBe('max-age=31536000; includeSubDomains');

    const swResp = await request.get('/sw.js');
    expect(swResp.status()).toBe(200);
    expect((swResp.headers()['cache-control'] ?? '').toLowerCase()).toContain('no-cache');

    const ogResp = await request.get('/og/home-uk.png');
    expect(ogResp.status()).toBe(200);
    expect(ogResp.headers()['cross-origin-resource-policy']).toBe('cross-origin');

    const icon512Resp = await request.get('/icons/icon-512.png');
    expect(icon512Resp.status()).toBe(200);
    expect(icon512Resp.headers()['cross-origin-resource-policy']).toBe('cross-origin');

    await page.goto('/uk/guides/osbb-energy-financing-2027-eopora-credits/', { waitUntil: 'networkidle' });
    const guideOg = await page.locator('meta[property="og:image"]').getAttribute('content');
    expect(guideOg).toBe('https://energokompas.org/og/osbb-uk.png');
    const mdAlt = await page.locator('link[rel="alternate"][type="text/markdown"]').getAttribute('href');
    expect(mdAlt).toBe('/uk/guides/osbb-energy-financing-2027-eopora-credits.md');

    await page.goto('/uk/', { waitUntil: 'networkidle' });
    const homeLd = await page.locator('script[type="application/ld+json"]').textContent();
    expect(homeLd).toContain('"softwareVersion":"5.6.1"');
    expect(homeLd).toContain('https://github.com/energokompas/energokompas');

    const secTxtResp = await request.get('/.well-known/security.txt');
    expect(secTxtResp.status()).toBe(200);
    expect(await secTxtResp.text()).toContain('mailto:privacy@energokompas.org');

    const clusterOgResp = await request.get('/og/boiler-uk.png');
    expect(clusterOgResp.status()).toBe(200);
    expect(clusterOgResp.headers()['cross-origin-resource-policy']).toBe('cross-origin');

    const llmsResp = await request.get('/llms.txt');
    expect(llmsResp.status()).toBe(200);
    expect((llmsResp.headers()['content-type'] ?? '').toLowerCase()).toContain('charset=utf-8');
    const llmsBody = await llmsResp.text();
    expect(llmsBody).toContain('/uk/print-pack/');
    expect(llmsBody).toContain('charging-station-ups-eps-mode-10ms-20ms.md');

    const mdGuideResp = await request.get('/uk/guides/charging-station-ups-eps-mode-10ms-20ms.md');
    expect(mdGuideResp.status()).toBe(200);
    const mdCt = (mdGuideResp.headers()['content-type'] ?? '').toLowerCase();
    expect(mdCt).toContain('text/markdown');
    expect(mdCt).toContain('charset=utf-8');
    expect(await mdGuideResp.text()).toContain('#preset=boiler-ups');
  });

  test('applies #preset= hash deep links and immediately scrubs URL hash via history.replaceState', async ({
    page,
  }) => {
    await page.goto('/uk/#preset=xpon-12v-dc', { waitUntil: 'networkidle' });
    await expect(page.getByText('25.90')).toBeVisible();
    const hashAfterXpon = await page.evaluate(() => window.location.hash);
    expect(hashAfterXpon).toBe('');

    await page.goto('/uk/#preset=tariff-night-recharge', { waitUntil: 'networkidle' });
    await expect(page.getByText('-10.22').first()).toBeVisible();
    await expect(page.getByText('+2.45').first()).toBeVisible();
    const hashAfterTariff = await page.evaluate(() => window.location.hash);
    expect(hashAfterTariff).toBe('');
  });

  test('caches guides via button and operates fully in offline airplane mode (offline: true)', async ({
    page,
    context,
  }) => {
    await page.goto('/uk/', { waitUntil: 'networkidle' });

    // Wait for Workbox Service Worker activation & reload so it controls the page
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
    });
    await page.reload({ waitUntil: 'networkidle' });

    // Save all 30 guides & hub offline via bottom knowledge base strip
    const saveBtn = page.getByRole('button', { name: /Зберегти всі гайди офлайн/i });
    await expect(saveBtn).toBeVisible();
    await saveBtn.click();
    await expect(page.getByText(/Гайди збережено для офлайн-доступу/i)).toBeVisible({
      timeout: 15000,
    });

    // Switch browser context to offline airplane mode (before visiting OSBB to verify cold precache!)
    await context.setOffline(true);

    // Cold offline test: "Для ОСББ" and secondary tabs ("Тарифи", "Запаси", Emergency Card) must render offline without any prior visit
    await page.getByRole('button', { name: 'Для ОСББ' }).click();
    await expect(page.getByText(/Калькулятор частки квартири/i)).toBeVisible();

    await page.getByRole('tab', { name: 'Тарифи' }).click();
    await expect(page.locator('#tf-total')).toBeVisible();
    await page.getByRole('button', { name: 'Екстрена картка' }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.getByRole('button', { name: 'Повернутися до калькулятора' }).click();

    // Reload App Shell completely offline
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('status').filter({ hasText: 'Офлайн' })).toBeVisible();
    await expect(page.getByRole('tab', { name: 'Енергія' })).toBeVisible();

    // Verify uncached non-default locale ("ru"/"en") is clearly marked unavailable offline in TopBar
    await page.getByRole('button', { name: /Мова: UK/i }).click();
    await expect(page.getByText(/недоступна офлайн/i).first()).toBeVisible();
    await page.keyboard.press('Escape');

    // Open cached blog index, category, pagination & guide article offline + test offline blog search
    await page.goto('/uk/guides/', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { level: 1 })).toContainText(/Практичні/i);
    await page.fill('#blog-search-input', 'котел');
    await expect(page.locator('#blog-search-results article')).not.toHaveCount(0);
    await page.getByRole('button', { name: 'Очистити' }).click();
    await expect(page.locator('#blog-default-feed')).toBeVisible();

    await page.goto('/uk/guides/category/boiler/', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { level: 1 })).toContainText(/Котел/i);

    await page.goto('/uk/guides/page/2/', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('link', { name: /← Назад/i })).toBeVisible();

    await page.goto('/uk/guides/12v-dc-vs-230v-ac-xpon/', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { level: 1 })).toContainText('12V DC');
    // Verify blog stylesheet (_astro/blog.*.css) was cached by Save Offline and applied cleanly offline
    const blogCssAppliedOffline = await page.evaluate(() => {
      const h2 = document.querySelector('.blog-article-prose h2');
      return h2
        ? getComputedStyle(h2).fontSize === '20px' && parseFloat(getComputedStyle(h2).marginTop) >= 24
        : false;
    });
    expect(blogCssAppliedOffline).toBe(true);

    await context.setOffline(false);

    // Visit /ru/ online so Workbox runtimeCaching stores both the document and ru.*.js, then verify offline
    await page.goto('/ru/', { waitUntil: 'networkidle' });
    await expect(page.getByRole('tab', { name: 'Энергия' })).toBeVisible();
    await context.setOffline(true);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('tab', { name: 'Энергия' })).toBeVisible();
    await context.setOffline(false);
  });
});
