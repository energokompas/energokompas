# «Домашній енергокомпас» — Detailed Implementation Plan (Milestones 1–5)

This plan governs execution strictly after **Milestone 0 approval**. Each milestone ends with automated verification, real terminal output, a milestone report artifact, and an explicit pause for user approval.

---

## Milestone 1: Repository Scaffold & Automated Quality Gates

### Goal
Establish the complete project skeleton, strict TypeScript/Astro/Tailwind/PWA/Wrangler configs, single-source site config (`src/core/config/site.ts`), Zod guide schema, compliance & postbuild scripts, and CI workflow — verified with a placeholder static build.

### Files to Create
1. `LICENSE` — Standard Apache-2.0 text (`Copyright 2026 Artur Yusupov`).
2. `.gitignore` — `node_modules/`, `dist/`, `.astro/`, `.wrangler/`, `playwright-report/`, `test-results/`, `.env*`.
3. `package.json` — Dependencies (`astro` v5, `@astrojs/react`, `react` v19, `react-dom` v19, `tailwindcss` v4, `@tailwindcss/vite`, `@vite-pwa/astro`, `zod`) and devDependencies (`@astrojs/check`, `typescript`, `@types/react`, `@types/react-dom`, `vitest`, `@playwright/test`, `@axe-core/playwright`, `wrangler`). Scripts:
   - `dev`, `build` (`astro build && node scripts/postbuild-csp-and-budget.mjs`), `preview`, `check` (`astro check`), `test:unit` (`vitest run`), `lint:guides` (`node scripts/lint-guides.mjs`), `test:e2e` (`playwright test`), `verify` (chains all checks).
