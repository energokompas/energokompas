# AGENTS.md — «Домашній енергокомпас» (Home Energy Compass)

Permanent project guardrails for all Antigravity IDE / coding agent sessions.
Canonical specs: `docs/SPEC.md`, `docs/COMPLIANCE.md`, `docs/ARCHITECTURE.md`, `docs/IMPLEMENTATION_PLAN.md`.

---

## 1. Mission & Locked Tech Stack (Do NOT Alter Without Explicit Approval)

- **Product:** 100% client-side, offline-first static PWA + evergreen blog for residents of Ukraine.
- **License:** Apache-2.0 (`AS IS`), strictly non-commercial FOSS maintained by an individual in Spain (EU).
- **Single Source of Truth for Maintainer/Domain:** `src/core/config/site.ts` (`MAINTAINER_NAME`, `PRIVACY_EMAIL`, `SITE_URL`). Never hardcode email/domain elsewhere.
- **Framework:** Astro 7 (`output: 'static'`, NO `@astrojs/cloudflare` adapter) + React 19 Islands (`@astrojs/react`, `client:load` ONLY on `/[lang]/index.astro` App Shell; stay on React 19 and leverage modern React capabilities).
- **TypeScript:** `strict: true`, `noUncheckedIndexedAccess: true`, `verbatimModuleSyntax: true`. Zero `any`.
- **Styling:** Tailwind CSS v4 (`@tailwindcss/vite`) + CSS custom properties. Strictly **2 Adaptive Themes** (High-Contrast Light `#f4f5f7` default everywhere + manual Soft Dark `#121212` / `#F1F5F9` anti-halation toggle for 60+), `prefers-reduced-motion`, WCAG 2.2 AA / ДСТУ EN 301 549:2022 (contrast `>= 4.5:1`, tap targets `>= 48×48 px`).
- **Fonts:** System stack (`system-ui`, `0 KB`) + `font-variant-numeric: tabular-nums`. Zero web fonts.
- **State / i18n / Icons:** Native React `useReducer` + Context, flat typed TS dictionaries `src/core/i18n/{uk,ru,en}.ts` (pass ONLY active locale to React island), inline SVG sprite (`<= 2 KB`). NO Redux, Zustand, `i18next`, `dayjs`, `date-fns`, or icon libraries.
- **PWA (`workbox-build`, `registerType: 'prompt'`):**
  - `precache`: App Shell ONLY (`<= 200 KB gzip` hard limit, target `<= 150 KB`). Exclude `/guides/*`, `/guides-search.js`, `/privacy/*`, `/print-pack/*`, and `/about/*`.
  - `runtimeCaching` (`StaleWhileRevalidate`): `/guides/*`, `/guides-search.js`, `/privacy/*`, `/print-pack/*`, `/about/*` (articles, categories, pagination, legal & print pages strictly `0 KB JS`, cached via «Зберегти всі гайди офлайн» button in App Shell).
- **Hosting:** Cloudflare Workers Static Assets (`wrangler.jsonc` ONLY `assets.directory: "./dist"`, NO `main`, NO Worker code, NO `observability`) + `public/_headers`.

---

## 2. Devil's Advocate Security & Compliance Law

If ANY requested feature, package, edit, or copy enters the **RED ZONE**, **STOP IMMEDIATELY**, cite the statute/risk, and propose a **GREEN ZONE** alternative.

### RED ZONE (Permanently Forbidden — Blocks Build & Merge)
1. **[EU PLD 2024/2853, EU CRA 2024/2847, Spain LSSI-CE]:** Monetization, subscriptions, ads, affiliate/referral links (`utm_`, `ref=`, `aff`, marketplaces), personal developer donations (Patreon, BuyMeACoffee, Ko-fi, GitHub Sponsors, Monobank jars, crypto), brand/model recommendations, maintainer home address or Spanish NIF.
2. **[GDPR / RGPD / LOPDGDD / *Breyer* C-582/14]:** Backend code, databases, APIs, contact forms, collecting PII, ANY external network egress (Google Fonts, external CDNs, analytics, Cloudflare RUM `/cdn-cgi/rum`, Rocket Loader, tracking pixels, non-technical cookies, `<iframe>`, YouTube/Telegram embeds, external `<img>`), `?preset=` query parameters.
3. **[Spanish Código Civil Arts. 1902 & 1102, EU MDR / MDCG 2019-11 Rev. 1]:** Imperative/prescriptive phrasing («Підключіть так», «Сміливо переходьте»), 230 V panel wiring diagrams, 230 V cable sizing, male-to-male «вилка–вилка» cords, DIY neutral-ground bonding («занулення»), medical life-support devices (CPAP/СИПАП, oxygen concentrators, ventilators/ИВЛ), medication lists/dosages, expired-food advice, drinking poured/tap water `> 24 h`.
4. **[OPSEC — Criminal Code of Ukraine Art. 114-2]:** Outage/shelter/«Пункти незламності»/well maps, inputs/storage for cities/districts/addresses/queue numbers/substations, Geolocation API, crowdsourced power status, photo uploads, grid-monitoring APIs, news/strike chronicles, geo-tied blog articles.

