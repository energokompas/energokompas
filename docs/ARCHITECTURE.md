# «Домашній енергокомпас» — Software Architecture Specification v5.6.1

---

## 1. Architectural Principles

1. **100% Static, Zero-Backend Edge Delivery:** Astro 7 (`output: 'static'`, NO `@astrojs/cloudflare` adapter) deployed purely as static files on **Cloudflare Workers Static Assets** (`https://energokompas.org`).
2. **Minimal Hydration Island:** React 19 (`@astrojs/react`) mounts with `client:load` **exclusively** on the calculator App Shell (`/[lang]/index.astro`). All compliance pages (`/[lang]/privacy/`, `/[lang]/about/`, `/[lang]/print-pack/`, `/404.html`, `/`) and all evergreen blog articles, categories, and pagination pages (`/[lang]/guides/[slug]/`, `/[lang]/guides/category/[cluster]/`, `/[lang]/guides/page/[page]/`) ship **strictly `0 KB JS`** (zero `<script>` tags, zero bundled JS). The `/[lang]/guides/` blog index permits strictly ONE passive same-origin `/guides-search.js` (`<= 4 KB`, `defer`, `ё -> е` folding, zero React, zero `?q=`).
3. **Pure Math Core Isolation:** `src/core/` has ZERO dependencies on React, Astro, DOM, `window`, `localStorage`, or system clock. Every function is pure, deterministic, and unit-tested under Vitest.
4. **Zero Third-Party Runtime Bloat:** No Redux/Zustand, no `i18next`, no `dayjs`/`date-fns`, no icon packages, no web fonts. System font stack (`system-ui`, `tabular-nums`), native React `useReducer` + Context, flat typed TypeScript i18n dictionaries (split lazily into `AppDict` + lazy `tariffs/` + lazy `resources/` + lazy `osbb/`), inline SVG sprite (`<= 2 KB`), true `role="dialog" aria-modal="true"` overlays (`EmergencyCardDialog`, `#mobile-nav-drawer`), and sticky `10s` Undo toast on `#preset=` / `#s=`.
5. **Two-Theme Adaptive Visual System:** Default **High-Contrast Light (`#f4f5f7`)** across every route + manual **Soft Dark (`#121212` / `#F1F5F9`)** toggle (CSS-only `:root:has(#css-theme-dark:checked)` on Zero-JS static pages, `aria-pressed` synced in `TopBar`), no guide count badges in UI/navigation.
6. **Hard Offline & Size Discipline:** Total Workbox App Shell `precache` strictly **`<= 200 KB gzip`** (target `<= 150 KB gzip`, `v5.5.0`: **`~147 KB gzip`** across `16` entries by lazy-loading `QuickSetupWizard`, `EnergyEngineerSections`, `EmergencyCardDialog`, `FooterSettings`, secondary tabs + their `tariffs/`, `resources/`, and `engineer/` i18n chunks, `v2.*`, `tco`, `solidFuel`, and splitting `src/styles/blog.css`). Secondary chunks and `/osbb` warm via `CacheFirst` runtime caches (`-v2`, purging legacy `-v1` caches on activate) on `navigator.serviceWorker.ready`. Blog guides, `_astro/blog.*.css`, `.md` mirrors, print packs, and search index remain excluded from initial `precache` and cached via `StaleWhileRevalidate` + top Offline Shield / «Зберегти всі гайди офлайн». Hydrated client-only `uiMode` / `theme` / `fontScale` preferences transition cleanly from the static Light/Simple SSR shell.

---

## 2. Repository Structure