4. `tsconfig.json` — Extends `astro/tsconfigs/strict`, enables `strict: true`, `noUncheckedIndexedAccess: true`, `verbatimModuleSyntax: true`, JSX `react-jsx`.
5. `astro.config.mjs` — `output: 'static'`, `site: SITE_URL`, integrations `react()` + `AstroPWA(...)` (`registerType: 'prompt'`, `injectRegister: null`, precache App Shell ONLY excluding `**/guides/**`, `runtimeCaching` `StaleWhileRevalidate` for `/guides/*` and `/guides-svg/*`), Vite plugin `@tailwindcss/vite`.
6. `wrangler.jsonc` — ONLY `name`, `compatibility_date`, `assets: { directory: "./dist", not_found_handling: "404-page" }` (NO `main`, NO `observability`).
7. `public/_headers` — Security headers with `{{INLINE_SCRIPT_HASHES}}` CSP placeholder, `Permissions-Policy`, `Referrer-Policy: no-referrer`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Cache-Control: no-cache` for `/sw.js`, immutable cache for `/_astro/*`.
8. `public/favicon.svg` & `public/icons/` — Local crisp SVG/PNG PWA icons (`192×192`, `512×512`, maskable), zero external URLs.
9. `src/core/config/site.ts` — Single source of truth for `MAINTAINER_NAME = 'Artur Yusupov'`, `PRIVACY_EMAIL = 'privacy@example.invalid'` (`TODO` marker), `SITE_URL = 'https://energokompas.workers.dev'`.
10. `src/content/config.ts` — Astro Content Collection `guides` with strict Zod compliance schema (`evergreenOnly: z.literal(true)`, `brandNeutral: z.literal(true)`, `safetyNotice: z.string().min(20)`, `calculatorHashPreset: z.string().regex(/^#preset=[a-z0-9-]+$/)`, `sources: z.array(z.string().url().refine(https & no utm/ref/aff))`, `locale: z.enum(['uk', 'ru', 'en'])`).
11. `vitest.config.ts` & `playwright.config.ts` (Playwright webServer launching `npx wrangler dev --port 8788 --local`).
12. `scripts/lint-guides.mjs` — Scans `src/content/guides/` and `src/` for Red Zone phrases (imperatives, medical life-support, DIY neutral-ground, male-to-male cables, affiliate links, `?preset=`, OPSEC geo/outage words, external CDN URLs).
13. `scripts/postbuild-csp-and-budget.mjs` — Runs after `astro build`: enforces `0 KB JS` on static compliance/blog pages, hashes inline `<script>` tags into `dist/_headers` (`sha256-...`), asserts zero `/guides/` in Workbox precache, asserts total gzipped precache `<= 200 KB`, audits zero external egress URLs.
14. `.github/workflows/ci.yml` — Node 24 CI running `npm ci` -> `npm run test:unit` -> `npm run lint:guides` -> `npx astro check` -> `npm run build` -> Playwright install & `npm run test:e2e`.
15. Minimal stub pages (`src/pages/index.astro`, `src/pages/404.astro`) solely to prove the scaffold build + postbuild pipeline passes end-to-end.

### Verification Gate
- `npm install` (clean lockfile, zero banned runtime libs)
- `npx astro check`
- `npm run lint:guides`
- `npm run build` (Astro static build + `postbuild-csp-and-budget.mjs` pass)

---

## Milestone 2: TDD Implementation of Pure Math & State Core (`src/core/`)

### Goal
Implement 100% pure, framework-free, clock-free calculation engines and hardened state/preset management strictly following **RED -> GREEN -> REFACTOR** TDD.

### Phase 1 — RED (Failing Unit Tests First)
Write comprehensive Vitest suites BEFORE creating implementation code:
1. `tests/unit/energy.test.ts` — Golden contracts **A1, A2, A3, A4, A5, A6** + edge cases (piecewise `kT` boundary clamping at `-30 °C` & `+40 °C`, `loadW = 0` returning `null`, `hasSelfHeating = true` unblocking `-5 °C` charge, `strict` vs `basic` vs `custom` mode ordering, low-load `< 3W` auto-shutoff warning, empty inverter load list).
2. `tests/unit/tariffs.test.ts` — Golden contracts **B1, B2, B3, B4, B5** + edge cases (`supplier_rounded` `1.73 / 1.05` vs `kmu_exact` `1.728 / 1.056` vs `custom`, summer season ignoring electric heating, consumption `<= 2000 kWh` 100% preferential, zero kWh, veteran discount exceeding meter cost clamped to `0`).
3. `tests/unit/resources.test.ts` — Golden contracts **C1, C2, C3, C4** + edge cases (month-end clamping `2026-11-30 + 3m -> 2027-02-28`, AGM high self-discharge shortening check interval to 1–2 mo, `household_min` vs `kmu_261`, `tapWaterAgeHours = 24` still valid vs `24.1` expired, bottleneck with `null` contours and tie-breaking, `.ics` multi-byte Ukrainian Cyrillic & emoji line folding strictly `<= 75` UTF-8 bytes with valid UTF-8 decoding).
4. `tests/unit/state.test.ts` — `importAppStateJson` security tests (`> 100 KB` rejection, `__proto__` / `constructor` / `prototype` pollution immunity, `NaN`/`Infinity`/negative clamping, wrong `schemaVersion`, unknown enum fallback), `parseHashPreset` allowlist validation, `?preset=` rejection.

Run `npm run test:unit` and record the RED failure output.

### Phase 2 — GREEN (Pure Implementations)
Implement zero-dependency TypeScript modules:
1. `src/core/energy/{types.ts,index.ts}`
2. `src/core/tariffs/{types.ts,index.ts}`
3. `src/core/resources/{types.ts,index.ts}`
4. `src/core/state/{schema.ts,presets.ts}`

Run `npm run test:unit` until 100% GREEN.

### Phase 3 — REFACTOR
Verify zero `any`, zero DOM/React/`Date.now()` imports in `src/core/`, strict `npx astro check` pass.

---

## Milestone 3: UA/RU/EN Localizations & Zero-JS Compliance Pages

### Goal
Build flat strongly-typed i18n dictionaries (`uk`, `ru`, `en`), OLED Dark / High-Contrast Light CSS architecture, SEO-complete `BaseLayout.astro`, and `0 KB JS` compliance pages.

### Files to Create
1. `src/core/i18n/{types.ts,uk.ts,ru.ts,en.ts}` — Complete flat dictionaries covering all UI copy, formulas, safety warnings, Privacy Notice, About, 404, and footer humanitarian banner.
2. `src/styles/global.css` — Tailwind v4 entry, OLED Dark (`#000000`) default CSS custom properties, High-Contrast Light tokens (both `[data-theme="high-contrast-light"]` and pure-CSS `:root:has(#css-theme-light:checked)` for `0 KB JS` pages), `tabular-nums`, `prefers-reduced-motion`, WCAG 2.1 AA contrast (`>= 4.5:1`), `min-h-12 min-w-12` (`48×48 px`) tap target utilities.
3. `src/layouts/BaseLayout.astro` — Full `<head>` with `hreflang` (`uk`, `ru`, `en`, `x-default`), `canonical`, OpenGraph, clean JSON-LD (`WebApplication` / `Article`), system fonts, pure-CSS theme toggle on static pages (`allowScripts={false}`), optional anti-FOUC inline script ONLY when `allowScripts={true}` (App Shell).
4. `src/components/static/{Footer.astro,DsnsWarning.astro,MiaGasMemo.astro,IconSprite.astro}` — Inline SVG sprite `<= 2 KB`, single neutral humanitarian banner strictly in `Footer.astro` & `/[lang]/about/`.
5. Static pages (`0 KB JS`):
   - `src/pages/index.astro` (static entry/redirect to `/uk/`)
   - `src/pages/404.astro`
   - `src/pages/[lang]/privacy/index.astro` (Art. 13 GDPR with `MAINTAINER_NAME`, `PRIVACY_EMAIL`, Cloudflare Art. 6(1)(f), AEPD link)
   - `src/pages/[lang]/about/index.astro` (Apache-2.0 `AS IS`, methodology, humanitarian banner)

### Verification Gate
- `npx astro check`
- `npm run build` — verify `postbuild-csp-and-budget.mjs` confirms **`0 KB JS`** (`0` `<script>` tags) on `/index.html`, `/404.html`, `/[lang]/privacy/`, and `/[lang]/about/`.

---

## Milestone 4: Mobile-First App Shell, React 19 Islands, Mode Tabs & `.ics` Export

### Goal
Deliver the complete interactive offline-first App Shell at `src/pages/[lang]/index.astro` with React 19 (`client:load`), strict accessibility, transparent `<details>` formulas, and local-only persistence.

### Components to Build (`src/components/app/`)
1. `AppShell.tsx` — `useReducer` + Context, loads/saves `energokompas:state:v1`, processes `#preset=...` on mount and immediately cleans URL with `history.replaceState`, registers PWA Service Worker via `virtual:pwa-register` (`registerType: 'prompt'`) with accessible update notification banner, listens to `online`/`offline` events.
2. `TopBar.tsx` — Sticky top bar: offline status pill, `UK / RU / EN` locale switcher, OLED Dark / High-Contrast Light toggle, settings drawer/modal (`⚙`) with local JSON export, hardened JSON import (`<= 100 KB`), and «Очистити всі локальні дані» confirmation button.
3. `BottleneckStrip.tsx` — Sticky 3-contour readout (`Світло ч · Зв'язок xPON ч · Вода питна дн.`) highlighting the active bottleneck contour with `tabular-nums`.
4. `ModeTabs.tsx` & `FormulaDetails.tsx` — Accessible `role="tablist"` with roving arrow-key navigation, `>= 48×48 px` tap targets, non-default deviation badge + 1-click reset button, and expandable `<details>` («Як це пораховано») under every calculation card.
5. `EnergyTab.tsx` — Station/powerbank inputs, `Базовий | Суворий | Власні коефіцієнти` tabs, AC vs DC dual-range card (`Консервативно — Реалістично` + DC gain %), Inverter Continuous/Surge verifier, ERB% & `survivableOutages` panel (with `<= 0 °C` cold-charge lockout alert), `9V/12V` & USB-C PD Cable Compatibility Wizard (with mandatory `DCV` multimeter callout), Gas Boiler reference checklist + adjacent Red DSNS Safety Block.
6. `TariffsTab.tsx` — CMU No. 1245 expiration check banner (from `2027-05-01`), `Точні коеф. КМУ | Таблиця постачальника | Власні ставки` tabs, winter electric heating toggle (`01.10–30.04`, `2000 kWh`), 1/2/3-zone comparison table, `N > 5P` indicator, 2-zone meter payback presets (0 UAH, parameterization, DTEK `3999/6999` + veteran discount, YASNO), Synergy A+B arbitrage vs blackout night recharge card.
7. `ResourcesTab.tsx` — Off-season battery storage card (auto-linked to Module A chemistry, BMS calibration memo), Water Reserve Calculator (`Побутовий мінімум` vs `КМУ № 261`, heatwave `>= 30 °C` `×2`, `Питна | +Приготування | Повна норма НС` tabs, 24 h tap-water barrier alert), 2-tier `.ics` reminder export (Web Share API with `File` for iOS Safari PWA + `Blob` download fallback), and static DSNS / MIA Order No. 1417 §2.11 memo.
8. `GuidesTab.tsx` — Lists evergreen guides for active locale + **«Зберегти всі гайди офлайн»** button caching all guide routes and local SVGs into Workbox runtime cache `energokompas-guides-v1`.
9. `src/pages/[lang]/index.astro` — Passes ONLY active locale dictionary + guide metadata to `<AppShell client:load />`.

### Verification Gate
- `npm run test:unit`
- `npx astro check`
- `npm run build` — verify App Shell `precache` remains `<= 200 KB gzip` (target `<= 150 KB`) and inline script `sha256` CSP hashes inject cleanly.

---

## Milestone 5: Evergreen Blog (3 Guides × 3 Locales), E2E Suite & Release Sign-Off

### Goal
Author the 3 compliant evergreen guides across `uk`, `ru`, and `en` with local SVG diagrams, implement full Playwright E2E Zero-Egress/Offline/Accessibility tests on `wrangler dev`, pass `npm run verify`, and deliver final release documentation.

### Deliverables
1. **Local SVG Diagrams (`public/guides-svg/`):**
   - `xpon-dc-vs-ac.svg` (inverter idle loss vs direct 12V DC flow)
   - `multimeter-dcv-polarity.svg` (center-positive barrel plug `DCV` check diagram)
   - `arbitrage-vs-night-recharge.svg` (cycle degradation vs sunk blackout recharge comparison)
2. **Evergreen Guides (`src/content/guides/{uk,ru,en}/`, 9 MDX/MD files total):**
   - `12v-dc-vs-230v-ac-xpon.md` (CTA `#preset=xpon-12v-dc`)
   - `cable-9v-12v-pd-multimeter.md` (CTA `#preset=cable-pd-check`)
   - `tariff-arbitrage-vs-night-recharge.md` (CTA `#preset=tariff-night-recharge`)
   - Rendered via `src/pages/[lang]/guides/[slug].astro` with strictly `0 KB JS`, Zod compliance validation, and neutral non-prescriptive sources.
3. **Playwright E2E Suite (`tests/e2e/`):**
   - `zero-egress-offline.spec.ts`:
     - Intercepts ALL network requests across `/uk/`, `/ru/`, `/en/`, `/uk/privacy/`, `/uk/about/`, `/uk/guides/*`: asserts **0 requests** to any external origin.
     - Asserts HTTP security headers from `dist/_headers` served via `wrangler dev` (strict CSP without `'unsafe-inline'` in `script-src`, `Permissions-Policy`, `Referrer-Policy: no-referrer`, `X-Content-Type-Options: nosniff`, `Cache-Control: no-cache` on `/sw.js`).
     - Navigates via `/uk/#preset=xpon-12v-dc`: asserts preset applies AND `window.location.hash === ''` immediately via `history.replaceState`.
     - Clicks «Зберегти всі гайди офлайн», switches context to `offline: true`, reloads App Shell and opens a cached guide article, verifies full offline functionality and calculations.
   - `a11y.spec.ts`:
     - Runs `@axe-core/playwright` (`wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`) on App Shell, Privacy, About, and Guide pages in BOTH **OLED Dark** and **High-Contrast Light** themes — asserts `0` violations.
     - Checks tap target dimensions (`>= 48×48 px`) on primary navigation/tab controls.
4. **Full Verification & Final Acceptance Report:**
   - Run `npm run verify` end-to-end against `wrangler dev`.
   - Report exact App Shell precache size in KB gzip, Zero-JS confirmation, Playwright results, and step-by-step Cloudflare Workers Static Assets deployment checklist (RUM / Rocket Loader / Email Obfuscation disabled, Customer DPA accepted, `privacy@example.invalid` replacement reminder).