### GREEN ZONE (Mandatory Invariants)
1. Neutral educational framing («Довідково-навчальний симулятор (AS IS)», «орієнтовний діапазон», open `<details>` formulas).
2. Hardened `dist/_headers`: postbuild `sha256` hashes for inline scripts (`script-src 'self' 'sha256-...'`, ZERO `'unsafe-inline'`), strict `Permissions-Policy`, `Referrer-Policy: no-referrer`, `X-Content-Type-Options: nosniff`, `Cache-Control: no-cache` on `/sw.js`.
3. Art. 13 GDPR Privacy Notice on `/[lang]/privacy/` (`0 KB JS`) with `MAINTAINER_NAME`, `PRIVACY_EMAIL`, Cloudflare Art. 6(1)(f) IP disclosure (Customer DPA + EU–US DPF), and AEPD complaint link (`https://www.aepd.es`).
4. One static neutral humanitarian banner STRICTLY in `<footer>` and `/[lang]/about/` (UNITED24 Medical Aid & Humanitarian Demining + Ukrainian Red Cross, with non-intermediation disclaimer).
5. Point-of-action safety warnings: red DSNS electrical block, `DCV` multimeter check in Cable Wizard, `<= 0 °C` LiFePO4/NMC charge lockout & `+1…+5 °C` LiFePO4 caution, AGM `<= 0 °C` freeze warning, 24 h poured-water barrier (DSanPiN 2.2.4-171-10 §3.12), static DSNS / MIA Order No. 1417 (§§2.11, 2.14, 5.7) + MIA Order No. 67 (27.01.2026) + DBN V.2.5-20:2018 §12.52 gas/fuel/generator memo, medical device exclusion.
6. Local-only `localStorage` (`energokompas:state:v1`) with hardened JSON import (`<= 100 KB`, anti-`__proto__`/`constructor`, numeric clamping), local export, and «Очистити всі локальні дані».
7. Blog-to-calculator deep links strictly via `#preset=...` (cleared immediately via `history.replaceState`).
8. **External Links & Action Buttons Invariant (Security + Accessibility + SEO + GEO):** Every external link/button MUST use `https://` without tracking/referral parameters, `rel="noopener noreferrer nofollow"` (including `nofollow` on EVERY external link so zero SEO link equity is transferred externally, while keeping `rel="noopener noreferrer"` when `target="_blank"`), descriptive anchor text (never bare "here"), explicit new-tab indication (`aria-hidden="true">↗` + screen-reader notice), `>= 48×48 px` tap target for button-styled links, `>= 4.5:1` contrast, `cursor: pointer` on every link/tab/button/interactive control, and authoritative primary official/government sources (`zakon.rada.gov.ua`, `dsns.gov.ua`, `moz.gov.ua`, `mvs.gov.ua`, `cip.gov.ua`, `aepd.es`, `fsis.usda.gov`, `eur-lex.europa.eu`) backed by structured `JSON-LD` `citation` metadata.
9. **Natural Editorial Hygiene (`[NO-LONG-DASH]`, `[NO-EMOJI]`, `[I18N-HYGIENE]`):** Em-dashes (`U+2014`), en-dashes (`U+2013`), emojis, decorative check/cross glyphs, generic "Quick Answer" template H2s, and raw ASCII operators/jargon (`->`, `<=`, `>=`, `#s=`, `#preset`, `0 KB JS`) in UI/guide copy are strictly forbidden across `src/` and `public/` (enforced in CI by `npm run lint:guides`).

---

## 3. SDD + TDD + Milestone Engineering Protocol

1. **Spec First:** Never alter math or state schemas without updating `docs/SPEC.md` / `docs/ARCHITECTURE.md` first.
2. **Strict TDD for `src/core/`:** Write/update failing Vitest specs (RED) covering Golden Contracts A1–A6, B1–B5, C1–C4 and edge cases before implementing pure functions (GREEN), then refactor cleanly.
3. **Pure Core Rule:** Zero imports of React, Astro, DOM, `window`, `localStorage`, or `Date.now()` inside `src/core/`.
4. **Zero-JS Static Rule:** `/[lang]/privacy/`, `/[lang]/about/`, `/[lang]/print-pack/`, `/[lang]/guides/[slug]/`, `/[lang]/guides/category/[cluster]/`, `/[lang]/guides/page/[page]/`, `/404.html`, and `/` MUST emit literally `0` executable `<script>` tags and `0 KB` JS. `/[lang]/guides/` (blog index) permits strictly ONE `<= 4 KB` same-origin passive script (`/guides-search.js`, `defer`) for local offline search without `?q=` URL queries.
5. **Green Zone v2.0 Boundaries:** Never implement preset medication lists/dosages, 220 g apartment gas canister calculators, city/address/queue/outage maps, or external APIs.
6. **Mandatory Release Gate (`npm run verify`):**
   - `npm run test:unit` (Vitest Golden Suite)
   - `npm run lint:guides` (Compliance/OPSEC linter)
   - `npx astro check` (Strict TS/Astro check)
   - `npm run build` (`astro build` + postbuild CSP `sha256` / Zero-JS / `<= 200 KB gzip` budget)
   - `npm run test:e2e` (Playwright on `wrangler dev`: Zero-Egress, `_headers`, offline mode, `#preset=`, Axe WCAG 2.1 AA in both themes)
