# «Домашній енергокомпас» (Home Energy Compass) — Complete Project Context for External & Deep Research Audit

> **Назначение файла:** Единый самодостаточный контекст проекта для загрузки в **Gemini Deep Research** и другие инструменты комплексного аудита (проверка актуальности, валидности расчётов, регуляторных рисков «Зелёная/Красная зона», безопасности, локального хранения данных, i18n, SEO/GEO, **дизайна / UX / UI и удобства пользователей**, автоматизации статей и точек роста).
> **Последнее обновление снимка:** `2026-12-18` · **Версия:** `v3.1.1` (**LIVE в продакшене:** `https://energokompas.org` · **Публичный GitHub:** `https://github.com/energokompas/energokompas`, `Apache-2.0`, GitHub Actions CI зелёный). В `v3.1.1` выполнены преддоменная полировка (ІПК ДПС № `4429/ІПК/99-00-21-02-02` как аналогия по зарядной станции ОСББ с порогом ПДВ `1 000 000 грн` и ст. 52.2 ПКУ; уточнение `+150 млн грн` для «СвітлоДІМ» для уже поданных заявок + продление до `31.12.2026`; условия ДСанПіН у 24-ч таймера воды; добровольный целевой ориентир **EN 301 549 V4.1.1 (2026)** / **ДСТУ EN 301 549:2022** на `/about/`; безопасный разделитель `/` в `#s=v1/...` + детектор Telegram WebView + подсказка «Відкрити у браузері»; скрытие свёрнутого ОСББ в `Простом` режиме вкладки «Запаси»; кросс-платформенный фикс шапки `360px` для Linux/Android шрифтов) и полноценный продакшн-деплой на Cloudflare Workers Static Assets (`Always Use HTTPS`, `Minimum TLS 1.2`, `Strict-Transport-Security: max-age=15768000` в `dist/_headers`, `workers_dev: false`, `preview_urls: false`, `0` инъекций Cloudflare — **`precache: 182.13 KB gzip`** из `200 KB`).
> **Источники истины в репозитории:** `package.json`, `GOVERNANCE.md`, `astro.config.mjs`, `wrangler.jsonc`, `public/_headers`, `public/_redirects`, `public/manifest.webmanifest`, `src/core/config/site.ts`, `src/core/config/programs.ts`, `src/core/config/caches.ts`, `src/core/*`, `src/components/app/*`, `src/components/osbb/OsbbToolsHub.tsx`, `src/styles/global.css`, `src/content.config.ts`, `scripts/generate-sw.mjs`, `scripts/lint-guides.mjs`, `scripts/postbuild-csp-and-budget.mjs`, `docs/{SPEC,COMPLIANCE,ARCHITECTURE}.md`, `docs/regulatory/{non-mdsw-qualification,ropa-art30-gdpr}.md`.

---

## 1. Идея, миссия, полезность и целевая аудитория

- **Название:** **«Домашній енергокомпас»** (RU: *«Домашний энергокомпас»*, EN: *«Home Energy Compass»*).
- **Суть продукта:** 100% клиентский, offline-first статический PWA-симулятор и сборник вечнозелёных («evergreen») инструкций для жителей Украины, сталкивающихся с отключениями электроэнергии, воды, тепла и связи.
- **Статус и позиционирование:** Строго **справочно-учебный симулятор (`AS IS`)**, некоммерческое ПО с открытым исходным кодом (**Apache-2.0**), поддерживаемое частным физическим лицом — резидентом Испании (ЕС).
- **Языки интерфейса и гайдов:** `uk` (основной), `ru`, `en`.

### 1.1 Целевая аудитория (5 сегментов)
1. **Городские и пригородные домохозяйства в Украине (25–59 лет, ядро):** владельцы зарядных станций (`LiFePO4`/`NMC`), `AGM`-ИБП, павербанков (`USB-C PD`) и роутеров `xPON`, которым нужно быстро оценить реальную автономность (`230V AC` vs `12V DC`), не сжечь роутер кабелем, проверить пусковую мощность инвертора и гибридный цикл «генератор → станция», понять окупаемость 2-зонного счётчика и посчитать запасы воды/продуктов/топлива.
2. **Пожилые пользователи (60+) и нетехнические члены семьи:** нуждаются в антигаляционной тёмной/светлой теме, крупных кнопках касания (`>= 48×48 px`), понятном языке без перегрузки аббревиатурами, простых бытовых пресетах, крупношрифтовой печатной карточке A4 на холодильник (`101/102/103/104/112`) и простых памятках.
3. **Родственники / волонтёры, помогающие семье на расстоянии:** настраивают **Семейный профиль 60+** (`#preset=family-60plus-care`) или передают готовый числовой снимок настроек `#s=v1/...` (через `/`, совместимый и с прежним форматом через запятую) в 1 клик без передачи ПДн, а также распечатывают памятку на холодильник.
4. **Правления, ревизионные комиссии и инициативные группы ОСББ (`v2.5`):** используют ленивый хаб ОСББ для предварительного ориентировочного расчёта доли квартиры (`грн/м²`), отчёта по себестоимости 1 часа работы домового генератора (`OPEX` / `CAPEX`), копирования Zero-Markdown сводки в Viber/Telegram и Ч/Б печати на доску объявлений в подъезде.
5. **Продвинутые пользователи / домашние инженеры:** раскрывают `<details>` «Як це пораховано» с точными формулами, настраивают «Власні коефіцієнти», используют `ERB%` с солнечной панелью (`Voc` на морозе), Пейкерт `AGM`, `heatingThresholdMode` и `.ics`-напоминания.