```text
energocompass/
├── AGENTS.md                           # Permanent Antigravity IDE guardrails (< 24 KB)
├── GOVERNANCE.md                       # Non-commercial FOSS governance declaration
├── .agents/
│   └── rules/
│       └── energokompas-guardrails.md  # Workspace rule pointer for Antigravity
├── .github/
│   └── workflows/
│       ├── ci.yml                      # Full CI quality gates (verify pipeline)
│       └── link-check.yml              # Weekly external official-source link audit
├── LICENSE                             # Apache-2.0
├── package.json                        # Astro 7, React 19, Tailwind v4, workbox-build, Vitest, Playwright
├── tsconfig.json                       # strict, noUncheckedIndexedAccess, verbatimModuleSyntax
├── astro.config.mjs                    # Astro 7 static + React 19 + Tailwind v4 + manual chunks
├── wrangler.jsonc                      # Static assets ONLY (html_handling: force-trailing-slash, no main, no observability)
├── vitest.config.ts
├── playwright.config.ts
├── docs/
│   ├── SPEC.md
│   ├── COMPLIANCE.md
│   ├── ARCHITECTURE.md
│   ├── IMPLEMENTATION_PLAN.md
│   ├── PROJECT_CONTEXT_FOR_AUDIT.md    # Self-contained snapshot & prompt for Deep Research audits
│   └── regulatory/                     # EU MDR Non-MDSW qualification + GDPR Art. 30 RoPA
├── public/
│   ├── .well-known/security.txt        # RFC 9116 vulnerability disclosure notice
│   ├── _headers                        # Base security headers template (enriched postbuild)
│   ├── _redirects                      # 301 / -> /uk/ static entry redirect
│   ├── favicon.svg
│   ├── guides-search.js                # Passive <= 4 KB offline search script for /[lang]/guides/ ONLY
│   ├── manifest.webmanifest            # PWA manifest (theme_color/background_color: #f4f5f7)
│   ├── icons/                          # Local PWA icons (192x192, 512x512, maskable)
│   ├── og/                             # 24 static 1200x630 OpenGraph cards
│   └── guides-svg/                     # Local static SVG diagrams for guides
├── scripts/
│   ├── generate-og.mjs                 # Static OG PNG card generator
│   ├── generate-sw.mjs                 # Direct workbox-build SW generator (precache + runtimeCaching)
│   ├── lint-guides.mjs                 # Red-Zone / OPSEC / URL / schema / OSBB / nofollow compliance linter
│   └── postbuild-csp-and-budget.mjs    # Inline script sha256 -> dist/_headers, 0-JS + /guides-search.js gate, <=200KB gzip
├── src/
│   ├── core/
│   │   ├── config/
│   │   │   ├── site.ts                 # Single source of truth: MAINTAINER_NAME, PRIVACY_EMAIL, SITE_URL
│   │   │   ├── programs.ts             # Program deadlines (CMU tariffs, DTEK veteran discount, SvitloDIM)
│   │   │   └── caches.ts               # Named Workbox CacheStorage keys
│   │   ├── blog/
│   │   │   └── categories.ts           # 7 topical clusters for magazine blog & static category pages
│   │   ├── seo/
│   │   │   └── ogCluster.ts            # Cluster-to-OG artwork mapping
│   │   ├── energy/
│   │   │   ├── index.ts                # Usable energy, kT, powerbank, AC/DC autonomy, inverter, ERB, cable wizard
│   │   │   ├── powerReturnTimer.ts     # Pure 5-min post-outage surge stabilization timer
│   │   │   └── types.ts
│   │   ├── tariffs/
│   │   │   ├── index.ts                # CMU 1245 tariffs, 1/2/3-zone, heating, payback, A+B synergy
│   │   │   └── types.ts
│   │   ├── resources/
│   │   │   ├── index.ts                # Storage planner, KMU 261 water + 24h barrier, bottleneck, RFC 5545 .ics
│   │   │   ├── hydroaccumulator.ts     # Pure Boyle-Mariotte borehole tank reserve estimator
│   │   │   ├── waterTimer.ts           # Pure 24h poured-water timer (DSanPiN 2.2.4-171-10)
│   │   │   └── types.ts
│   │   ├── v2/
│   │   │   ├── index.ts                # Generator fuel/E10/rotation, 24h timeline, FIFO, FDA/USDA timer, room cooling
│   │   │   ├── dewPoint.ts             # Alduchov-Eskridge dew point & ISO 13788 mold risk
│   │   │   ├── osbbShare.ts            # Integer kopeck OSBB share calculator (Art. 20/21, gross-up, 2027 grants)
│   │   │   ├── osbbGeneratorCost.ts    # OSBB 1h generator OPEX/CAPEX cost isolation (Art. 133.4 NKU)
│   │   │   ├── osbbGeneratorSite.ts    # MIA No. 67/1417 & MOH No. 463 generator site validator
│   │   │   ├── osbbFormatters.ts       # Zero-Markdown Viber/Telegram share formatters
│   │   │   └── types.ts
│   │   ├── state/
│   │   │   ├── index.ts                # Public state module barrel
│   │   │   ├── schema.ts               # AppStateV1, defaults, safe JSON parse/import/clamp, #preset= parser
│   │   │   ├── presets.ts              # Allowlisted hash presets
│   │   │   └── snapshot.ts             # Compact #s=v1/... snapshot codec + Parents 60+ Viber/TG share formatter
│   │   └── i18n/
│   │       ├── types.ts                # Flat strongly-typed dictionary interface
│   │       ├── glossary.json           # Canonical cross-locale numbers & safety terminology
│   │       ├── index.ts                # Locale helpers & Intl.PluralRules wrappers
│   │       ├── uk.ts / ru.ts / en.ts   # Active locale UI dictionaries
│   │       └── osbb/{uk,ru,en}.ts      # Lazy OSBB dictionaries
│   ├── content.config.ts               # Astro 7 Content Layer API + Zod v4 compliance schema
│   ├── content/guides/{uk,ru,en}/      # 30 evergreen guides × 3 locales (90 HTML + 90 .md mirrors)
│   ├── styles/
│   │   └── global.css                  # Tailwind v4 + High-Contrast Light / Soft Dark tonal tokens + .ek-slider
│   ├── layouts/
│   │   └── BaseLayout.astro            # SEO hreflang/canonical/OG/JSON-LD, 0-JS static & blog shell
│   └── components/
│       ├── static/                     # Pure Astro (0 KB JS) components
│       │   ├── BlogView.astro          # Magazine blog index, featured card, sidebar, category & page views
│       │   ├── Footer.astro            # Compact 2-col footer + humanitarian banner + horizontal nav
│       │   ├── DsnsWarning.astro       # Red electrical safety block
│       │   ├── MiaGasMemo.astro        # Static DSNS / MIA Order No. 1417 / No. 67 / DBN safety memo
│       │   └── IconSprite.astro        # Inline SVG sprite <= 2 KB
│       ├── osbb/
│       │   └── OsbbToolsHub.tsx        # Lazy React chunk for OSBB apartment share, generator cost & site checks
│       └── app/                        # React 19 Island (loaded ONLY on /[lang]/index.astro)
│           ├── AppShell{,Uk,Ru,En}.tsx # Root useReducer + Context + localStorage + #preset=/#s= + SW + shields
│           ├── TopBar.tsx              # Compact <=65px nav (Калькулятор | Гайди | Друк A4), A+, lang, theme, drawer
│           ├── BottleneckStrip.tsx     # Mobile/tablet <1024px 3-contour bar (hidden on desktop; water in Hero)
│           ├── EnergyTab.tsx           # 2-col split: presets/battery/AC vs DC, Hero KPI + water vital, ERB, solar
│           ├── EnergyCableBoilerSection.tsx / EnergyV2Accordions.tsx / AlertBanner.tsx
│           ├── TariffsTab.tsx          # 2-col split: CMU 1245 1/2/3-zone, heating, payback, A+B synergy
│           ├── ResourcesTab.tsx        # Unified 2-col split: Water & fridge | Generator & home | Будинок / ОСББ
│           ├── ResourcesFifoSection.tsx / ResourcesRoomCoolingSection.tsx / FooterSettings.tsx
│           ├── GuidesTab.tsx           # Offline batch cache trigger («Зберегти всі гайди офлайн») + quick links
│           └── FormulaDetails.tsx / ModeTabs.tsx / NumericInput.tsx / SmartAccordion.tsx
│   └── pages/
│       ├── index.astro                 # 0 KB JS static entry redirect to /uk/
│       ├── 404.astro                   # 0 KB JS offline-cached 404 page
│       ├── llms.txt.ts / robots.txt.ts / sitemap.xml.ts
│       └── [lang]/
│           ├── index.astro             # App Shell host (ONLY page with client:load React island)
│           ├── guides-meta.json.ts     # Static local JSON metadata for offline guides
│           ├── privacy/index.astro     # 0 KB JS Art. 13 GDPR Privacy Notice
│           ├── about/index.astro       # 0 KB JS About, Apache-2.0 AS IS, Humanitarian banner
│           ├── print-pack/index.astro  # 0 KB JS duplex A4 print pack
│           └── guides/
│               ├── index.astro         # Magazine Blog index (+ /guides-search.js <= 4 KB)
│               ├── page/[page].astro   # 0 KB JS static pagination (/page/2/, /page/3/)
│               ├── category/[cluster].astro # 0 KB JS static category archive (7 clusters × 3 locales)
│               ├── [slug].astro        # 0 KB JS guide article (max-w-3xl prose, diagram below, #preset= CTA)
│               └── [slug].md.ts        # Clean Markdown mirror for AI/LLM & plain-text readers
└── tests/
    ├── unit/                           # Vitest TDD suite (8 files, 85 tests)
    │   ├── blog.test.ts                # Magazine blog clusters, pagination & /guides-search.js guards
    │   ├── energy.test.ts              # Golden A1–A6 + edge cases
    │   ├── tariffs.test.ts             # Golden B1–B5 + edge cases
    │   ├── resources.test.ts           # Golden C1–C4 + edge cases
    │   ├── state.test.ts               # JSON import hardening (__proto__, >100KB, clamp) + #preset= / #s=
    │   ├── v2.test.ts                  # E10, 24h timeline, FIFO, fridge timer, room cooling, solar Voc
    │   ├── osbb.test.ts                # OSBB integer kopecks share, OPEX/CAPEX, backup, formatters
    │   └── v32.test.ts                 # Power-return timer, dew point, hydroaccumulator, E10 conservation, site
    └── e2e/
        ├── header.spec.ts              # TopBar navigation, mobile overflow, A+ scale, theme defaults
        ├── v11-v20.spec.ts             # Dual-level UX, OSBB hub, print targets, blog links
        ├── zero-egress-offline.spec.ts # Zero external requests, _headers, offline mode, #preset= cleanup
        └── a11y.spec.ts                # @axe-core/playwright WCAG 2.2 AA in High-Contrast Light & Soft Dark
```

