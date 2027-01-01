# Домашній енергокомпас / Home Energy Compass (`v5.6.1`)

**100% client-side, offline-first static PWA & evergreen magazine blog (`AS IS`, Apache-2.0 FOSS) for residents of Ukraine (`https://energokompas.org`).**

> **Reference & Educational Simulator (`AS IS`):** All outputs represent approximate reference ranges based on user-supplied parameters and do **not** constitute engineering, electrical, medical, or financial advice. Do **not** use this simulator for life-support medical equipment (`Non-MDSW`).

---

## Key Capabilities (`v5.6.1`)

1. **Energy & Connectivity (`Енергія` / `Энергия` / `Energy`):**
   - Portable power station & battery (`LiFePO4`, `NMC`, `AGM`) usable energy (`Wh`) with piecewise temperature derating (`-20 °C … +40 °C`), Peukert `AGM` factor, and `<= 0 °C` cold-charge lockout alert.
   - Human-readable runtime (`hours + minutes` alongside exact decimal hours) comparing **230 V AC inverter**, **direct 12 V DC** (`equal-load` efficiency comparison), and **Combined simultaneous AC + DC** load (`dcIdleW = 4 W` station default), plus **Device Class Proxy** buttons, collapsible first-visit `QuickSetupWizard`, and `300 / 1000 / 1500 / 5000 Wh` household presets.
   - **3-to-5 Step Utility & 2027 Modules (`v5.5.0`):** Solid-fuel boiler boil-over estimator & burnout UPS check (`Q = m·c·ΔT`), septic aerator/fecal pump surge presets, Light-Window task & line-limit planner, 5-source `1 kWh` TCO Comparator + CMU No. `673 / 1407` Energy Credit reference, summer `> 30 °C` battery warning + 3-month BMS balance `.ics`, boiler tank emergency technical drain with mandatory 2-step safety lock, induction `< 20 kHz` pulsed advisory, OSBB 5-min post-outage neighbor memo, flame-free warmth checklist, and `60+` shift-handoff blanks on `/print-pack/`.
2. **Electricity Tariffs (`Тарифи` / `Тарифы` / `Tariffs`):**
   - Reference rates per CMU Resolution No. 1245 (valid through `2027-04-30` via `programs.ts`, plus post-`2027-04-30` user scenario modeling and custom rate override).
   - **Single-number receipt mode** (with deterministic night-share estimator) or **exact 3-zone meter split** (`Peak / Half-Peak / Night`), winter electric heating (`<= 2000 kWh`), `1 / 2 / 3`-zone comparison, `N > 5P` check, 2-zone meter payback presets, and Battery Wear vs Night Recharge synergy calculator.
3. **Reserves & House / OSBB Hub (`Запасы` / `Запаси` / `Reserves`):**
   - **Water & Fridge first screen:** Family drinking, cooking, and hygiene water reserve calculator (`CMU No. 261` & minimum household presets, `>= 30 °C` `×2` heatwave rule, 24-hour poured-water sanitary barrier + 1-tap `evaluateTapWaterTimer`), FDA/USDA `4/24/48` freezer/fridge timer, and off-season battery storage `.ics` reminders.
   - **Generator & Home (`Генератор і дім`):** Generator fuel, Law No. 4777-IX `E10` rotation & spring conservation tracker, borehole hydroaccumulator (`Boyle–Mariotte`) estimator, abstract 24-hour schedule planner, non-medical FIFO food tracker, room cooling + `ISO 13788` dew-point mold check, static DSNS / MIA Orders No. `1417` & `67` + `DBN` safety memo, and A4 duplex emergency cards (`/[lang]/print-pack/`).
   - **House / OSBB Hub (`Будинок / ОСББ`, lazy chunk):** Integer-kopeck apartment share (`грн/м²`, Art. 20/21, 2027 grant compensation modes), generator `OPEX` vs `CAPEX` cost isolation (Art. 133.4 NKU), MIA No. 67 / MOH No. 463 site checks, and Zero-Markdown Viber/Telegram + A4 notice export.
4. **Evergreen Magazine Blog (`Гайди` / `Гайды` / `Guides`):**
   - **43 guides × 3 locales (`uk`, `ru`, `en` = `129` `0 KB JS` HTML pages + `129` `.md` mirrors)** with localized SVG diagrams, `max-w-3xl` typography, `JSON-LD` (`Article`, `BreadcrumbList`, `FAQPage`, `citation`), static `0 KB JS` offline-save CTA banner, and `30` `#preset=...` calculator deep links (`history.replaceState`).
   - Magazine `/[lang]/guides/` index with featured card, sticky sidebar, passive `/guides-search.js` (`<= 4 KB`, zero `?q=`), **`21` static category archives** (`0 KB JS`), and **`6` static pagination pages** (`0 KB JS`), cached on demand via **«Зберегти всі гайди офлайн»**.

---

## Architecture, Privacy & Security Invariants