---

## 2. Юрисдикция, регуляторные границы (Red Zone vs Green Zone) и приватность

### 2.1 Идентификация и единый источник конфигурации (`src/core/config/site.ts`)
- `MAINTAINER_NAME`: `'Artur Yusupov'` (частное физическое лицо, Испания, ЕС).
- `PRIVACY_EMAIL`: `'privacy@energokompas.org'` (активный алиас через Cloudflare Email Routing, `Catch-all: Disabled`).
- `SITE_URL`: `'https://energokompas.org'` (зарегистрирован на Cloudflare Registrar с WHOIS Privacy).
- `PROJECT_LICENSE`: `'Apache-2.0'`.
- `STORAGE_KEY`: `'energokompas:state:v1'`.

### 2.2 Регуляторные контуры и принятые меры (Зелёная зона)
1. **Коммерция и ответственность за ПО (ЕС и Испания):**
   - **EU PLD 2024/2853** (в силе с `09.12.2026`), **EU CRA 2024/2847** (ст. 2(1), ст. 3(14), Recitals 15 & 18 + C/2026/6013 — FOSS-исключение), **Испания LSSI-CE (Ley 34/2002)**.
   - Некоммерческий статус закреплён в [GOVERNANCE.md](../GOVERNANCE.md) и `README.md`: ноль рекламы, монетизации, партнёрских/реферальных ссылок (`utm_`, `ref=`, `aff`), рекомендаций брендов/магазинов и личных донатов разработчику.
   - Один статический гуманитарный баннер (только в `<footer>` и `/[lang]/about/`) с прямыми ссылками на **UNITED24** (медицинская помощь и гуманитарное разминирование) и **Общество Красного Креста Украины** и явным отказом от платёжного посредничества.
2. **Гражданская ответственность и медицинские изделия (Испания / ЕС):**
   - **Código Civil Испании, ст. 1902 и 1102**, **Рим II ст. 4 / ч. 2 ст. 1166 ГК Украины**, **EU MDR 2017/745 / MDCG 2019-11 Rev. 1** (дерево квалификации Step 1/2 и решающий выход на Steps 4/5).
   - Формальная квалификация **`Non-MDSW`** вынесена в [docs/regulatory/non-mdsw-qualification.md](./regulatory/non-mdsw-qualification.md) и `docs/COMPLIANCE.md` (§ 2.6): приборы жизнеобеспечения (CPAP/СИПАП, ИВЛ, кислородные концентраторы) и термолабильные лекарства (инсулин, дозировки) **явно исключены** из всех модулей и блокируются линтером.
   - Нейтральные формулировки («ориентировочный диапазон», «по введённым параметрам»), запрет схем подключения к щитку 230 В, расчёта сечения кабелей 230 В, кабелей «вилка–вилка» и кустарного «занулення».
3. **Защита персональных данных (GDPR / RGPD / LOPDGDD / *Breyer* C-582/14 / LSSI-CE):**
   - Нулевой бэкенд, нулевые формы, нулевая внешняя аналитика/CDN/шрифты/трекинговые cookies/`<iframe>`.
   - На статических страницах `/[lang]/privacy/` (`0 KB JS`) размещены:
     - верхняя сводная таблица по **ст. 11 LOPDGDD**;
     - уведомление по **ст. 13 GDPR** (контролёр, гарантия нулевого сбора, удаление обращений на email <= 30 дней, раскрытие технической обработки IP и строго технических security-cookies `__cf_bm` / `cf_clearance` хостингом **Cloudflare Workers Static Assets** по ст. 6(1)(f) GDPR, Customer DPA v6.4, EU–US DPF / EU SCCs);
     - блок ответственности за переходы по внешним ссылкам;
     - выделенный блок права на возражение по **ст. 21(4) GDPR**;
     - перечень строго необходимых технических ключей локального хранилища по **ст. 22.2 LSSI-CE** (`energokompas:state:v1`, `workbox-precache-*`, `energokompas-locales-v1`, `energokompas-guides-v1`, `energokompas-svg-v1`, `energokompas-static-v1`);
     - ссылка на надзорный орган Испании **AEPD** (`https://www.aepd.es`).
4. **Военный OPSEC (ст. 114-2 УК Украины и Указ Президента Украины № 1151/2026 от 28.11.2026):**
   - Отсутствуют карты отключений, укрытий, «Пунктів незламності», скважин; нет полей для города, района, адреса, очереди, подстанций; заблокированы `geolocation`, `camera`, `microphone` в `Permissions-Policy`; нет краудсорсинга, фото, API энергосистемы и новостей/хроник ударов.
5. **ОСББ-комплаенс и антифишинговая защита (`v2.5`):**
   - В хабе ОСББ **нет свободных текстовых полей** (адрес дома, название ОСББ, ФИО, № квартиры) и **нет платёжных реквизитов** (IBAN, ЄДРПОУ, номера карт, ссылки на банки) — проверяется автоматически правилами `OSBB-NO-FREE-TEXT` и `OSBB-NO-PAYMENT` в `scripts/lint-guides.mjs`.
   - Расчёт доли квартиры основан на **ст. 20 и ст. 21 ЗУ «Про ОСББ»** (общая площадь в собственности без МЗК, явное разделение оборудования и сопутствующих работ, аддитивный и точный `gross-up 1/(1-p)` резерв, коммерческий коэффициент `k` со ссылкой на практику ВС **№ 914/1076/25**).
   - В отчёте по генератору по умолчанию `includeCapex: false` (только фактический **OPEX**, чтобы не провоцировать налоговый риск утраты неприбыльности по **п. 133.4 НКУ**); любой текстовый экспорт и лист A4 содержат правовой и антифишинговый дисклеймер.

