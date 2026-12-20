# «Домашній енергокомпас» — Legal, Security & OPSEC Compliance Specification

- **License:** Apache-2.0 (`AS IS`, strictly non-commercial FOSS)
- **Maintainer Jurisdiction:** Individual natural person resident in Spain (EU)
- **Single Source of Truth for Contacts/Domain:** `src/core/config/site.ts`
  - `MAINTAINER_NAME`: `Artur Yusupov`
  - `PRIVACY_EMAIL`: `privacy@energokompas.org`
  - `SITE_URL`: `https://energokompas.org`

---

## 1. Devil's Advocate Policy (Red Zone vs Green Zone Law)

Every code change, dependency, guide article, and UI copy string is evaluated against this matrix. **Any Red Zone item blocks CI/build and must be rejected immediately with a Green Zone alternative.**

### 1.1 RED ZONE (Permanently Forbidden)

| # | Legal / Regulatory Basis | Forbidden Patterns | Automated Enforcement |
|---|---|---|---|
| **R1** | **EU PLD 2024/2853** (Art. 2(2) FOSS exclusion; Spain TRLGDCU Arts. 128–149 interim as of 14.12.2026), **EU CRA 2024/2847** (Guidance **C/2026/6013**, OJEU 17.11.2026), **Spain LSSI-CE (Ley 34/2002 Art. 10)** | Monetization, paid tiers, ads, affiliate/referral URLs (`utm_`, `ref=`, `aff`, online stores/marketplaces), personal developer donations (Patreon, BuyMeACoffee, Ko-fi, GitHub Sponsors, Monobank jars, crypto wallets), brand/model recommendations, publishing maintainer home address or Spanish NIF. | `scripts/lint-guides.mjs`, Zod content schema, static grep checks in CI. |
| **R2** | **GDPR / RGPD**, **Spain LOPDGDD**, **CJEU *Breyer* (C-582/14)** | Backend servers, databases, APIs, contact forms, collecting emails/names, external network egress (Google Fonts, CDNs, analytics, Cloudflare RUM `/cdn-cgi/rum`, Rocket Loader, tracking pixels, non-technical cookies, `<iframe>`, YouTube/Telegram embeds, external `<img>`), passing calculator state in URL query strings (`?preset=`). | Strict CSP in `dist/_headers`, `wrangler.jsonc` static-only validation, Playwright E2E Zero-Egress test (`0` external requests). |
| **R3** | **Spanish Código Civil Arts. 1902 & 1102** (gross negligence cannot be waived by `AS IS`), **EU MDR / MDCG 2019-11 Rev. 1** | Imperative/prescriptive advice («Підключіть так», «Сміливо переходьте»), 230 V electrical panel wiring diagrams, 230 V cable cross-section calculations, male-to-male «вилка–вилка» cables, DIY neutral-ground bonding («занулення»), medical life-support presets/copy (CPAP/СИПАП, oxygen concentrators, ventilators/ИВЛ), medication lists/dosages, expired-food consumption advice, drinking poured/tap water stored `> 24 h`. | `scripts/lint-guides.mjs` forbidden-pattern regexes, Zod `safetyNotice` schema, Vitest C2 24h barrier test. |
| **R4** | **Criminal Code of Ukraine Art. 114-2**, **Presidential Decree No. 1151/2026 (28.11.2026)** & Martial Law OPSEC (non-disclosure of damage/restoration/protection status of energy & critical infrastructure) | Maps of blackouts, shelters, «Пункти незламності», or water wells; inputs/storage for cities, districts, addresses, outage queue numbers, substations; Geolocation API; crowdsourced power-status feeds; photo uploads; grid-monitoring APIs; news feeds / strike chronicles; geo-tied blog posts. | `Permissions-Policy: geolocation=(), camera=(), ...`, schema audit (`AppStateV1` has zero geo fields), `scripts/lint-guides.mjs` OPSEC check. |

### 1.2 GREEN ZONE (Mandatory Safeguards)

