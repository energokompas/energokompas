# Домашній енергокомпас / Home Energy Compass (`v1.0.0`)

**100% client-side, offline-first static PWA & evergreen reference guides (`AS IS`, Apache-2.0 FOSS) for residents of Ukraine.**

> **Reference & Educational Simulator (`AS IS`):** All outputs represent approximate reference ranges based on user-supplied parameters and do **not** constitute engineering, electrical, medical, or financial advice. Do **not** use this simulator for life-support medical equipment.

---

## Key Capabilities (`v1.0.0`)

1. **Energy & Connectivity (`Енергія` / `Энергия` / `Energy`):**
   - Portable power station & battery (`LiFePO4`, `NMC`, `AGM`) usable energy (`Wh`) with piecewise temperature derating (`-20 °C … +40 °C`) and `<= 0 °C` cold-charge lockout alert.
   - Human-readable runtime (`hours + minutes` alongside exact decimal hours) comparing **230 V AC inverter** vs **direct 12 V DC** router/xPON power, plus quick household load presets (`15 W`, `45 W`, `70 W`, `100 W`).
   - Powerbank `mAh → Wh` converter, Inverter Continuous & Startup Surge verifier, Energy Recovery Balance (`ERB%` & survivable outage cycles), `9V/12V` USB-C PD / USB-A Boost Cable Compatibility Wizard (with mandatory `DCV` multimeter notice), Gas Boiler reference checklist, and DSNS electrical safety memo.
2. **Electricity Tariffs (`Тарифи` / `Тарифы` / `Tariffs`):**
   - Reference rates per CMU Resolution No. 1245 (with automatic stale-data indicator after `2027-04-30`, plus custom rate override).
   - **Single-number receipt mode** (enter one monthly `kWh` total from a paper utility bill + night lifestyle share) or **exact 3-zone meter split** (`Peak / Half-Peak / Night`), winter electric heating (`<= 2000 kWh`), `1 / 2 / 3`-zone comparison, `N > 5P` check, 2-zone meter payback presets, and Battery Wear vs Night Recharge synergy calculator.
3. **Water Reserves & Off-Season Battery Storage (`Запаси` / `Запасы` / `Reserves`):**
   - Family drinking, cooking, and hygiene water reserve calculator (`CMU No. 261` & minimum household presets, `>= 30 °C` `×2` heatwave rule, 24-hour poured-water sanitary barrier).
   - Off-season battery storage planner with local `.ics` calendar reminder export (RFC 5545 `<= 75`-byte UTF-8 line folding) and static DSNS / MIA Order No. 1417 §2.11 fire safety memo.
4. **Evergreen Offline Guides (`Поради` / `Советы` / `Guides`):**
   - 3 visual reference guides × 3 locales (`uk`, `ru`, `en` = 9 `0 KB JS` static pages) with localized SVG diagrams, cached on demand via **«Зберегти всі гайди офлайн»** and deep-linked to the simulator strictly via `#preset=...` (immediately scrubbed via `history.replaceState`).

---

## Architecture, Privacy & Security Invariants

- **Zero Backend & Zero Network Egress:** Static build (`Astro 5` `output: 'static'` + `React 19` Island strictly on `/[lang]/index.astro`). Zero analytics, zero tracking pixels, zero external fonts (`system-ui` + `tabular-nums`), zero third-party CDNs, zero cookies.
- **Local-Only State:** Stored exclusively in browser `localStorage` (`energokompas:state:v1`) with hardened JSON import (`<= 100 KB`, anti-`__proto__`/`constructor` validation, numeric clamping), local JSON export, and 1-click local data wipe.
- **Strict OPSEC & Safety Boundaries:** By design, contains zero outage/shelter/well maps, zero city/address/queue inputs, zero geolocation, zero 230 V panel wiring schematics, and zero brand/commercial endorsements.
- **Hardened Static Delivery (`dist/_headers`):** Postbuild `sha256` CSP hashes for inline scripts and styles (`default-src 'none'`, zero `'unsafe-inline'`, zero `'unsafe-eval'`), strict `Permissions-Policy`, `Referrer-Policy: no-referrer`, `X-Content-Type-Options: nosniff`, `Cache-Control: no-cache` on `/sw.js`.
- **Hard Performance & Accessibility Gates:**
  - App Shell Workbox `precache` strictly `<= 200.00 KB gzip` (currently **`199.06 KB gzip`**, `/guides/*` excluded and cached via `StaleWhileRevalidate`).
  - Static compliance & guide pages (`/`, `/404.html`, `/[lang]/privacy/`, `/[lang]/about/`, `/[lang]/guides/*`) ship literally **`0 KB JS`**.
  - **OLED Dark (`#000000`)** default + **High-Contrast Light** theme, `prefers-reduced-motion`, WCAG 2.1 AA / ДСТУ EN 301 549:2022 (`>= 4.5:1` contrast, `>= 48×48 px` tap targets).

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