### 2.3 Безопасность доставки (`public/_headers` -> `dist/_headers` и `wrangler.jsonc`)
- **Хостинг:** Cloudflare Workers Static Assets (`wrangler.jsonc` содержит только `assets.directory: "./dist"`, `html_handling: "force-trailing-slash"`, `not_found_handling: "404-page"`, `"workers_dev": false`, `"preview_urls": false`, `"upload_source_maps": false` и кастомный домен `energokompas.org`, без `main` и `observability`). В зоне Cloudflare отключены: Email Address Obfuscation, Replace insecure JavaScript libraries, RUM, Rocket Loader, Speed Brain, Bot Fight Mode, Bot Preference Sync, Share site and page insights.
- **HTTP-заголовки (`dist/_headers`, проверяется CI `<= 2000` симв./строку и `<= 100` правил):**
  - `Content-Security-Policy`: `default-src 'none'; script-src 'self' 'sha256-...' (3 хэша); style-src 'self' 'sha256-...' (1 хэш); img-src 'self' data:; font-src 'self'; connect-src 'self'; manifest-src 'self'; worker-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'self'; form-action 'none'` (ноль `'unsafe-inline'`, `0` `securitypolicyviolation` в E2E).
  - `Permissions-Policy: geolocation=(), camera=(), microphone=(), payment=(), usb=(), display-capture=(), serial=(), hid=(), bluetooth=()` (удалена устаревшая директива `interest-cohort=()`, вызывавшая ошибку в консоли Chromium 159+).
  - `Referrer-Policy: no-referrer`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Strict-Transport-Security: max-age=15768000`, `Cross-Origin-Opener-Policy: same-origin`, `Cross-Origin-Resource-Policy: same-origin`.
  - `/sw.js`: `Cache-Control: no-cache`; `/_astro/*`: `public, max-age=31536000, immutable`.

---

## 3. «База данных» (клиентское хранение) и политики безопасности данных

- **Серверная БД отсутствует принципиально** (Zero-Backend architecture). Персональные данные пользователей никуда не отправляются и нигде на сервере не хранятся.
- **Локальное хранилище состояния (`localStorage`, ключ `energokompas:state:v1`):**
  - Хранит только числовые/перечислимые технические настройки `AppStateV1` (ёмкость, нагрузки, тарифные кВт·ч, запасы воды и timestamp `tapWaterFilledAtMs` локально, топлива, FIFO без лекарств, таймер холодильника, параметры остывания, солнечной панели, `osbbShare` и `osbbGen` без единой строки PII, тему).
  - **Защита импорта JSON и хранилища (`src/core/state/schema.ts`, `stateContext.tsx`, `FooterSettings.tsx`, `AppShell.tsx`):** предварительная проверка `file.size <= 102_400` **до** чтения файла в память, проверка глубины вложенности JSON (`exceedsJsonDepthLimit <= 16`) до `JSON.parse`, отсечение ключей **`__proto__`**, **`constructor`**, **`prototype`** через `JSON.parse` reviver, жёсткий **clamping** числовых диапазонов (вкл. положительный integer `tapWaterFilledAtMs | null`), `try/catch` вокруг самого геттера `window.localStorage` (in-memory fallback при `SecurityError` + предупреждение `storageWriteWarn` в UI), `200 мс` debounce записи + немедленный flush на `pagehide` и `visibilitychange (hidden)` (критично для мобильных браузеров/iOS PWA), защита от цикла обратной записи в `storage`-событии, `30s` cooldown через `sessionStorage` на `vite:preloadError`.
  - **Stateless-снимок настроек `#s=v1/...` (`src/core/state/snapshot.ts`):** строго числовой кортеж с безопасным разделителем `/` (и 100% обратной совместимостью с legacy `#s=v1,...`; ноль строк, дат и PII) с жёстким клампингом, неразрушающим merge в живой state при `hashchange` (`APPLY_SNAPSHOT_HASH` не затирает тему/тарифы/ОСББ/FIFO и **сохраняет активный таймер `tapWaterFilledAtMs`**) и немедленной очисткой URL через `history.replaceState`.
  - **iOS 7-Day Safari ITP & Telegram WebView Shields (`AppShell.tsx`):** компактный баннер A2HS только для iOS Safari вне `standalone` с предупреждением о 7-дневной очистке `localStorage`/кэша и отдельной пометкой про перенос данных только через JSON, а также автодетектор встроенного WebView Telegram (`TelegramWebviewProxy` / `TelegramWebview`) с советом открыть страницу во внешнем браузере (Safari / Chrome).
  - **Контроль пользователем:** локальный экспорт JSON, импорт JSON, индикатор занятого места `navigator.storage.estimate()` и кнопка полного удаления **«Очистити всі локальні дані»** (удаляет все ключи `energokompas:*` в `localStorage`/`sessionStorage`, с опцией очистки `Cache Storage`).
- **Офлайн-кэш (`Cache Storage` / Workbox + `navigator.storage.persist()`):**
  - Раздельные изолированные кэши: `workbox-precache-*` (App Shell `/uk/` + общие чанки + `OsbbToolsHub` + словарь `uk`), `energokompas-locales-v1` (`/ru/`, `/en/` + чанки `ru/en`, `maxEntries: 24`), `energokompas-guides-v1` (`maxEntries: 120`), `energokompas-svg-v1` (`maxEntries: 60`), `energokompas-static-v1` (`/privacy/`, `/about/`, `maxEntries: 20`), TTL `90` дней.

---

## 4. Современные стандарты разработки, стек, дизайн и UX/UI

### 4.1 Точные версии зависимостей (`package.json`)
- **Runtime / UI / Framework:** `astro: ^7.5.2`, `@astrojs/react: ^7.1.10`, `react: ^19.3.1`, `react-dom: ^19.3.1`, `tailwindcss: ^4.3.5`, `@tailwindcss/vite: ^4.3.5`, прямой `workbox-build: ^7.4.1` (`scripts/generate-sw.mjs` + статический `public/manifest.webmanifest`, без `@vite-pwa/astro`).
- **Tooling & QA:** `typescript: ^6.0.3` (`strict`, `noUncheckedIndexedAccess`, `verbatimModuleSyntax`, ноль `any`), `@astrojs/check: ^0.9.12`, `vitest: ^5.1.2`, `@playwright/test: ^1.66.0`, `@axe-core/playwright: ^4.14.1` (`wcag22aa`), `wrangler: ^4.175.0`.
- **Аудит зависимостей (`npm audit`):** **`0` critical, `0` high** (осталось 7 build-time moderate уведомлений в транзитивных `css-what`/`glob`, не попадающих в клиентский `dist/`).
- **Zero Bloat:** нет Redux, Zustand, `i18next`, `dayjs`/`date-fns`, внешних иконок и веб-шрифтов.

### 4.2 Архитектура страниц, маршрутов и бандла
- `/` (`src/pages/index.astro` + `public/_redirects`): `0 KB JS`, статическая входная точка с `301`-редиректом на `/uk/`.
- `/[lang]/` (`src/pages/[lang]/index.astro`, `uk | ru | en`): **единственная** страница с интерактивным островом React 19 (`AppShell.tsx`, `client:load`).
- `/[lang]/guides/[slug]/`: **63 статических страницы (`0 KB JS`, 21 слаг × 3 языка)**, Content Layer API `glob({ retainBody: false })`, `JSON-LD` (`@graph` с `@id`: `Article` + `image` + `BreadcrumbList` + опциональный `FAQPage`), SVG-схемы `/guides-svg/*.svg`, видимый FAQ-блок `<details>`, адаптивные таблицы (`overflow-x-auto`), CTA `#preset=...`.
- `/[lang]/privacy/` и `/[lang]/about/`: **6 статических страниц (`0 KB JS`)** с чистым CSS-переключателем темы (`:root:has(#css-theme-light:checked)`) и формулировкой добровольного целевого ориентира доступности (**EN 301 549 V4.1.1 (2026) / ДСТУ EN 301 549:2022 / WCAG 2.2 AA**) с указанием охвата автотестов Axe (`wcag22aa`) на `/[lang]/about/`.
- `/404.html`: `0 KB JS`, кэшируется в `precache`.
- `/sitemap.xml`, `/robots.txt` (`OAI-SearchBot`, `PerplexityBot`, `Perplexity-User`, `MistralAI-User`, `Amzn-User`, `Claude-SearchBot`, `DuckAssistBot`, `Meta-WebIndexer`, `Meta-ExternalFetcher`, `ChatGPT-User`, `Claude-User`, `Amzn-SearchBot`, `MistralAI-Index`), `/llms.txt` (с блоком-резюме `> ...`): статическая генерация при сборке.
- **Бюджет `precache` Workbox (на React 19 + Astro 7 + `workbox-build`):** **`182.13 KB gzip`** (`24` precache entries, жёсткий лимит `<= 200.00 KB`; запас **`17.87 KB`**; состав: `HTML 35.55 KB`, `JS 131.06 KB`, `CSS 8.04 KB`, `Icons/Manifest 7.48 KB`; `OsbbToolsHub` и словарь `uk` включены в `precache` для гарантированной холодной работы «Для ОСББ» в режиме самолёта, а словари `ru/en` загружаются лениво и кешируются через `runtimeCaching` `energokompas-locales-v1`; `public/og/**` вне precache).

### 4.3 Deep-Dive по дизайну, UX/UI, информационной архитектуре и доступности (главный фокус текущего аудита)

#### А. Визуальная система, темы и типографика (`src/styles/global.css`)
- **2 адаптивные темы** (автоопределение `prefers-color-scheme` на первом визите + ручной 1-кнопочный переключатель):
  - **Soft Dark (основная для блэкаутов и 60+):** фон `#121212` (антигаляция, без чистого `#000000`), карточки `#1e2430` / `#181d27`, текст `#E2E8F0`, акцент `#38bdf8` / `#fbbf24`, рамки `--border-hairline: #6b7a94` (`>= 3.4:1` WCAG 2.1/2.2 SC 1.4.11).
  - **High-Contrast Light (для дневного света / слабовидящих):** фон `#f1f5f9`, карточки `#ffffff`, текст `#0f172a`, контраст `>= 4.5:1` (автотест Axe WCAG 2.1 AA в обеих темах).
- **Типографика:** системный стек `system-ui, -apple-system, Segoe UI, Roboto, sans-serif` (`0 KB`), повсеместно `font-variant-numeric: tabular-nums` для стабильной ширины цифр в калькуляторах, `scroll-margin-top` (`134–148 px`) и глобальный `scroll-padding-top` на `html` для якорных переходов, поддержка `prefers-reduced-motion`.
- **Эргономика касания:** все кнопки, табы, чипы и степперы `−/+` имеют минимальный размер `>= 48×48 px` (ДСТУ EN 301 549:2022 / WCAG 2.1 AA).

#### Б. Компоновка экрана и навигация (`AppShell.tsx`, `TopBar.tsx`, `BottleneckStrip.tsx`)
- **`TopBar` (`<= 65 px`):** бренд, бейдж состояния сети (Онлайн / Офлайн / Доступно обновление SW / Устаревание тарифов), SEO-переключатель языков `<a href hreflang>` (`UA / RU / EN`), кнопка переключения темы (с текстовой подписью на десктопе), бургер-меню для настроек/данных. На мобильных `< 640 px` `TopBar` **открепляется**, чтобы не съедать полезный экран (SC 2.4.11).
- **`BottleneckStrip` (`<= 48 px`, всегда sticky):** компактная строка-индикатор узких мест «Світло · Інтернет · Вода» — мгновенно показывает 3 главные цифры текущей конфигурации без прокрутки.
- **4 основные вкладки (`role="tablist"`):**
  1. **«Енергія» (`EnergyTab.tsx`, eager):** ввод источника (химия, ёмкость, температура, `DoD/SoH`), аддитивный конструктор нагрузки (`+ LED 10 Вт`, `+ Ноут 45 Вт`, `+ Котел 120 Вт`), сравнение `230V AC` vs `12V DC`, главный блок результата автономности, красный предупреждающий блок ГСЧС, **и 7 сворачиваемых аккордеонов** (проверка пускового пика инвертора, `ERB%` + 24-ч SVG-индикатор + солнечная панель `Voc` + гибридный цикл «генератор → станция», конвертер павербанка + `USB-C PD`, мастер кабелей `9/12V`, чек-лист газового котла, чек-лист «Свет дали — 5 минут», Семейный профиль 60+).
  2. **«Тарифи» (`TariffsTab.tsx`, lazy):** упрощённый ввод «одной цифрой из квитанции» или детальный по зонам, ставки КМУ `4.32 / 2.16 / 2.64`, переключатель режима порога `2000 кВт·ч` (`marginal` vs `cliff`) + подсказка `P >= 16.67%`, окупаемость 2-зонного счётчика (ветеранская скидка ДТЭК), локальный превью синергии «Портативная 1 кВт·ч vs Стационарная 48В 5.1 кВт·ч».
  3. **«Запаси» (`ResourcesTab.tsx`, lazy):** 8 секций (межсезонное хранение АКБ + `.ics`, запас воды + питомцы + разбивка на тару `6л/20л/кг`, калькулятор расхода топлива генератора, трекер `E10` + моточасы + `.ics`, памятка ГСЧС/МВД/ДБН + CO-датчик `EN 50291` + `.ics`, локальный таймер холодильника `FDA/USDA` + FIFO-трекер, калькулятор остывания комнаты с 48-ч SVG-графиком, абстрактный 24-ч планировщик, кнопка печати карточки A4 на холодильник) **+ свёрнутый по умолчанию ленивый хаб ОСББ (`OsbbToolsHub.tsx`)** с 3 подвкладками («Доля квартиры грн/м²», «Генератор ОСББ», «Ориентир мощности дома»).
  4. **«Гайди» (`GuidesTab.tsx`, lazy):** каталог из 21 гайда с кнопкой «Зберегти всі гайди офлайн» (батчами по 5 страниц с прогресс-баром).
- **Печать и экспорт для мессенджеров:**
  - 3 независимых Ч/Б печатных листа A4 без `window.open` и без `unsafe-inline` — через `body[data-print-target="fridge" | "osbb-share" | "osbb-gen"]` и выделенный `#ek-print-root` (удобно печатать дома или вешать на доску в подъезде).
  - Zero-Markdown текстовый экспорт для Viber/Telegram (`<= 38` симв./строку, неразрывные пробелы `\u00A0`, ноль звёздочек `*`, готов к вставке без поломки форматирования).

#### В. Что внедрено в UX и фичах `v2.6 → v3.1.1`
- **Двухуровневый UX (`uiMode: 'simple' | 'expert'`):** в `v3.1 / v3.1.1` режим `simple` охватывает не только «Энергию» и «Тарифы», но и **«Запасы» (`ResourcesTab.tsx`)**: открытыми остаются вода (+ 1-тап таймер 24 ч с условиями ДСанПіН), холодильник (+ карточка А4), хранение АКБ и красный блок ДСНС; калькуляторы генератора/E10/CO, FIFO и остывания комнаты свёрнуты в единый аккордеон «Додаткові інструменти» (автораскрывается по `#preset=room-cooling`), а свёрнутый аккордеон хаба ОСББ скрыт в `Простом` режиме до явного клика верхней кнопки **«Для ОСББ»**, диплинка `#preset=osbb-*` или перехода в **«Інженер»** (чтобы не путать пожилых пользователей 60+). В «Энергии» для `Простого` режима доступны **4 безбрендовых 1-тап пресета** (`Світло + роутер + телефон ~300` / `~1000` / `~1500` / `~5000 Вт·год`) и кнопка **«Надіслати батькам (Viber / Telegram)»** (`formatParentViberMessage`: Zero-Markdown, безопасный разделитель `/` в `#s=v1/...`, принудительный `uiMode: 'simple'` + `fontScale: 'lg'` и 1-строчная подсказка «Відкрити у браузері»).
- **Верхний 3-кнопочный сценарный вход и мобильные отступы:** `«Квартира» | «Батькам 60+» | «Для ОСББ»` с уплотнёнными мобильными отступами `< 640 px` (`space-y-2.5 px-3 py-2.5 sm:space-y-5 sm:px-4 sm:py-5`) и глобальным `scroll-padding-top` на `html`.
- **1-тап таймер налитой воды `evaluateTapWaterTimer` (`v3.1 / v3.1.1`):** в разделе воды кнопка «Позначити: щойно налив воду» сохраняет `tapWaterFilledAtMs` локально (и не сбрасывается при получении `#s=`), показывает детерминированный отсчёт (`fresh` / `warn_20h` / `expired_24h`) и компактную строку условий хранения по ДСанПіН 2.2.4-171-10 (чистая закрытая тара, `+5…+20 °C`, тень, не доливать свежую воду в старую, при сомнениях прокипятить).
- **Правовые и фактологические уточнения (`v3.0.1 → v3.1.1`):** уведомление `+150 млн грн (16.12.2026)` для «СвітлоДІМ» уточнено как дофинансирование **для уже поданных заявок** с отметкой о продлении срока освоения с `20.12.2026` до `31.12.2026`; налоговый ориентир **ІПК ДПС № 4429/ІПК/99-00-21-02-02 (`31.07.2026`)** корректно подан как аналогия из кейса зарядной станции для электромобилей ОСББ (п. 133.4, пп. 181.1/185.1 — порог НДС `1 000 000 грн` и индивидуальный характер ИНК по п. 52.2 НКУ); архивный ярлык `cliff` до `02.2025`; явное разграничение налогового порога `2000 л` и пожарных запретов МВС № `1417`/`67`.
- Остальные инварианты `v2.6`: масштаб `A+` + `2×2` табы, «Екстрена картка блекауту», 4-канальный `AlertBanner`, защита печати iOS PWA, локализация SVG `uk-*/ru-*`, доступность SVG-графиков, автоархивация `programs.ts`.

### 4.4 Переводы (`src/core/i18n/`), SEO / GEO и политика ссылок
- **i18n:** Плоские строго типизированные словари `uk.ts`, `ru.ts`, `en.ts` + отдельный ленивый словарь ОСББ `src/core/i18n/osbb/{uk,ru,en}.ts`, разделение `TranslationDict` vs `AppDict`, глоссарий [`glossary.json`](../src/core/i18n/glossary.json), плюрализация через нативный `Intl.PluralRules`.
- **SEO / GEO:** `sitemap.xml` (с trailing-slash и `hreflang` + `x-default`), `llms.txt`, `JSON-LD` (`WebApplication`, `WebPage`, `Article` с `citation`), статические OpenGraph-карточки `1200×630` `public/og/home-{uk,ru,en}.png` + `og:image` / `twitter:card` в `BaseLayout.astro`.
- **Инвариант внешних ссылок:** строго `https://`, ноль `utm_`/`ref=`, `rel="noopener noreferrer"`, явный индикатор новой вкладки (`sr-only` + `↗`), приоритет официальных гос. доменов (`zakon.rada.gov.ua`, `dsns.gov.ua`, `moz.gov.ua`, `mvs.gov.ua`, `cip.gov.ua`, `fsis.usda.gov`, `aepd.es`). Все внутренние ссылки проверяются в `postbuild`.