1. **Non-Commercial Educational Status:** Clear «Довідково-навчальний симулятор (AS IS)» badge, Apache-2.0 license, neutral wording («орієнтовний діапазон», «за введеними параметрами»), full open formulas inside `<details>` («Як це пораховано»).
2. **Hardened HTTP Headers (`public/_headers` -> `dist/_headers`):**
   - Postbuild `sha256` hash injection for any inline Astro `<script>` (`script-src 'self' 'sha256-...'`, ZERO `'unsafe-inline'`).
   - `Permissions-Policy: geolocation=(), camera=(), microphone=(), payment=(), usb=(), display-capture=(), serial=(), hid=(), bluetooth=()` (legacy `interest-cohort=()` removed for Chrome 159 compatibility)
   - `Referrer-Policy: no-referrer`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`
   - `Cache-Control: no-cache` for `/sw.js`.
3. **Art. 13 GDPR Privacy Notice (`/[lang]/privacy/`):** Maintainer name + project privacy email (NO residential address, NO NIF; postal contact available upon written request via `PRIVACY_EMAIL`), explicit zero-data-collection guarantee, LSSI-CE Art. 22.2 exemption for strictly necessary `localStorage` & Service Worker, 30-day email deletion policy, disclosure of technical IP processing by Cloudflare Workers Static Assets under Art. 6(1)(f) GDPR (legitimate interest purpose + Art. 21 right to object, Cloudflare Customer DPA v6.4 of 03.04.2026, EU–US DPF Art. 45 + EU SCCs fallback Art. 46(2)(c), Workers Logs OFF), and link to file a complaint with AEPD (`https://www.aepd.es`).
4. **Single Static Humanitarian Banner:** Strictly in `<footer>` and `/[lang]/about/` ONLY — direct links to UNITED24 (Medical Aid & Humanitarian Demining) and Ukrainian Red Cross Society, with an explicit statement of zero payment intermediation and zero personal developer donations.
5. **Contextual Point-of-Action Safety Warnings (never buried in footer):**
   - Red DSNS warning block next to inverter/boiler tools (prohibiting «вилка–вилка», DIY «занулення», covering stations, non-certified 230 V panel wiring; prohibiting medical life-support usage).
   - Mandatory `DCV` multimeter polarity/voltage check in Cable Wizard.
   - LiFePO4/NMC `<= 0 °C` charge lockout alert, `+1…+5 °C` (`0.1C` conservative cap) & `+1…+10 °C` LiFePO4 caution, and AGM `<= 0 °C` freeze alert (`-7…-10 °C` discharged electrolyte).
   - 24-hour poured-water sanitary barrier (DSanPiN 2.2.4-171-10 §3.12, `+5…+20 °C` storage, + MOH 10-min boiling reference, no iodine/permanganate) and KMU No. 261 authority-norm clarification.
   - Static DSNS & MIA Order No. 1417 (§§ 2.11, 2.14, 5.7) + MIA Order No. 67 (27.01.2026: `>= 15 min` cool-down before refueling, CO detector, `103` / `112`) + DBN V.2.5-20:2018 §12.52 memo (gas canisters, fuel, generators).
   - FDA/USDA fridge outage timer (`4 h / 24 h / 48 h`, `> 2 h` above `+4 °C` discard rule) with explicit exclusion of insulin and thermolabile medications; FIFO stock tracker explicit non-medication disclaimer.
6. **Strict Local-Only Storage (`energokompas:state:v1`):**
   - Hardened JSON import (`<= 100 KB`, strips/rejects `__proto__`, `constructor`, `prototype`, clamps all numeric fields).
   - Local JSON export + 1-click «Очистити всі локальні дані» wipe button.
7. **Zero-Log Hash Deep Links:** Strictly `#preset=...`, immediately cleared via `history.replaceState` after applying.
8. **External Links & Buttons (Security + Accessibility + SEO + GEO):** Every external link MUST use `https://` with zero `utm_`/`ref=` params, `rel="noopener noreferrer nofollow"` (zero external SEO link-equity transfer + `noopener noreferrer` on `target="_blank"`), descriptive text + explicit new-tab indicator (`sr-only` + `↗`), `>= 48×48 px` tap target when styled as a button, `cursor: pointer` on every clickable control, and primary official/government sources (`zakon.rada.gov.ua`, `dsns.gov.ua`, `moz.gov.ua`, `mvs.gov.ua`, `cip.gov.ua`, `fsis.usda.gov`, `aepd.es`, `eur-lex.europa.eu`) with `JSON-LD` `citation` metadata.

---

## 2. Canonical Legal & Safety Copy (UA / RU / EN)

> Note: Dynamic placeholders `{MAINTAINER_NAME}` and `{PRIVACY_EMAIL}` are imported from `src/core/config/site.ts`.