---

## 3. `AppStateV1` Schema & Local Storage Hardening

Storage key: **`energokompas:state:v1`** (strictly browser `localStorage`, zero PII, zero geo/location fields).

```ts
export type Locale = 'uk' | 'ru' | 'en';
export type ThemeMode = 'oled-dark' | 'high-contrast-light';
export type ActiveTab = 'energy' | 'tariffs' | 'resources' | 'guides';
export type UiMode = 'simple' | 'expert';
export type FontScale = 'normal' | 'lg';
export type BatteryChemistry = 'LiFePO4' | 'NMC' | 'AGM';
export type EnergyCoeffMode = 'basic' | 'strict' | 'custom';
export type TariffRoundingMode = 'kmu_exact' | 'supplier_rounded' | 'custom';
export type WaterPreset = 'kmu_261' | 'household_min';
export type WaterViewMode = 'drinking' | 'drinking_cooking' | 'full_emergency';

export interface AppStateV1 {
  readonly schemaVersion: 1;
  theme: ThemeMode;
  activeTab: ActiveTab;
  uiMode: UiMode;                      // default 'simple' (v2.6 dual-level UX)
  fontScale: FontScale;                // default 'normal', 'lg' = 118.75% (19px)
  energy: {
    coeffMode: EnergyCoeffMode;
    chemistry: BatteryChemistry;
    capacityWh: number;            // [10, 50000]
    dod: number;                   // [0.1, 1.0]
    soh: number;                   // [0.5, 1.0]
    tempC: number;                 // [-30, 50]
    hasSelfHeating: boolean;
    acEff: number;                 // [0.65, 0.98]
    dcEff: number;                 // [0.75, 0.99]
    idleW: number;                 // [0, 200]
    powerbankMah: number;          // [1000, 100000]
    powerbankCellV: number;        // [3.2, 3.85]
    powerbankEff: number;          // [0.65, 0.95]
    powerbankSoh: number;          // [0.5, 1.0]
    acLoadW: number;               // [1, 10000]
    xponLoadW: number;             // [1, 200]
    inverterContinuousW: number;   // [50, 20000]
    inverterSurgeW: number;        // [100, 40000]
    inverterLoads: Array<{
      id: string;
      labelKey: string;
      watts: number;               // [1, 10000]
      surgeMultiplier: number;     // [1, 10]
      enabled: boolean;
    }>;
    offHours: number;              // [0.5, 48]
    onHours: number;               // [0.5, 48]
    erbDrawW: number;              // [1, 10000]
    chargeMode: 'ac' | 'dc';
    acChargeW: number;             // [10, 10000]
    dcChargeW: number;             // [10, 10000]
    chargeEff: number;             // [0.65, 0.98]
    cable: {
      sourceType: 'usb_a_boost' | 'usb_c_pd' | 'dc_direct';
      targetVoltageV: 9 | 12;
      deviceRequiredA: number;     // [0.1, 10]
      usbAInputV: number;          // [4.5, 5.5]
      usbAMaxA: number;            // [0.5, 5.0]
      boostEff: number;            // [0.65, 0.95]
      supports12vPdo: boolean;
      ppsMaxV: number | null;
      pdMaxW: number;              // [5, 240]
      isMultiPort: boolean;
      cablePlug: '5.5x2.1' | '5.5x2.5';
      devicePlug: '5.5x2.1' | '5.5x2.5';
      cablePolarity: 'center_positive' | 'center_negative';
      devicePolarity: 'center_positive' | 'center_negative';
    };
  };
  tariffs: {
    roundingMode: TariffRoundingMode;
    isHeatingSeason: boolean;
    hasElectricHeating: boolean;
    peakKwh: number;               // [0, 50000]
    halfPeakKwh: number;           // [0, 50000]
    nightKwh: number;              // [0, 50000]
    customRates: {
      baseSingle: number;
      baseDay2: number;
      baseNight2: number;
      basePeak3: number;
      baseHalfPeak3: number;
      baseNight3: number;
      prefSingle: number;
      prefDay2: number;
      prefNight2: number;
      prefPeak3: number;
      prefHalfPeak3: number;
      prefNight3: number;
    };
    meterCostUah: number;          // [0, 100000]
    veteranDiscountUah: number;    // [0, 50000]
    billInputMode?: 'simple' | 'zones';
    nightSharePct?: 25 | 40 | 55;
    heatingThresholdMode?: 'marginal' | 'cliff';
    synergy: {
      stationPriceUah: number;     // [500, 1000000]
      ratedCycles: number;         // [100, 20000]
      avgSoh: number;              // [0.5, 1.0]
    };
  };
  resources: {
    storageStartSocPct: number;        // [10, 100]
    storageSelfDischargePerMo: number; // [0.1, 20]
    storageStartDateIso: string;       // YYYY-MM-DD
    waterPreset: WaterPreset;
    waterViewMode: WaterViewMode;
    adults: number;                    // [0, 50]
    childrenAndNursing: number;        // [0, 50]
    ambientTempC: number;              // [-20, 55]
    sealedBottledL: number;            // [0, 10000]
    tapDrinkingL: number;              // [0, 10000]
    tapWaterAgeHours: number;          // [0, 720]
    tapWaterFilledAtMs: number | null; // null | unix ms >= 0
    technicalWaterL: number;           // [0, 10000]
    petsWeightKg: number;              // [0, 200]
  };
  v2Reserved?: Record<string, never>;  // Reserved extension point; v2–v3.2 fields added below in backward-compatible normalizeAppState
}
```