---

## 5. Полный функционал (`v1.0 → v3.1`) и автоматизация статей

### 5.1 Вычислительные модули (`src/core/`, 100% чистый TS, 75 unit-тестов)
1. **Модуль A — Энергия и связь (`src/core/energy/`):**
   - `E_usable = capacityWh * DoD * SoH * kT(chemistry, tempC)` (`LiFePO4`, `NMC`, `AGM`), защита холодной зарядки (`<= 0 °C` блокировка `ERB = 0%`; `+1…+5 °C` `LiFePO4` — `0.25C` / `0.1C`; `AGM <= 0 °C` риск замерзания; Пейкерт `AGM` `n=1.20`).
   - `230V AC` vs `12V DC` (`xPON`), конструктор нагрузки, конвертер `mAh -> Wh` + **`evaluatePowerbankPdCompatibility`** (`USB-C PD` `PDO` `9V/12V` проверка совместимости с триггером), проверка пускового пика инвертора, `ERB%` + 24-ч inline SVG + солнечная панель (`calculateColdVocV` проверка `Voc` vs `MPPT`) + **`estimateHybridGenStationCycle`** (гибридный цикл «генератор → зарядная станция» с лимитом `gridChargeW` и КПД), мастер кабелей `9/12V`, чек-лист газового котла (IT-сеть / «плавающий ноль»), пауза 5 мин, Семейный профиль 60+, блок ГСЧС.