### 2.1 Simulator Status Banner (AS IS)
- **UK:** «Довідково-навчальний симулятор (AS IS). Результати є орієнтовним діапазоном за введеними вами параметрами та не є інженерною, електричною, медичною чи фінансовою рекомендацією. Не використовуйте для розрахунку живлення медичного обладнання життєзабезпечення.»
- **RU:** «Справочно-учебный симулятор (AS IS). Результаты представляют собой ориентировочный диапазон по введённым вами параметрам и не являются инженерной, электрической, медицинской или финансовой рекомендацией. Не используйте для расчёта питания медицинского оборудования жизнеобеспечения.»
- **EN:** "Reference & Educational Simulator (AS IS). Outputs represent an approximate range based on your inputs and do not constitute engineering, electrical, medical, or financial advice. Do not use for planning power for life-support medical equipment."

### 2.2 Privacy Notice (Art. 13 GDPR) — Core Clauses

#### Ukrainian (`uk`)
- **Контролер даних (ст. 13 GDPR):** `{MAINTAINER_NAME}` (приватна фізична особа, некомерційний проєкт із відкритим кодом під ліцензією Apache-2.0, Іспанія / ЄС). Контакт із питань приватності: `{PRIVACY_EMAIL}`. Поштова адреса та податковий ідентифікатор не публікуються, оскільки некомерційне FOSS не підпадає під вимоги комерційних сервісів (LSSI-CE).
- **Дані в застосунку (нульовий збір):** «Домашній енергокомпас» працює на 100% локально у вашому браузері. Застосунок не містить серверного коду, баз даних, форм зворотного зв'язку, вебаналітики, рекламних трекерів чи нетехнічних файлів cookie. Усі введені вами параметри зберігаються виключно локально в `localStorage` вашого пристрою (`energokompas:state:v1`) і ніколи не передаються на сервер. Ви можете видалити їх у будь-який момент кнопкою «Очистити всі локальні дані».
- **Технічна обробка IP-адреси хостингом (ст. 6(1)(f) GDPR):** Статичні файли сайту доставляються через інфраструктуру **Cloudflare Workers Static Assets** (Cloudflare, Inc.). Під час завантаження сторінки мережа Cloudflare технічно обробляє вашу IP-адресу та базові HTTP-заголовки виключно на підставі законного інтересу (ст. 6(1)(f) GDPR) для доставки статичного контенту, захисту від DDoS-атак і забезпечення мережевої безпеки. Передача даних захищена угодою Cloudflare Customer DPA та рамковою угодою EU–US Data Privacy Framework (DPF) / стандартними договірними положеннями (SCC). У налаштуваннях Cloudflare вимкнено Web Analytics / RUM, Rocket Loader та серверні логи користувацьких параметрів.
- **Ваші права та право на скаргу:** Ви маєте права суб'єкта даних за ст. 15–22 GDPR (доступ, виправлення, видалення, обмеження обробки, заперечення). Якщо ви вважаєте, що ваші права порушено, ви маєте право подати скаргу до Іспанського агентства із захисту даних — **Agencia Española de Protección de Datos (AEPD)**: `https://www.aepd.es`.

#### Russian (`ru`)
- **Контролёр данных (ст. 13 GDPR):** `{MAINTAINER_NAME}` (частное физическое лицо, некоммерческий open-source проект под лицензией Apache-2.0, Испания / ЕС). Контакт по вопросам приватности: `{PRIVACY_EMAIL}`. Домашний адрес и NIF не публикуются, так как некоммерческое FOSS не является коммерческой услугой информационного общества (LSSI-CE).
- **Данные в приложении (нулевой сбор):** «Домашній енергокомпас» работает на 100% локально в вашем браузере. Приложение не имеет бэкенда, баз данных, форм обратной связи, веб-аналитики, сторонних CDN, трекеров и нетехнических cookies. Все параметры хранятся исключительно в `localStorage` вашего устройства (`energokompas:state:v1`) и никогда не отправляются на сервер. Вы можете удалить их в любой момент кнопкой «Очистить все локальные данные».
- **Техническая обработка IP-адреса хостингом (ст. 6(1)(f) GDPR):** Статические файлы отдаются через **Cloudflare Workers Static Assets** (Cloudflare, Inc.). При загрузке страниц инфраструктура Cloudflare технически обрабатывает IP-адрес и базовые HTTP-заголовки на основании законного интереса (ст. 6(1)(f) GDPR) исключительно для доставки статического контента, защиты от DDoS и сетевой безопасности. Обработка регулируется Cloudflare Customer DPA и механизмом EU–US Data Privacy Framework (DPF) / SCC. Web Analytics / RUM и Rocket Loader отключены.
- **Ваши права и жалоба в надзорный орган:** Вы обладаете правами по ст. 15–22 GDPR и правом подать жалобу в Испанское агентство по защите данных (**AEPD**): `https://www.aepd.es`.