> **Note on `v2.0–v5.2` Schema Extensions:** `AppStateV1` (`schemaVersion: 1`) defaults `theme` to `'high-contrast-light'`, adds `energy.{dcIdleW,peukertExponent,powerReturnStartedAtMs}` and nested `v2` (`generator`, `fuel`, `timeline`, `fifo`, `freezer`, `roomCooling`, `solar`, `osbbShare`, `osbbGen`, `osbbSite`) while remaining strictly backward-compatible through `normalizeAppState` numeric clamping and explicit field allowlisting in [`src/core/state/schema.ts`](../src/core/state/schema.ts).

### JSON Import Security Contract (`importAppStateJson`)
1. Reject payloads where `new TextEncoder().encode(raw).length > 100 * 1024` (`100 KB`).
2. Parse via custom `JSON.parse` reviver that rejects/strips forbidden prototype-pollution keys (`__proto__`, `constructor`, `prototype`) at every depth.
3. Validate `schemaVersion === 1` and construct a fresh `AppStateV1` object by explicitly whitelisting every known field (never `Object.assign` or `{ ...defaults, ...untrusted }`), clamping every numeric field to its safe bounds and checking enums against literal allowlists.
4. Never trust imported strings as HTML; render strictly via React text nodes.

---

## 4. i18n & Zero-JS Architecture