2. **Модуль B — Тарифы (`src/core/tariffs/` + `src/core/config/programs.ts`):**
   - Единый реестр сроков действия `programs.ts` (`validUntil`: тарифы КМУ № 483/1245 до `2027-04-30`, ветеранская скидка ДТЭК до `2026-12-31`, «СвітлоДім» до `2026-12-20`).
   - 1/2/3 зоны, **`heatingThresholdMode: 'marginal' | 'cliff'`** для электроотопления `<= 2000 кВт·ч` по `2.64` + подсказка `P >= 16.67%` (строго внутри блока сравнения **3-зонного и 2-зонного** тарифов) и `heatingDocsNote`, ввод «одной цифрой», критерий `N > 5P`, окупаемость счётчика, локальное 2-профильное превью Синергии A+B.
3. **Модуль C — Запасы (`src/core/resources/`):**
   - Хранение АКБ + `.ics`, вода (`Минимальная` / `КМУ № 261`, жара `>= 30 °C` ×2 взрослым, питомцы `~50 мл/кг/сут`, тара `6 л / 20 л / кг`, барьер 24 ч ДСанПіН 2.2.4-171-10 в ред. МОЗ № 1984/2134), расход топлива генератора (`estimateGeneratorFuel`, лимиты МВД № 67 `<= 100 л` / № 1417 `<= 40 л`), памятка ГСЧС/МВД/ДБН + **памятка по CO-датчику `EN 50291` + `.ics` напоминание «TEST»**, расширенная карточка A4 на холодильник.