#### English (`en`)
- **Data Controller (Art. 13 GDPR):** `{MAINTAINER_NAME}` (individual natural person, non-commercial open-source project under Apache-2.0, Spain / EU). Privacy contact: `{PRIVACY_EMAIL}`. Residential address and Spanish NIF are omitted because non-commercial FOSS falls outside commercial LSSI-CE disclosure scope.
- **Zero In-App Collection:** Home Energy Compass runs 100% locally in your browser with no backend, no database, no contact forms, no analytics, no external CDNs, and no non-technical cookies. All settings remain solely in your browser's `localStorage` (`energokompas:state:v1`) and can be erased at any time via "Clear all local data".
- **Technical IP Processing by Static Hosting (Art. 6(1)(f) GDPR):** Static assets are served via **Cloudflare Workers Static Assets** (Cloudflare, Inc.). During HTTP requests, Cloudflare technically processes your IP address and standard transport headers under legitimate interest (Art. 6(1)(f) GDPR) solely for static asset delivery, DDoS mitigation, and network security, governed by the Cloudflare Customer DPA and the EU–US Data Privacy Framework (DPF) / SCCs. Cloudflare Web Analytics / RUM and Rocket Loader are disabled.
- **Your Rights & Supervisory Authority:** You have rights under Arts. 15–22 GDPR and the right to lodge a complaint with the Spanish Data Protection Agency (**AEPD**): `https://www.aepd.es`.

### 2.3 DSNS Red Electrical Safety Block (Point-of-Action)
- **UK:** «ЗАБОРОНЕНО (ДСНС України): використовувати саморобні кабелі «вилка–вилка» (смертельний ризик ураження струмом та пожежі); виконувати кустарне «занулення» (перемичку між нулем і землею); накривати зарядну станцію чи інвертор тканиною або перекривати вентиляцію; підключати резервне живлення до домашнього щитка 230 В без сертифікованого електрика та перекидного рубильника / АВР. НЕ застосовуйте розрахунки для живлення медичних приладів життєзабезпечення.»
- **RU:** «ЗАПРЕЩЕНО (ГСЧС Украины): использовать самодельные кабели «вилка–вилка» (смертельный риск поражения током и пожара); выполнять кустарное «зануление» (перемычку между нулём и землёй); накрывать зарядную станцию или инвертор и перекрывать вентиляцию; подключать резервное питание в домашний щиток 230 В без сертифицированного электрика и перекидного рубильника / АВР. НЕ применяйте расчёты для питания медицинских приборов жизнеобеспечения.»
- **EN:** "PROHIBITED (DSNS Safety Rules): never use male-to-male ('suicide') cords (lethal shock and fire hazard); never perform DIY neutral-to-ground bonding; never cover a power station or inverter or obstruct airflow; never connect backup power to a 230 V household distribution panel without a licensed electrician and proper transfer switch / ATS. Do NOT rely on this simulator for life-support medical devices."

### 2.4 Static DSNS & MIA Order No. 1417 §2.11 Memo (Gas Canisters & Fuel)
- **UK:** «Пам'ятка пожежної безпеки (ДСНС / Наказ МВС № 1417, п. 2.11): зберігання газових балонів, бензину, дизельного пального та інших легкозаймистих рідин у квартирах, на балконах, у підвалах та на сходових клітках заборонено. Туристичні газові плитки призначені лише для короткочасного використання в добре провітрюваному приміщенні подалі від джерел тепла; після використання балон необхідно від'єднувати, а при різкому перепаді температури (з морозу в тепло) — не нагрівати та не вмикати одразу. Заборонено ставити на малі туристичні пальники великий посуд, що перекриває відсік балона.»
- **RU:** «Памятка пожарной безопасности (ГСЧС / Приказ МВД № 1417, п. 2.11): хранение газовых баллонов, бензина, дизельного топлива и иных легковоспламеняющихся жидкостей в квартирах, на балконах, в подвалах и на лестничных клетках запрещено. Туристические газовые плитки предназначены только для кратковременного использования в хорошо проветриваемом помещении вдали от источников тепла; после использования баллон необходимо отсоединять, при переносе с мороза в тепло не нагревать и не включать сразу, не ставить широкую посуду, перекрывающую отсек баллона.»
- **EN:** "Fire Safety Memo (DSNS / Order of the Ministry of Internal Affairs of Ukraine No. 1417 §2.11): storing LPG cylinders, gasoline, diesel, or other flammable liquids in apartments, balconies, basements, or stairwells is prohibited. Portable butane stoves are strictly for brief use in well-ventilated spaces away from heat sources; disconnect canisters after use, never rapidly warm cold canisters, and never place oversized cookware over the canister compartment."

