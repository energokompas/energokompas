# «Домашній енергокомпас» (Home Energy Compass) — Complete Project Context for External & Deep Research Audit

> **Назначение файла:** Единый самодостаточный контекст проекта для загрузки в **Gemini Deep Research** и другие инструменты комплексного аудита (проверка актуальности, валидности расчётов, регуляторных рисков «Зелёная/Красная зона», безопасности, локального хранения данных, i18n, SEO/GEO, **дизайна / UX / UI и удобства пользователей**, автоматизации статей и точек роста).
> **Последнее обновление снимка:** `2027-01-01` · **Версия:** `v5.6.1` (поверх `v5.6.0` для **`https://energokompas.org`**). В `v5.6.1` завершена Волна 2 из 6 новых гайдов (`43` темы × `3` языка = `129` HTML-статей + `129` `.md`-зеркал) и расширен каталог до `30` хэш-пресетов (`#preset=*`) с сохранением `0 KB JS` на статьях и статического офлайн-баннера.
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
  - `Referrer-Policy: no-referrer`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Strict-Transport-Security: max-age=31536000; includeSubDomains`, `Cross-Origin-Opener-Policy: same-origin`, `Cross-Origin-Resource-Policy: same-origin`.
  - `/sw.js`: `Cache-Control: no-cache`; `/_astro/*`: `public, max-age=31536000, immutable`.

---

## 3. «База данных» (клиентское хранение) и политики безопасности данных

- **Серверная БД отсутствует принципиально** (Zero-Backend architecture). Персональные данные пользователей никуда не отправляются и нигде на сервере не хранятся.
- **Локальное хранилище состояния (`localStorage`, ключ `energokompas:state:v1`):**
  - Хранит только числовые/перечислимые технические настройки `AppStateV1` (ёмкость, нагрузки, тарифные кВт·ч, запасы воды и timestamp `tapWaterFilledAtMs` локально, топлива, FIFO без лекарств, таймер холодильника, параметры остывания, солнечной панели, `osbbShare` и `osbbGen` без единой строки PII, тему).
  - **Защита импорта JSON и хранилища (`src/core/state/schema.ts`, `stateContext.tsx`, `FooterSettings.tsx`, `AppShell.tsx`):** предварительная проверка `file.size <= 102_400` **до** чтения файла в память, проверка глубины вложенности JSON (`exceedsJsonDepthLimit <= 16`) до `JSON.parse`, отсечение ключей **`__proto__`**, **`constructor`**, **`prototype`** через `JSON.parse` reviver, жёсткий **clamping** числовых диапазонов (вкл. положительный integer `tapWaterFilledAtMs | null`), `try/catch` вокруг самого геттера `window.localStorage` (in-memory fallback при `SecurityError` + предупреждение `storageWriteWarn` в UI), `200 мс` debounce записи + немедленный flush на `pagehide` и `visibilitychange (hidden)` (критично для мобильных браузеров/iOS PWA), защита от цикла обратной записи в `storage`-событии, `30s` cooldown через `sessionStorage` на `vite:preloadError`.
  - **Stateless-снимок настроек `#s=v2/...` (`src/core/state/snapshot.ts`):** строго числовой 19-полевой кортеж с безопасным разделителем `/` (включая `xponLoadW`, `dcIdleW`, `sealedBottledL`, `tapDrinkingL` и флаг `electricStoveOnly` для пульта 60+; 100% обратная совместимость с `#s=v1/...` и legacy `#s=v1,...`; ноль строк, дат и PII) с жёстким клампингом, неразрушающим merge в живой state при `hashchange` (`APPLY_SNAPSHOT_HASH` не затирает тему/тарифы/ОСББ/FIFO и **сохраняет активный таймер `tapWaterFilledAtMs`**) и немедленной очисткой URL через `history.replaceState`.
  - **iOS 7-Day Safari ITP & Telegram WebView Shields (`AppShell.tsx`):** компактный баннер A2HS только для iOS Safari вне `standalone` с предупреждением о 7-дневной очистке `localStorage`/кэша и отдельной пометкой про перенос данных только через JSON, а также автодетектор встроенного WebView Telegram (`TelegramWebviewProxy` / `TelegramWebview`) с советом открыть страницу во внешнем браузере (Safari / Chrome).
  - **Контроль пользователем:** локальный экспорт JSON, импорт JSON, индикатор занятого места `navigator.storage.estimate()` и кнопка полного удаления **«Очистити всі локальні дані»** (удаляет все ключи `energokompas:*` в `localStorage`/`sessionStorage`, с опцией очистки `Cache Storage`).
- **Офлайн-кэш (`Cache Storage` / Workbox + `navigator.storage.persist()`):**
  - Раздельные изолированные кэши `-v2` (с автоочисткой устаревших `-v1` при активации SW): `workbox-precache-*` (App Shell `/uk/` + ядро + `OsbbToolsHub`), `energokompas-locales-v2` (`/ru/`, `/en/` + чанки `ru/en`, `maxEntries: 32`), `energokompas-tabs-v2` (вторичные вкладки и словари `tariffs/`, `resources/`, `engineer/`, `tco`, `solidFuel`, `v2.*`, `maxEntries: 24`), `energokompas-guides-v2` (`maxEntries: 200`), `energokompas-svg-v1` (`maxEntries: 60`), `energokompas-static-v2` (`/privacy/`, `/about/`, `/print-pack/`, `maxEntries: 20`), TTL `90` дней.

---

## 4. Современные стандарты разработки, стек, дизайн и UX/UI

### 4.1 Точные версии зависимостей (`package.json`)
- **Runtime / UI / Framework:** `astro: ^7.5.5`, `@astrojs/react: ^7.1.11`, `react: ^19.3.1`, `react-dom: ^19.3.1`, `tailwindcss: ^4.3.5`, `@tailwindcss/vite: ^4.3.5`, прямой `workbox-build: ^7.4.1` (`scripts/generate-sw.mjs` + статический `public/manifest.webmanifest`, без `@vite-pwa/astro`).
- **Tooling & QA:** `typescript: ^6.0.3` (`strict`, `noUncheckedIndexedAccess`, `verbatimModuleSyntax`, ноль `any`), `@astrojs/check: ^0.9.12`, `vitest: ^5.1.2`, `@playwright/test: ^1.66.1`, `@axe-core/playwright: ^4.14.1` (`wcag22aa`), `wrangler: ^4.177.0`.
- **Аудит зависимостей (`npm audit`):** **`0` critical, `0` high** (осталось 7 build-time moderate уведомлений в транзитивных `css-what`/`glob`, не попадающих в клиентский `dist/`).
- **Zero Bloat:** нет Redux, Zustand, `i18next`, `dayjs`/`date-fns`, внешних иконок и веб-шрифтов.

### 4.2 Архитектура страниц, маршрутов и бандла
- `/` (`src/pages/index.astro` + `public/_redirects`): `0 KB JS`, статическая входная точка с `301`-редиректом на `/uk/`.
- `/[lang]/` (`src/pages/[lang]/index.astro`, `uk | ru | en`): **единственная** страница с интерактивным островом React 19 (`AppShell.tsx`, `client:load`).
- `/[lang]/guides/`: **журнальный блог** (Featured-статья + сетка 2 колонки + липкий сайдбар справа + локальный офлайн-поиск через `/guides-search.js` `<= 4 KB`, 0 внешних запросов, 0 `?q=`).
- `/[lang]/guides/page/[2..5]/` и `/[lang]/guides/category/[cluster]/`: **33 статических страницы (`0 KB JS`)** с пагинацией (`rel="prev"` / `rel="next"`) и 7 тематическими рубриками.
- `/[lang]/guides/[slug]/`: **129 статических страниц (`0 KB JS`, 43 слага × 3 языка)** + **129 статических Markdown-зеркал (`/[lang]/guides/[slug].md`, `text/markdown; charset=utf-8`)**, Content Layer API `glob({ retainBody: false })`, `JSON-LD` (`@graph` с `@id`: `Article` + тематическое `og/*.png` + `BreadcrumbList` -> `/[lang]/guides/category/...` + опциональный `FAQPage`), `<link rel="alternate" type="text/markdown">`, SVG-схемы `/guides-svg/*.svg`, видимый FAQ-блок `<details>`, адаптивные таблицы (`overflow-x-auto`), статический `0 KB JS` баннер офлайн-сохранения и CTA `#preset=...`.
- `/[lang]/privacy/`, `/[lang]/about/` и `/[lang]/print-pack/`: **9 статических страниц (`0 KB JS`)** с чистым CSS-переключателем тёмной темы (`:root:has(#css-theme-dark:checked)`), двусторонним A4-комплектом для печати (`print-pack/`, включая 3 строки ручной «передачи смены» 60+) и формулировкой добровольного целевого ориентира доступности (**EN 301 549 V4.1.1 (2026) / ДСТУ EN 301 549:2022 / WCAG 2.2 AA**) с охватом автотестов Axe (`wcag22aa`).
- `/404.html`: `0 KB JS` (`noindex`), кэшируется в `precache`.
- `/sitemap.xml` (`177` URL), `/robots.txt`, `/llms.txt` (`43 guides x 3 locales = 129 HTML + 129 .md`, `text/plain; charset=utf-8`, `30` `#preset=`): статическая генерация при сборке; `<link rel="describedby" href="/llms.txt">` в `BaseLayout.astro`.
- **Бюджет `precache` Workbox (`v5.6.1` на React 19 + Astro 7 + `workbox-build`):** **`<= 150.00 KB gzip` мягкая цель / `<= 200.00 KB` жёсткий лимит** (`~148.35 KB gzip`, `16` precache entries за счёт ленивого сплита `tariffs/`, `resources/`, `engineer/`, `QuickSetupWizard`, `EmergencyCardDialog`, `FooterSettings`, `v2.*`, `tco`, `solidFuel` и выноса `src/styles/blog.css`; вторичные вкладки/чанки кэшируются `CacheFirst` после активации SW; `guides/**`, `guides-search.js`, `blog.*.css`, `*.md`, `print-pack/**`, `og/**` и `512px` иконки вне precache).

### 4.3 Deep-Dive по дизайну, UX/UI, информационной архитектуре и доступности (главный фокус текущего аудита)

#### А. Визуальная система, темы и типографика (`src/styles/global.css`)
- **2 адаптивные темы** (светлая тема по умолчанию везде + ручной 1-кнопочный переключатель на тёмную):
  - **High-Contrast Light (основная по умолчанию везде):** фон `#f4f5f7`, карточки `#ffffff`, тональные кнопки `#eceff4` (без серых рамок), монохромный активный инк `#0f172a`, акцент `#0369a1` (`>= 4.5:1`, автотест Axe WCAG 2.2 AA в обеих темах).
  - **Soft Dark (опциональная для блэкаутов и 60+):** фон `#121212` (антигаляция, без чистого `#000000`), карточки `#191c23` / `#222631`, текст `#F1F5F9`, акцент `#38bdf8`, рамки `--border-subtle: #526075` (`>= 3.4:1` WCAG 2.1/2.2 SC 1.4.11).
- **Типографика:** системный стек `system-ui, -apple-system, Segoe UI, Roboto, sans-serif` (`0 KB`), повсеместно `font-variant-numeric: tabular-nums` для стабильной ширины цифр в калькуляторах, `scroll-margin-top` (`134–148 px`) и глобальный `scroll-padding-top` на `html` для якорных переходов, поддержка `prefers-reduced-motion`. Инлайн-спрайт иконок (`IconSprite.astro`) дополнен иконками приборов (`#ic-lamp`, `#ic-laptop`, `#ic-fridge`, `#ic-flame`, `#ic-battery`, `<= 2 KB`).
- **Эргономика касания:** все кнопки, табы, чипы, плитки, степперы `−/+` и ползунки `.ek-slider` имеют минимальную высоту/размер касания `>= 48×48 px` (ДСТУ EN 301 549:2022 / WCAG 2.2 AA), без CSS-транзишенов на `background-color` / `color`.

#### Б. Компоновка экрана и навигация (`AppShell.tsx`, `TopBar.tsx`, `BottleneckStrip.tsx`)
- **`TopBar` (`<= 65 px`, `max-w-6xl`):** бренд, статус сети, центральная навигация **`Калькулятор` | `Гайди` | `Друк A4`** (активная плашка только у текущего раздела), кнопка `A+` (на `>= 640 px`), SEO-переключатель языков (`UK / RU / EN`), кнопка темы и мобильный бургер-дроуер. На мобильных `< 640 px` `TopBar` **открепляется** (SC 2.4.11).
- **`BottleneckStrip` (`< 1024 px` мобильный/планшет):** компактная липкая строка-индикатор «Світло · Інтернет · Вода»; на десктопе (`>= 1024 px`) скрыта, а запас питьевой воды интегрирован в правую карточку Hero.
- **3 основные вкладки (`role="tablist"`, underline-стиль) + компактная полоса базы знаний внизу:**
  1. **«Енергія» (`EnergyTab.tsx`, eager):** 2-колоночный десктопный сплит (`1.2fr / 1fr`) с липким Hero KPI справа и вводом/конструктором нагрузки слева, сравнение `230V AC` vs `12V DC`, красный блок ГСЧС и **7 сворачиваемых аккордеонов** ниже.
  2. **«Тарифи» (`TariffsTab.tsx`, lazy):** 2-колоночный десктопный сплит с липким итогом справа и вводом квитанции / зонами КМУ `4.32 / 2.16 / 2.64` слева.
  3. **«Запасы» (`ResourcesTab.tsx`, lazy):** единый 2-колоночный десктопный сплит (`Вода і холодильник` | `Генератор і дім` | `Будинок / ОСББ`), калькулятор воды и холодильник на первом экране + кнопка A4 и ленивый хаб ОСББ (`OsbbToolsHub.tsx`).
  4. **Полоса «База знань: практичні гайди (0 KB JS)» (`GuidesTab.tsx`, lazy под вкладками):** кнопка «Зберегти всі гайди офлайн» (батчами по 5 страниц с кэшированием `/[lang]/guides/` и `/[lang]/print-pack/`), «Усі гайди →» и 3 избранные ссылки.
- **Компактный `Footer.astro`:** 2-колоночная сетка на десктопе (`AS IS` / Apache-2.0 слева, гуманитарный блок UNITED24 + Красный Крест справа), 1 горизонтальная навигационная строка внизу.
- **Печать и экспорт для мессенджеров:**
  - 3 независимых Ч/Б печатных листа A4 без `window.open` и без `unsafe-inline` — через `body[data-print-target="fridge" | "osbb-share" | "osbb-gen"]` и выделенный `#ek-print-root` (удобно печатать дома или вешать на доску в подъезде).
  - Zero-Markdown текстовый экспорт для Viber/Telegram (`<= 38` симв./строку, неразрывные пробелы `\u00A0`, ноль звёздочек `*`, готов к вставке без поломки форматирования).

#### В. Что внедрено в UX и модулях 2027 (`v2.6 → v5.6.1`)
- **Двухуровневый UX (`uiMode: 'simple' | 'expert'`) + Мастер первого входа (`v5.4`):** при первом пустом визите без `#preset=`/`#s=` отображается сворачиваемый 3-шаговый `QuickSetupWizard` (жильё / приоритеты / техника -> преднастройка `AppStateV1` и кнопка «Пропустить» в 1 тап). Вверху встроен **Офлайн-щит** (`0/43 [Завантажити]`, кнопки `>= 48 px`, iOS A2HS / Chrome `beforeinstallprompt`).
- **Модули `v5.4–v5.5`:** совместный режим `AC+DC` + равная база `dcGainOverAcPct` и `dcIdleW = 4 Вт` на дефолтной станции; пульт блэкаута `EmergencyCardDialog` с таймерами 5 мин и 24 ч + передача через `#s=v2/...`; **5-источниковый TCO-компаратор 1 кВт·ч** и калькулятор **«Енергокредиту» КМУ № 673 / № 1407**; **планировщик «Окна света»** (стирка / бойлер / станция / предел кВт без схем щитка); **твердотопливный котёл** (закипание 50 л за `7–10.5 мин` и ИБП под прогорание закладки); **септик** (`80 Вт` аэратор + `750 Вт ×4` фекальный насос); **летний режим АКБ** (`> +30 °C` деградация + 3-мес `.ics` BMS); **аварийный слив бойлера** (`50/80/100 л` с 2-шаговой блокировкой крана и автомата); предупреждение по индукционным плитам (`< 20 кГц`); памятка ОСББ о первых 5 минутах для лифтов/насосов; 3 строки «передачи смены 60+» на `/[lang]/print-pack/`.
- **Актуальность программ на `2027-01-01`:** тариф КМУ № 1245 (`4.32 / 2.16 / 2.64` до `30.04.2027` + слайдер сценариев после `30.04.2027`), «СвітлоДІМ» (закрытие отчётности транша 2026 `29.12.2026` по КМУ № 1612, базовая рамочная норма КМУ № 106 на 2027 г.), ветеранская скидка `dtek_veteran_discount` (`2026-12-31`) с `2027-01-01` автоматически переведена `getProgramExpiryStatus` в статус `expired` с нейтральной подсказкой о проверке продления.

### 4.4 Переводы (`src/core/i18n/`), SEO / GEO и политика ссылок
- **i18n:** Плоские строго типизированные словари `uk.ts`, `ru.ts`, `en.ts` + отдельный ленивый словарь ОСББ `src/core/i18n/osbb/{uk,ru,en}.ts`, разделение `TranslationDict` vs `AppDict`, глоссарий [`glossary.json`](../src/core/i18n/glossary.json), плюрализация через нативный `Intl.PluralRules`.
- **SEO / GEO:** `sitemap.xml` (с trailing-slash и `hreflang` + `x-default`), `llms.txt`, `JSON-LD` (`WebApplication`, `WebPage`, `Article` с `citation`), статические OpenGraph-карточки `1200×630` `public/og/home-{uk,ru,en}.png` + `og:image` / `twitter:card` в `BaseLayout.astro`.
- **Инвариант внешних ссылок и UX-интерактивности (`v4.0`):** строго `https://`, ноль `utm_`/`ref=`, **обязательный `rel="noopener noreferrer nofollow"`** на всех внешних `<a>`-ссылках (проверяется в `lint-guides` и `[EXT-LINK-NOFOLLOW]` в `postbuild` — нулевая передача SEO-веса наружу при сохранении `JSON-LD citation`), явный индикатор новой вкладки (`sr-only` + `↗`), приоритет официальных гос. доменов (`zakon.rada.gov.ua`, `dsns.gov.ua`, `moz.gov.ua`, `mvs.gov.ua`, `cip.gov.ua`, `fsis.usda.gov`, `aepd.es`) и глобальный `cursor: pointer` на всех ссылках, вкладках, кнопках и интерактивных контролах. Все внутренние ссылки проверяются в `postbuild`.

---

## 5. Полный функционал (`v1.0 → v3.1`) и автоматизация статей

### 5.1 Вычислительные модули (`src/core/`, 100% чистый TS, 85 unit-тестов в 8 файлах)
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

### 5.2 Автоматизация статей (`src/content.config.ts`, `src/core/blog/categories.ts` и `scripts/lint-guides.mjs`)
- Контент в `src/content/guides/{uk,ru,en}/*.md` (**43 слага × 3 локали = 129 страниц HTML + 129 чистых `.md` зеркал** со статическим `0 KB JS` офлайн-баннером и `30` allowlisted `#preset=...` диплинками; узкая читабельная колонка `max-w-3xl`, SVG-схема вынесена под текст), управляется **Astro 7 Content Layer API (`glob({ retainBody: false })`)** со строгой Zod v4-схемой (`astro/zod`, `z.url()`, `faq` массив, `lastReviewed`, `datePublished`, `dateModified`, `sourceHash`, `validUntil`, allowlisted `calculatorHashPreset`, блокировка `utm_`/маркетплейсов/донатов). Кластеры рубрик описаны в `src/core/blog/categories.ts` (`7` кластеров × `3` локали = `21` статическая страница рубрик + `12` страниц пагинации `/guides/page/2..5/`).
- **Все 43 слага каталога гайдов (`#1–#30` + `v5.6a #31–#37` + `v5.6b #38–#43`):** `12v-dc-vs-230v-ac-xpon`, `apartment-building-svitlodim-osbb`, `cable-9v-12v-pd-multimeter`, `comms-blackout-xpon-vs-cell-towers`, `comms-without-power-112`, `electric-heating-tariff-264-documents`, `erb-recovery-cycles-and-portable-solar`, `family-60plus-blackout-readiness`, `fridge-freezer-fda-4-24-48-cycles`, `gas-boiler-it-grid-floating-neutral`, `gas-boiler-phase-neutral`, `gas-stove-safety-and-tariff-heating-2000` (очищен в `v5.6a` строго под безопасность стационарного газа без дубля 2000 кВт·ч), `generator-mia-67-e10-fuel-safety`, `inverter-surge-fridge-boiler-pump`, `lifepo4-vs-nmc-vs-agm-winter`, `one-warm-room-condensation-microclimate`, `one-warm-room-frost-pipes`, `osbb-generator-opex-taxes-and-accounting` (#21), `power-return-surge-protection-checklist`, `tariff-arbitrage-vs-night-recharge`, `water-reserve-kmu-261-and-24h-barrier`, `all-electric-apartment-tourist-burner-safety` (#22), `charging-station-ups-eps-mode-10ms-20ms` (#23), `voltage-relay-settings-after-blackout` (#24), `borehole-pump-hydroaccumulator-blackout` (#25), `draining-heating-pipes-frost-private-house` (#26), `spring-generator-conservation-e10-storage` (#27), `osbb-energy-financing-2027-eopora-credits` (#28), `generator-noise-rules-moz-463-osbb-neighbors` (#29), `balcony-solar-and-active-consumer-net-billing` (#30), `solid-fuel-boiler-boilover-ups` (#31), `blackout-kwh-tco-cost-comparison` (#32), `house-energy-credit-673-compensation` (#33), `electric-boiler-emergency-water-drain` (#34), `light-window-planner-washer-boiler-station` (#35), `septic-aerator-fecal-pump-backup` (#36), `portable-station-vs-inverter-external-battery` (#37), `summer-lifepo4-nmc-storage-bms-calibration` (#38), `induction-multicooker-kettle-wh-budget` (#39), `high-floor-no-water-sewer-sanitary-protocol` (#40), `hot-food-without-power-gas-thermos-soaking` (#41), `tariff-after-april-2027-two-zone-payback` (#42), `summer-heatwave-blackout-water-fridge-12v` (#43).
- `scripts/lint-guides.mjs` проверяет все `129` гайдов и ОСББ-модуль на Red Zone / OPSEC, raw active HTML (`R2-RAW-HTML`), `OSBB-NO-FREE-TEXT`, `OSBB-NO-PAYMENT`, валидность `#preset=`, паритет слагов и канонических чисел (`2.5 / 5.0 / 7.5 / 21.0` для КМУ № 261 + `glossary.json`) между `uk/ru/en`, наличие `diagramSvg`, запрет длинных тире и эмодзи. Еженедельный GitHub Action `.github/workflows/link-check.yml` проверяет внешние официальные ссылки.
- **Фактические метрики `npm run verify` (`v5.6.1`, `2027-01-01`):** Vitest `94/94` (`9` файлов), `lint:guides` `129` файлов (`43` слага) / `0` ошибок, `npx astro check` `116` файлов / `0` ошибок, `npm run build` `179` страниц (`173` строго `0 KB JS` + `3` индексные блога с `/guides-search.js` + `3` App Shell) + `129` `.md` + `3` JSON, `precache: ~148.35 KB gzip` (`16` entries), `24` `og/*.png`, `18` `guides-svg/*.svg`, Playwright E2E `30/30` тестов (вкл. `wcag22aa`, Zero-Egress, Offline Mode, `-v2` кэши).

### 5.3 Финальный статус запуска (P0 — закрыто)
- **Выполнено:** опубликован открытый Git-репозиторий (`https://github.com/energokompas/energokompas`, организация без смешения с коммерческими проектами, `Apache-2.0`, GitHub Actions CI зелёный), домен `https://energokompas.org` задеплоен на Cloudflare Workers Static Assets (`workers_dev: false`, `preview_urls: false`, `Always Use HTTPS`, `Minimum TLS 1.2`, `Strict-Transport-Security: max-age=31536000; includeSubDomains` + `charset=utf-8` для `.md`/`/llms.txt` в `dist/_headers`), активен `privacy@energokompas.org` (Email Routing Active, Catch-all Disabled), отключены все Cloudflare-инъекции (Email Obfuscation, Replace insecure JS, RUM, Rocket Loader, Speed Brain, Bot Fight Mode, Bot Preference Sync, Share site and page insights).

---

## 6. Готовый промпт для загрузки в Gemini Deep Research (контрольный аудит `v5.6.1+`)

Скопируйте текст ниже и приложите к нему этот файл (`docs/PROJECT_CONTEXT_FOR_AUDIT.md`):

> **Промпт для Gemini Deep Research:**
>
> Изучи приложенный документ с полным описанием проекта **«Домашній енергокомпас» (`v5.6.1`)** — работающего на живом домене `https://energokompas.org` (открытый код: `https://github.com/energokompas/energokompas`) 100% клиентского offline-first PWA-симулятора и блога (`129` статей `0 KB JS` + `129` `.md`-зеркал, `21` страница рубрик, пагинация `/page/2..5/` с `0 KB JS`, локальный офлайн-поиск на `/[lang]/guides/`, лицензия Apache-2.0, `AS IS`, поддерживается частным лицом в Испании / ЕС строго некоммерчески).
>
> Проведи **контрольный пред-маркетинговый аудит дизайна, UX/UI, точности расчётов, SEO/GEO и комплаенса на `2027-01-01`**, изучив как этот документ, так и публичные страницы на `https://energokompas.org`, строго оставаясь в **Зелёной зоне** (без бэкенда, без аналитики/трекеров, без монетизации/брендов/донатов, без OPSEC-геолокации и без медицинских советов):
> 1. **Дизайн, UX/UI и первый экран:** оцени баланс нового `QuickSetupWizard`, верхнего «Офлайн-щита», совместного Hero `AC+DC`, пульта `EmergencyCardDialog`, `30` `#preset=` диплинков (вкл. `tco-compare`, `house-credit-673`, `boiler-window`, `window-schedule`, `solid-fuel-ups`, `summer-akb-storage`, `tariff-post-apr2027`) и `/[lang]/print-pack/`. Что ещё мешает обычному пользователю или 60+ без снижения инженерной точности?
> 2. **Актуальность норм и калькуляторов в 2027 году:** проверь все модули 2027 года (`КМУ № 261`, `КМУ № 673 / № 1407`, «СвітлоДІМ» КМУ № 106/1612, «ГрінДІМ», истечение `dtek_veteran_discount` с `31.12.2026`, горизонт тарифов КМУ № 1245 `30.04.2027`). Есть ли устаревшие ссылки, продлённые акции или фактологические расхождения на `2027-01-01`?
> 3. **Производительность и бюджет `precache`:** текущий App Shell `precache` держится около `~148.4 KB gzip` (лимит `200 KB`, цель `<= 150 KB`), кэши `-v2` хранят до `200` страниц гайдов. Есть ли скрытые узкие места холодного старта или iOS Safari PWA?
> 4. **Органический SEO / GEO и дистрибуция:** оцени 43 вечнозелёных гайда, рубрикацию без каннибализации (`#14`, `#4/#15`, `#31-#43`), `llms.txt`, `sitemap.xml` и статические `.md`-зеркала (`text/markdown; charset=utf-8`). Какие этичные каналы и форматы распространения (ОСББ, волонтёры, местные медиа, справочники) дадут максимум пользы в 2027 году?
> 5. **Контрольная проверка продакшена и регуляторики:** есть ли скрытые риски или пробелы на `https://energokompas.org` (заголовки `_headers`, GDPR Art. 13, LSSI-CE, EU CRA / PLD FOSS exemption, OSBB, OPSEC Указ № 1151/2026)? Раздели рекомендации на: **P0 (исправить до продвижения)**, **P1 (следующий патч)**, **P2 (бэклог 2027)** и **Не делать (Красная зона)**.