- **Dictionaries:** `src/core/i18n/{uk,ru,en}.ts`, all implementing the exact same `TranslationDict` TypeScript interface (missing keys fail `tsc` / `astro check` at build time!).
- **Single-Locale Hydration (Zero Props Bloat in `v3.2`):** `/[lang]/index.astro` passes ONLY lightweight locale identifier `lang` to `<AppShell client:load lang={lang} />` (eliminating `~20 KB` duplicate HTML `props` serialization). Inside the client bundle, `uk` is consolidated in precache while `ru`/`en` i18n and `guides` metadata load via lazy dynamic imports (`energokompas-locales-v1`) + Vite 8 / Rolldown `codeSplitting.groups`.
- **Cold Offline Multi-Locale UX (`v3.2`):** When offline (`!navigator.onLine`), `TopBar` probes `CacheStorage` for `/ru/` and `/en/` and marks uncached languages as unavailable offline; on first online visit to `/ru/` or `/en/`, idle background caching (`requestIdleCallback`) warms the active locale shell and dictionary caches, backed by `precacheFallback: { fallbackURL: '/uk/' }` in `workbox-build`.
  - **Zero-JS Static Pages (`0 KB JS`):**
    - `/[lang]/privacy/`, `/[lang]/about/`, `/[lang]/print-pack/`, `/[lang]/guides/[slug]/`, `/[lang]/guides/category/[cluster]/`, `/[lang]/guides/page/[page]/`, `/404.html`, and `/` use `BaseLayout.astro` with `allowScripts={false}` and strictly `0` executable `<script>` tags.
    - `/[lang]/guides/index.html` is a lightweight magazine blog index that permits strictly ONE passive static same-origin script (`/guides-search.js`, `<= 4 KB`, `defer`, `script-src 'self'`, zero React, zero network egress, zero `?q=` URL queries, excluded from App Shell `precache` and cached via `runtimeCaching`).
    - Theme support on static pages: defaults to **High-Contrast Light (`#f4f5f7`)** everywhere with a pure-CSS accessible Soft Dark toggle (`:root:has(#css-theme-dark:checked)`), guaranteeing both WCAG 2.2 AA themes work with **0 bytes of JavaScript**.
    - On `/[lang]/index.astro`, the React island persists theme choice in `localStorage` and syncs `<html data-theme="...">`, assisted by a tiny inline anti-FOUC theme-read `<script>` whose `sha256` hash is automatically injected into `dist/_headers`.