### 2.5 Single Static Humanitarian Banner (Strictly `<footer>` & `/[lang]/about/` ONLY)
- **Links (direct HTTPS, zero tracking params):**
  - UNITED24 — Medical Aid (`https://u24.gov.ua/medical-aid`) & Humanitarian Demining (`https://u24.gov.ua/humanitarian-demining`)
  - Ukrainian Red Cross Society (`https://redcross.org.ua`)
- **Mandatory Non-Intermediation Notice:**
  - **UK:** «Проєкт є некомерційним FOSS і не приймає особистих пожертв розробнику та не виступає платіжним посередником. Підтримати гуманітарні ініціативи в Україні можна напряму через офіційні платформи UNITED24 (медична допомога та гуманітарне розмінування) і Товариство Червоного Хреста України.»
  - **RU:** «Проект является некоммерческим FOSS, не принимает личных донатов разработчику и не выступает платёжным посредником. Поддержать гуманитарные инициативы в Украине можно напрямую через официальные платформы UNITED24 (медицинская помощь и гуманитарное разминирование) и Общество Красного Креста Украины.»
  - **EN:** "This is a non-commercial FOSS project: it accepts no personal developer donations and acts as no payment intermediary. You may directly support humanitarian efforts in Ukraine via official platforms UNITED24 (Medical Aid & Humanitarian Demining) and the Ukrainian Red Cross Society."

### 2.6 Non-MDSW Qualification Rationale (MDCG 2019-11 Rev. 1, June 2025) & Cross-Border Tort Note
- **Formal Non-MDSW Qualification Rationale (MDCG 2019-11 Rev. 1, Decision Steps 1–4, reviewed 2026-12-07):**
  1. **Step 1 — Software in scope:** Standalone client-side educational energy, tariff, water, fuel-rotation, room-cooling, and food-storage timer simulator (`src/core/`).
  2. **Step 2 — Action on data beyond storage/archival/lossless compression/simple search:** Yes — performs deterministic arithmetic simulation (`Wh`, `h`, `UAH`, `L`, `°C`, elapsed outage hours).
  3. **Step 3 — Benefit of individual patients:** **No.** Outputs model household appliances, batteries, residential tariffs, potable water, ambient room cooling, and general household food-safety thresholds (FDA/USDA `4/24/48 h`). Life-support equipment (CPAP, oxygen concentrators, ventilators) and thermolabile medications (e.g., insulin, biologicals, dosage regimens) are **explicitly excluded** from scope, presets, and UI copy, and enforced by `scripts/lint-guides.mjs`.
  4. **Step 4 — Medical purpose (Art. 2(1) EU MDR 2017/745):** **No.** No diagnosis, prevention, monitoring, prediction, prognosis, treatment, or alleviation of disease, injury, or disability.
  - **Conclusion:** Classified **Non-MDSW** (outside EU MDR 2017/745 and EU IVDR 2017/746).
- **Cross-Border Tort Note (EU Rome II Regulation Art. 4 / Civil Code of Ukraine Art. 1166(2)):** Because users reside in Ukraine, damage claims could invoke Ukrainian tort law (including presumption of fault under Art. 1166(2) CCU) alongside Spanish CC Art. 1902. Therefore, non-directive educational phrasing («орієнтовний діапазон», no imperative instructions) and point-of-action DSNS/MIA safety blocks are mandatory architectural invariants.