4. **Модуль D — Автономность дома и хаб ОСББ (`src/core/v2/`):**
   - Трекер ротации `E10` (Закон № 4777-IX `>= 7%` / E10) + моточасы + `.ics`; 24-ч планировщик `00..23` без географии; FIFO-трекер без лекарств; офлайн-таймер холодильника FDA/USDA (`4/24/48 ч`, `> 32 °C -> 1 ч`); остывание комнаты (`+5 °C / 0 °C`, `cornerRoom 0.80`, 48-ч SVG).
   - **Хаб ОСББ (`v2.5`, ленивый чанк `13.96 KB gzip`):**
     - `calcOsbbShare` (`osbbShare.ts`): целочисленная арифметика в копейках и сотых `м²`, общая площадь в собственности (ст. 20, без МЗК), разделение оборудования и сопутствующих работ, аддитивный и точный `gross-up 1/(1-p)` резерв неплатежей (ст. 21), коммерческий коэффициент `k` (ВС № 914/1076/25), инвариант `Math.ceil` (нулевая недостача бюджета).
     - `calcOsbbGenCost` (`osbbGeneratorCost.ts`): строгая изоляция `OPEX` vs `CAPEX` (`includeCapex: false` по умолчанию, безопасно по п. 133.4 НКУ), 2 режима топлива и 2 режима ТО, себестоимость 1 часа работы и доля на `1 м²` / типовые квартиры.
     - `estimateOsbbBackupNeeds`: ориентир мощности и ёмкости для лифтов/насосов/ИТП.
     - `osbbFormatters.ts`: Zero-Markdown текстовый отчёт для Viber/Telegram (`uk/ru/en`, `<= 38` симв./строку) + Ч/Б печатный шаблон A4.