---

## 5. PWA & Workbox Caching Strategy (Direct `workbox-build`)

- **Registration Mode:** `skipWaiting: false`, registered directly inside `AppShell.tsx` (`navigator.serviceWorker.register('/sw.js')` + `SKIP_WAITING` message) so all static compliance/blog pages stay `0 KB JS` while SW scope `/` covers the entire origin.
- **Manifest:** Static `public/manifest.webmanifest`, `display: 'standalone'`, `theme_color: '#f4f5f7'`, `background_color: '#f4f5f7'`, local icons only.
- **Cache Registry (`src/core/config/caches.ts`):** `energokompas-tabs-v2`, `energokompas-osbb-v2`, `energokompas-guides-v2`, `energokompas-svg-v2`, `energokompas-static-v2`, `energokompas-locales-v2` (and `energokompas-fallback-v2` in `dist/sw.js`; SW `activate` deletes legacy `*-v1` caches).
- **Precache Manifest (Core Ukrainian App Shell Only, `<= 150 KB gzip`):**
  - Generated by `scripts/generate-sw.mjs` using `workbox-build` (`generateSW`, `sourcemap: false`).
  - Included: `/`, `404`, `uk/`, core `_astro/*.{js,css}` chunks for the primary `Energy` screen, `favicon.svg`, `icons/*`, `manifest.webmanifest`.
  - **Explicitly Excluded (`globIgnores`):** `ru/index.html`, `en/index.html`, `guides-search.js`, `**/guides/**`, `guides-svg/**`, `og/**`, `privacy/**`, `about/**`, `print-pack/**`, `_astro/ru.*.js`, `_astro/en.*.js`, `_astro/EnergyEngineerSections.*.js`, `_astro/EmergencyCardDialog.*.js`, `_astro/TariffsTab.*.js`, `_astro/ResourcesTab.*.js`, `_astro/GuidesTab.*.js`, `_astro/OsbbToolsHub.*.js`, `_astro/v2.*.js`, `_astro/programs.*.js`, `_astro/printTarget.*.js`, `_astro/blog.*.css` (all warmed via `CacheFirst` / `StaleWhileRevalidate` runtime caches).
  - **Hard Gzip Budget:** Total gzipped size of ALL precached assets **`<= 200 KB`** (soft engineering target **`<= 150 KB`**, verified `< 150 KB` in `v5.3`).