### 2.7 Minimal Record of Processing Activities (Art. 30 GDPR Reference)
- **Controller:** `{MAINTAINER_NAME}` (individual, Spain).
- **Processing 1 — Static edge delivery & DDoS protection:** Personal data: IP address & HTTP transport headers (transient, Workers Logs OFF). Legal basis: Art. 6(1)(f) GDPR (legitimate interest). Processor: Cloudflare, Inc. (Customer DPA v6.4 of 03.04.2026; transfers via EU–US DPF Art. 45 & EU SCCs Art. 46(2)(c)).
- **Processing 2 — Privacy correspondence (`PRIVACY_EMAIL`):** Personal data: sender email & message text. Legal basis: Art. 6(1)(c)/(f) GDPR. Retention: deleted promptly after resolution, max **30 days**.
- **App State (`localStorage` & Service Worker):** Strictly client-side on user device; exempt from cookie banner under Art. 22.2 LSSI-CE (strictly necessary technical storage).

---

## 3. Cloudflare Workers Static Assets Operational Compliance Checklist

Before public deployment (Milestone 5 release gate), the maintainer MUST verify in the Cloudflare Dashboard:

1. **Zero Worker Runtime / Zero Observability:**
   - `wrangler.jsonc` contains ONLY `assets.directory: "./dist"` (and `not_found_handling: "404-page"`).
   - NO `main` field, NO Worker script, NO `observability` block, NO Logpush / Workers Analytics Engine.
2. **Zero Cloudflare Injection (Zero Network Egress):**
   - **Web Analytics / RUM:** DISABLED (verify zero `/cdn-cgi/rum` requests).
   - **Speed -> Optimization -> Rocket Loader:** DISABLED (breaks strict CSP and injects external scripts).
   - **Scrape Shield -> Email Address Obfuscation:** DISABLED (injects `/cdn-cgi/scripts/.../email-decode.min.js`, violating Zero-JS and CSP).
   - **Scrape Shield -> Server-side Excludes / Hotlink Protection:** DISABLED unless verified non-injecting.
   - **Speed -> Optimization -> Speed Brain (`/cdn-cgi/speculation`):** DISABLED (prevents speculative prefetch script/requests).
   - **Security -> Bots -> Bot Fight Mode JS Detection:** DISABLED (prevents invisible JS challenge injection on `0 KB JS` pages).
   - **Speed -> Mirage / Polish / Zaraz / Fonts:** ALL DISABLED.
3. **GDPR & CRA Legal Basis:**
   - Accept **Cloudflare Customer Data Processing Addendum (DPA v6.4, 03.04.2026)** in Dashboard -> Manage Account -> Legal / Privacy.
   - Verify Cloudflare's active EU–US Data Privacy Framework (DPF) certification (Art. 45) + EU SCCs fallback (Art. 46(2)(c)).
   - Source code is published in a **public Git repository under Apache-2.0** (`https://github.com/energokompas/energokompas` — condition for EU CRA 2024/2847 FOSS exemption per Guidance **C/2026/6013**, OJEU `17.11.2026`, `C(2026) 5252` of `27.07.2026`, and EU PLD 2024/2853 Art. 2(2)).
4. **Pre-Release Contact Verification:**
   - Verified `PRIVACY_EMAIL = 'privacy@energokompas.org'` and `SITE_URL = 'https://energokompas.org'` in `src/core/config/site.ts` (Cloudflare Email Routing active, Catch-all disabled).
   - **Security -> Settings & Agent Readiness:** Email Address Obfuscation OFF, Replace insecure JavaScript libraries OFF, Bot Fight Mode OFF, AI Labyrinth OFF, Speed Brain OFF, Rocket Loader OFF, RUM OFF, Bot Preference Sync OFF, Share site and page insights OFF.
   - **Workers Routes:** `wrangler.jsonc` sets `"workers_dev": false`, `"preview_urls": false`, `"upload_source_maps": false`, `"html_handling": "force-trailing-slash"`, and custom domain `energokompas.org`.
5. **Post-Deploy Header Verification:**
   - Confirm `curl -I` / browser DevTools shows exact `Content-Security-Policy` (with `sha256-...`, no `'unsafe-inline'` in `script-src`), `Permissions-Policy`, `Referrer-Policy: no-referrer`, `X-Content-Type-Options: nosniff`, `Cache-Control: no-cache` on `/sw.js`, and verify zero Email Obfuscation injection via `curl -s https://<domain>/uk/privacy/ | grep email-decode` (must return empty).