- **Zero Backend & Zero Network Egress:** Static build (`Astro 7` `output: 'static'` + `React 19` Island strictly on `/[lang]/index.astro` + passive `<= 4 KB` `/guides-search.js` on `/[lang]/guides/`). Zero analytics, zero tracking pixels, zero external fonts (`system-ui` + `tabular-nums`), zero third-party CDNs, zero cookies.
- **Local-Only State:** Stored exclusively in browser `localStorage` (`energokompas:state:v1`) with hardened JSON import (`<= 100 KB`, depth `<= 16`, anti-`__proto__`/`constructor` validation, numeric clamping), local JSON export, and 1-click local data wipe.
- **Strict OPSEC & Safety Boundaries:** By design, contains zero outage/shelter/well maps, zero city/address/queue inputs, zero geolocation, zero 230 V panel wiring schematics, zero medication lists/dosages, and zero brand/commercial endorsements.
- **Hardened Static Delivery (`dist/_headers`):** Postbuild `sha256` CSP hashes for inline scripts and styles (`default-src 'none'`, zero `'unsafe-inline'`, zero `'unsafe-eval'`), strict `Permissions-Policy`, `Referrer-Policy: no-referrer`, `X-Content-Type-Options: nosniff`, `Strict-Transport-Security: max-age=31536000; includeSubDomains`, `Cache-Control: no-cache` on `/sw.js`, and mandatory `rel="noopener noreferrer nofollow"` on all external links.
- **Hard Performance & Accessibility Gates:**
  - Direct `workbox-build` App Shell `precache` strictly `<= 200.00 KB gzip` (`<= 145 KB` in `v5.4.0` via lazy split of `TariffsDict`/`ResourcesDict` and `QuickSetupWizard`; `/guides/**`, secondary tabs, and `blog.css` excluded and cached cleanly on runtime `-v2` caches with automatic `-v1` cleanup and offline `blog.css` capture).
  - Static compliance, print, category, pagination & guide pages (`/`, `/404.html`, `/[lang]/privacy/`, `/[lang]/about/`, `/[lang]/print-pack/`, `/[lang]/guides/[slug]/`, `/[lang]/guides/category/*`, `/[lang]/guides/page/*`) ship literally **`0 KB JS`**.
  - **High-Contrast Light (`#f4f5f7`)** default everywhere + manual **Soft Dark (`#121212` / `#F1F5F9`)** toggle, `prefers-reduced-motion`, WCAG 2.2 AA / ДСТУ EN 301 549:2022 (`>= 4.5:1` contrast, `>= 48×48 px` tap targets).

---

## Local Development & Verification

### Prerequisites
- Node.js `>= 22` (CI runs on Node `24`)

### Commands
```bash
# Install dependencies cleanly
npm ci

# Start Astro dev server
npm run dev

# Run pure math & state Golden Suite (Vitest)
npm run test:unit

# Run compliance, OPSEC & pure-core linter
npm run lint:guides

# Run strict TypeScript & Astro diagnostics
npm run check

# Production static build + CSP sha256 injection + Zero-JS & <= 200 KB gzip budget gate
npm run build

# Preview built ./dist locally with Cloudflare Workers Static Assets headers
npm run preview

# Full mandatory release verification gate (unit + lint + check + build + Playwright E2E & Axe a11y)
npm run verify
```

---

## Pre-Release Configuration & Deployment (`Cloudflare Workers Static Assets`)

1. **Verify Single Config Source (`src/core/config/site.ts`):**
   - Ensure `PRIVACY_EMAIL` points to an active monitored project privacy email (production: `privacy@energokompas.org`; required for GDPR Art. 13 notice on `/[lang]/privacy/`).
   - Ensure `SITE_URL` matches your production custom domain (production: `https://energokompas.org`).
2. **Verify All Release Gates:**
   ```bash
   npm run verify
   ```
3. **Cloudflare Dashboard Settings:**
   - Accept the **Cloudflare Customer DPA** under Account Legal settings.
   - Keep `wrangler.jsonc` purely as Static Assets (`assets.directory: "./dist"`, no `main`, no `observability`).
   - When attaching a custom domain zone, keep **Web Analytics (RUM)**, **Rocket Loader**, **Email Address Obfuscation**, **Replace insecure JavaScript libraries**, **Speed Brain (`/cdn-cgi/speculation`)**, **Bot Fight Mode**, **Bot Preference Sync**, **Share site and page insights**, **Cloudflare Fonts**, and **Zaraz** **OFF** so `0 KB JS` pages and strict `sha256` CSP headers remain intact.
4. **Deploy:**
   ```bash
   npx wrangler login
   npx wrangler deploy
   ```

---

## Non-Commercial FOSS Status & License

Maintained as a strictly non-commercial Free and Open Source Software (FOSS) project by an individual in Spain (EU) — zero monetization, zero ads, zero affiliate links, and zero developer donations (EU PLD 2024/2853 & EU CRA 2024/2847 non-commercial FOSS exemption). See [GOVERNANCE.md](./GOVERNANCE.md) and [docs/regulatory/non-mdsw-qualification.md](./docs/regulatory/non-mdsw-qualification.md).

Licensed under the **Apache License, Version 2.0** (`AS IS`, without warranties or conditions of any kind). See [LICENSE](./LICENSE) and canonical documentation in [`docs/`](./docs/).