- **Runtime Caching (`runtimeCaching`):**
  - `energokompas-tabs-v2` (`CacheFirst`): secondary App Shell React/core/v2 chunks (`maxEntries: 32`).
  - `energokompas-osbb-v2` (`CacheFirst`): lazy `OsbbToolsHub` chunks (`maxEntries: 12`).
  - `energokompas-locales-v2` (`StaleWhileRevalidate`): `/ru/`, `/en/`, `_astro/ru.*.js`, `_astro/en.*.js`, `_astro/blog.*.css` (`maxEntries: 16`).
  - `energokompas-guides-v2` (`StaleWhileRevalidate`): `/{uk,ru,en}/guides/*`, `/{uk,ru,en}/guides-meta.json`, `/guides-search.js` (`maxEntries: 160`, cached via «Зберегти всі гайди офлайн»).
  - `energokompas-static-v2` (`StaleWhileRevalidate`): `/{uk,ru,en}/{privacy,about,print-pack}/` (`maxEntries: 20`).
  - `energokompas-svg-v2` (`StaleWhileRevalidate`): `/guides-svg/*.svg` (`maxEntries: 60`).

- **Headers Security Hardening (`v3.2`):** `public/_headers` enforces `Strict-Transport-Security: max-age=31536000; includeSubDomains` (deployed after verifying `www -> apex` `301` redirect) and `Cross-Origin-Resource-Policy: cross-origin` scoped to `/og/*` and `/icons/*`.
- **Focused Senior Mode (`v3.2` «Картка від родини»):** Selecting «Батькам 60+» or opening a `#s=v1/...` parent snapshot presents 3 oversized read-only bottleneck tiles, «Екстрена картка», 24h water timer, and 5-minute power-return timer while tucking editing controls behind a deliberate «Змінити налаштування» toggle.
- **Additional `v3.2` Pure Core Files:** `src/core/energy/powerReturnTimer.ts`, `src/core/resources/hydroaccumulator.ts`, `src/core/v2/dewPoint.ts`, `src/core/v2/osbbGeneratorSite.ts` (all 100% pure TypeScript, Vitest TDD).

---

## 6. Postbuild Security & Quality Gate Pipeline (`scripts/postbuild-csp-and-budget.mjs`)

Executed immediately after `astro build`:

1. **Zero-JS & Blog Search Enforcement on Static Pages:**
   - Scans `dist/404.html`, `dist/index.html`, `dist/{uk,ru,en}/{privacy,about,print-pack}/index.html`, `dist/{uk,ru,en}/guides/category/**/index.html`, `dist/{uk,ru,en}/guides/page/**/index.html`, and `dist/{uk,ru,en}/guides/<slug>/index.html`.
   - Fails build if ANY `<script` tag (except passive `application/ld+json`) or `modulepreload` JS link exists on those pages.
   - Scans `dist/{uk,ru,en}/guides/index.html` separately under `[BLOG-SEARCH-JS]`: permits strictly ONE external script tag `<script src="/guides-search.js" defer></script>` (`<= 4 KB`, zero inline `<script>`, zero `_astro/`, zero `modulepreload`).
2. **Inline Script `sha256` CSP Injection:**
   - Scans all remaining HTML files in `dist/` (i.e. App Shell pages) for `<script>...</script>` blocks without `src=`.
   - Computes exact `sha256-${base64}` digests for each inline script content.
   - Replaces the `{{INLINE_SCRIPT_HASHES}}` placeholder in `dist/_headers` so `script-src` becomes `script-src 'self' 'sha256-...'` (strictly NO `'unsafe-inline'`, NO `'unsafe-eval'`).
   - Verifies zero `'unsafe-inline'` in `script-src` and zero unhashed inline scripts.
3. **App Shell Precache Budget Verification:**
   - Reads the Workbox precache list generated in `dist/sw.js` (and verifies zero `/guides/` URLs leaked into precache).
   - Computes `zlib.gzipSync` byte size of every precached file and sums the total.
   - Fails build if total gzipped precache `> 200 * 1024` bytes (`200 KB`), and prints a per-category breakdown table (HTML, JS, CSS, Icons/Manifest).
4. **Zero-Egress Static Audit:**
   - Scans `dist/**/*.{html,js,css}` for forbidden external asset URLs (e.g. `fonts.googleapis.com`, `fonts.gstatic.com`, `cdn.jsdelivr.net`, `unpkg.com`, `youtube.com`, `t.me`, `/cdn-cgi/rum`, `?preset=`). Fails build on any match.
5. **External Link `nofollow` & Interactive `cursor: pointer` Standard (`v4.0`):**
   - `[EXT-LINK-NOFOLLOW]` in `scripts/postbuild-csp-and-budget.mjs` and `scripts/lint-guides.mjs` verifies that every external `<a href="https://...">` includes `rel="noopener noreferrer nofollow"` (preserving domain PageRank while keeping `JSON-LD` `citation` attribution).
   - `src/styles/global.css` organizes base tokens/rules inside `@layer base` and component classes inside `@layer components` with a 3-tier tonal surface hierarchy and global `cursor: pointer` on all links, tabs, buttons, `summary`, `label[for]`, `select`, checkboxes, radios, and sliders.

6. **Natural Editorial Hygiene Gate (`v5.3`):** `[NO-LONG-DASH]`, `[NO-EMOJI]`, `[I18N-HYGIENE]`, and `[NO-AI-HEADINGS]` in `scripts/lint-guides.mjs` forbid em-dashes, en-dashes, emojis/decorative glyphs, generic template H2s, and raw ASCII operators/jargon in `src/` and `public/`.

---

## 7. Full Verification Pipeline (`npm run verify`)

1. `npm run test:unit` — Vitest unit tests (Golden A1–A6, B1–B5, C1–C4 + state/import/preset edge cases).
2. `npm run lint:guides` — `scripts/lint-guides.mjs` (Red Zone copy, OPSEC, URL hygiene, brand neutrality, `?preset=` ban).
3. `npx astro check` — Strict TypeScript + Astro type checking (`strict`, `noUncheckedIndexedAccess`, `verbatimModuleSyntax`).
4. `npm run build` — `astro build && node scripts/postbuild-csp-and-budget.mjs` (CSP hashes, Zero-JS gate, `<= 200 KB gzip` gate).
5. `npm run test:e2e` — Playwright against local `wrangler dev` (Zero Network Egress, `_headers` verification, offline airplane mode, `#preset=` hash cleanup, `@axe-core/playwright` WCAG 2.2 AA in both High-Contrast Light & Soft Dark themes).