### 5.2 Автоматизация статей (`src/content.config.ts` + `scripts/lint-guides.mjs`)
- Контент в `src/content/guides/{uk,ru,en}/*.md` (**21 слаг × 3 локали = 63 страницы**), управляется **Astro 7 Content Layer API (`glob({ retainBody: false })`)** со строгой Zod v4-схемой (`astro/zod`, `z.url()`, `faq` массив, `lastReviewed`, `datePublished`, `dateModified`, `sourceHash`, `validUntil`, allowlisted `calculatorHashPreset`, блокировка `utm_`/маркетплейсов/донатов).
- **Все 21 слаг каталога гайдов:** `12v-dc-vs-230v-ac-xpon`, `apartment-building-svitlodim-osbb`, `cable-9v-12v-pd-multimeter`, `comms-blackout-xpon-vs-cell-towers`, `comms-without-power-112`, `electric-heating-tariff-264-documents`, `erb-recovery-cycles-and-portable-solar`, `family-60plus-blackout-readiness`, `fridge-freezer-fda-4-24-48-cycles`, `gas-boiler-it-grid-floating-neutral`, `gas-boiler-phase-neutral`, `gas-stove-safety-and-tariff-heating-2000`, `generator-mia-67-e10-fuel-safety`, `inverter-surge-fridge-boiler-pump`, `lifepo4-vs-nmc-vs-agm-winter`, `one-warm-room-condensation-microclimate`, `one-warm-room-frost-pipes`, `osbb-generator-opex-taxes-and-accounting` (#21), `power-return-surge-protection-checklist`, `tariff-arbitrage-vs-night-recharge`, `water-reserve-kmu-261-and-24h-barrier`.
- `scripts/lint-guides.mjs` проверяет все гайды и ОСББ-модуль на Red Zone / OPSEC, raw active HTML (`R2-RAW-HTML`), **`OSBB-NO-FREE-TEXT`**, **`OSBB-NO-PAYMENT`**, валидность `#preset=`, паритет слагов и канонических чисел из `glossary.json` между `uk/ru/en`, наличие `diagramSvg`. Еженедельный GitHub Action `.github/workflows/link-check.yml` проверяет внешние официальные ссылки.
- **Фактические метрики `npm run verify` (`2026-12-18`, `v3.1.1`, коммит `6f5c640`, код выхода `0`):**
  - Vitest `5.1.2`: **`75/75`** unit-тестов (`6` файлов, включая `#s=v1/...` и legacy `#s=v1,...`, сохранность `tapWaterFilledAtMs`, `evaluateTapWaterTimer`, `formatParentViberMessage` + `openInBrowserHint`, `uiMode`/`fontScale`/`#s=` 14 полей, `getProgramExpiryStatus` и запрет `*, _, ~, \`` + `<= 32` симв. в Viber).
  - `lint:guides`: **`63`** файла (`21` слаг), **`0`** ошибок (включая `GUIDE-SVG-LOCALE` и `PROGRAMS-*`).
  - `npx astro check` (`TypeScript 6.0.3`): **`75`** файлов, **`0`** ошибок, `0` предупреждений, `0` подсказок.
  - `npm run build` (`Astro 7.5.2` + `workbox-build 7.4.1` + `postbuild`): **`74`** собранные страницы (**`71`** Zero-JS статических HTML-страниц), **`182.13 KB gzip`** precache (`24` entries, лимит `200 KB`, запас `17.87 KB`), `dist/_headers` (`4` правила, `<= 2000` симв./строку, `3` script + `1` style `sha256`, `Strict-Transport-Security: max-age=15768000`).
  - Playwright `1.66.0` E2E: **`19/19`** тестов (вкл. Linux/Ubuntu 26.04 GitHub Actions CI, `0` `securitypolicyviolation`, Axe `wcag22aa` в обеих темах, `Strict-Transport-Security`, холодный офлайн «Для ОСББ» и кеширование `/ru/`, скрытый ОСББ-аккордеон в «Батькам 60+», `#s=v1/...` + сохранность таймера воды, условия ДСанПіН у таймера, `FAQPage` JSON-LD, `360px` / `375px + A+`, `320px` reflow, «Екстрена картка», Zero-Egress, `#preset=`).
  - Живой продакшн (`https://energokompas.org`, проверено `curl` `2026-12-18`): `200 OK`, `Strict-Transport-Security: max-age=15768000`, `Content-Security-Policy` (`3` script + `1` style `sha256`), `http -> 301 https`, `TLS 1.1` отклонён (`Minimum TLS 1.2`), `/` → `301` → `/uk/`, `force-trailing-slash`, `email-decode = 0`, `<script> = 0` и `cdn-cgi/rum = 0` на `/uk/privacy/`.

### 5.3 Финальный статус запуска (P0 — закрыто)
- **Выполнено (`2026-12-18`):** опубликован открытый Git-репозиторий (`https://github.com/energokompas/energokompas`, организация без смешения с коммерческими проектами, `Apache-2.0`, GitHub Actions CI зелёный), домен `https://energokompas.org` задеплоен на Cloudflare Workers Static Assets (`workers_dev: false`, `preview_urls: false`, `Always Use HTTPS`, `Minimum TLS 1.2`, `Strict-Transport-Security: max-age=15768000` в `dist/_headers`), активен `privacy@energokompas.org` (Email Routing Active, Catch-all Disabled), отключены все Cloudflare-инъекции (Email Obfuscation, Replace insecure JS, RUM, Rocket Loader, Speed Brain, Bot Fight Mode, Bot Preference Sync, Share site and page insights).

---

## 6. Готовый промпт для загрузки в Gemini Deep Research (пост-релизный аудит улучшений и точек роста `v3.2+`)

Скопируйте текст ниже и приложите к нему этот файл (`docs/PROJECT_CONTEXT_FOR_AUDIT.md`):

> **Промпт для Gemini Deep Research:**
>
> Изучи приложенный документ с полным описанием проекта **«Домашній енергокомпас» (`v3.1.1`)** — уже работающего в продакшене (`https://energokompas.org`, открытый код: `https://github.com/energokompas/energokompas`) 100% клиентского offline-first PWA-симулятора и образовательного хаба (`63` Zero-JS гайда, лицензия Apache-2.0, `AS IS`, поддерживается частным лицом в Испании / ЕС строго некоммерчески).
>
> Проведи **аудит точек роста и конкретных улучшений для релизов `v3.2+`** по состоянию на **`2026-12-18`**, строго оставаясь в **Зелёной зоне** (без бэкенда, без аналитики/трекеров, без монетизации/брендов/донатов, без OPSEC-геолокации и без медицинских советов):
> 1. **Реальная бытовая польза и пробелы функционала:** каких ещё 100% детерминированных офлайн-инструментов или сценариев не хватает жителям Украины (семьи в квартирах, пожилые люди 60+, частные дома, правления ОСББ) на зиму 2026/2027 и весну 2027 (с учётом истечения программ `20.12.2026`, `31.12.2026` и тарифов КМУ `30.04.2027`)?
> 2. **UX/UI и виральность в мессенджерах (Viber / Telegram / WhatsApp):** как улучшить первый экран, простоту для пользователей 60+, печатные листовки A4, обмен снимками `#s=v1/...` и офлайн-поведение (в т.ч. при холодном переключении `ru/en` и на iOS Safari)?
> 3. **Производительность и бюджет `precache`:** сейчас App Shell `precache` составляет `182.13 KB gzip` (лимит `200 KB`, мягкая цель `<= 150 KB`). Какие архитектурные оптимизации на текущем стеке (`Astro 7 + React 19 + workbox-build`) дадут максимальное снижение веса без потери холодного офлайна?
> 4. **Органический SEO / GEO рост без трекеров:** какие новые вечнозелёные темы гайдов (`#22–30`), доработки `JSON-LD` / `og:image` / `llms.txt` и способы этичного распространения (СМИ, волонтёрские чаты, ОСББ-сообщества, Google Search Console) принесут максимум реальной пользы людям?
> 5. **Контрольная проверка продакшена и регуляторики:** есть ли скрытые риски или упущенные мелочи после выхода на живой домен `energokompas.org` (в т.ч. редирект `www`, заголовки безопасности, актуальность законов Украины и ЕС на декабрь 2026)? Раздели рекомендации по приоритетам: **P1 (быстрые победы с высокой пользой)**, **P2 (следующий релиз v3.2)** и **Не делать (Красная зона)**.
