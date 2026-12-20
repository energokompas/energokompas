#!/usr/bin/env node
/**
 * Generates 1200x630 thematic OG PNG cards in public/og/ for all 7 guide clusters x 3 locales.
 * Uses Playwright Chromium headless screenshot (system fonts only, zero external network).
 */

import fs from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';

const OUT_DIR = path.join(process.cwd(), 'public', 'og');
fs.mkdirSync(OUT_DIR, { recursive: true });

const SITE_LABELS = {
  uk: { brand: 'Домашній енергокомпас', badge: 'Офлайн-довідник (AS IS · 0 KB JS)', url: 'energokompas.org' },
  ru: { brand: 'Домашній енергокомпас', badge: 'Офлайн-справочник (AS IS · 0 KB JS)', url: 'energokompas.org' },
  en: { brand: 'Home Energy Compass', badge: 'Offline Reference (AS IS · 0 KB JS)', url: 'energokompas.org' },
};

const CLUSTERS = {
  osbb: {
    accent: '#38bdf8',
    uk: { tag: 'ОСББ · Будинок', title: 'Резервне живлення будинку та фінансування', sub: 'СвітлоДім, єОпора, 0–5–7%, шумові норми МОЗ № 463, прозорий кошторис на мешканця.' },
    ru: { tag: 'ОСМД · Дом', title: 'Резервное питание дома и финансирование', sub: 'СвітлоДім, єОпора, 0–5–7%, шумовые нормы МОЗ № 463 и прозрачная смета на квартиру.' },
    en: { tag: 'HOA · Building', title: 'Apartment Building Backup Power & Grants', sub: 'SvitloDim, eOpora, 0–5–7% loans, MOH Order No. 463 noise limits & transparent shares.' },
  },
  boiler: {
    accent: '#fb923c',
    uk: { tag: 'Котел · 230V · Реле', title: 'Газовий котел, ДБЖ/EPS та захист після світла', sub: 'Чиста синусоїда, фазозалежність, реле 185–245 В, пауза 5 хв і заборона занулення ДСНС.' },
    ru: { tag: 'Котёл · 230V · Реле', title: 'Газовый котёл, ИБП/EPS и защита после света', sub: 'Чистый синус, фазозависимость, реле 185–245 В, пауза 5 мин и запрет самодельного зануления.' },
    en: { tag: 'Boiler · UPS · Relay', title: 'Gas Boiler, UPS/EPS & Power-Return Safety', sub: 'Pure sine wave, neutral/earth rules, 185–245 V relay thresholds & 5-minute startup delay.' },
  },
  water: {
    accent: '#22d3ee',
    uk: { tag: 'Вода · Тепло · Холод', title: 'Вода 24 год, гідроакумулятор, холод і труби', sub: 'КМУ № 261, бар’єр 24 год ДСанПіН, Бойль–Маріотт для свердловини, FDA 4/24/48 і точка роси.' },
    ru: { tag: 'Вода · Тепло · Холод', title: 'Вода 24 ч, гидроаккумулятор, холод и трубы', sub: 'КМУ № 261, барьер 24 ч ДСанПиН, Бойль–Мариотт для скважины, FDA 4/24/48 и точка росы.' },
    en: { tag: 'Water · Cold · Pipes', title: '24h Water Barrier, Well Tank, Fridge & Frost', sub: 'CMU No. 261, DSanPiN 24h limit, Boyle–Mariotte well reserve, FDA 4/24/48h & dew point.' },
  },
  tariff: {
    accent: '#a78bfa',
    uk: { tag: 'Тарифи · АКБ · DC', title: 'Тарифи 4.32/2.64, хімія АКБ та 12V DC без втрат', sub: 'Двозонний облік, постанова КМУ № 37, LiFePO4/NMC/AGM у мороз та перевірка кабелю DCV.' },
    ru: { tag: 'Тарифы · АКБ · DC', title: 'Тарифы 4.32/2.64, химия АКБ и 12V DC без потерь', sub: 'Двухзонный учёт, постановление КМУ № 37, LiFePO4/NMC/AGM в мороз и проверка кабеля DCV.' },
    en: { tag: 'Tariffs · Battery · DC', title: 'Tariffs 4.32/2.64, Cold Batteries & 12V DC', sub: 'Two-zone metering, CMU No. 37 heating threshold, LiFePO4 cold limits & DCV cable check.' },
  },
  '60plus': {
    accent: '#4ade80',
    uk: { tag: 'Сім’я 60+ · Зв’язок', title: 'Готовність родини 60+, 112 і безпека без газу', sub: 'Спокійний чеклист, пам’ятка на холодильник, екстрений роумінг та правила ДСНС для пальників.' },
    ru: { tag: 'Семья 60+ · Связь', title: 'Готовность семьи 60+, 112 и памятка без газа', sub: 'Спокойный чеклист, карточка на холодильник, роуминг и правила ГСЧС для горелок.' },
    en: { tag: 'Family 60+ · Comms', title: 'Family 60+ Readiness, 112 & Burner Safety', sub: 'Calm readiness checklist, printable fridge card, emergency roaming & DSNS burner memo.' },
  },
  generator: {
    accent: '#facc15',
    uk: { tag: 'Генератор · Пальне E10', title: 'Генератор за МВС № 67 та консервація E10', sub: 'Безпечна дистанція CO, зберігання спиртового бензину Закон № 4777-IX і весняне ТО.' },
    ru: { tag: 'Генератор · Топливо E10', title: 'Генератор по МВД № 67 и консервация E10', sub: 'Безопасная дистанция CO, хранение спиртового бензина Закон № 4777-IX и весеннее ТО.' },
    en: { tag: 'Generator · E10 Fuel', title: 'Generator Rules (MIA No. 67) & E10 Storage', sub: 'Outdoor CO safety clearances, Law No. 4777-IX E10 fuel rules & spring conservation.' },
  },
  solar: {
    accent: '#34d399',
    uk: { tag: 'Сонце · Активний споживач', title: 'Портативне сонце, ERB і балконний Net Billing', sub: 'Поправка на хмарність, облік самоспоживання та податкові нюанси 18% ПДФО + 5% ВЗ.' },
    ru: { tag: 'Солнце · Активный потребитель', title: 'Портативное солнце, ERB и балконный Net Billing', sub: 'Поправка на облачность, учёт самопотребления и налоговые нюансы 18% НДФЛ + 5% ВС.' },
    en: { tag: 'Solar · Active Consumer', title: 'Portable Solar Recovery & Net Billing Rules', sub: 'Winter cloud-cover realism, self-consumption math & Ukraine Net Billing tax summary.' },
  },
};

function escapeHtml(str) {
  return str
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });

let generated = 0;
for (const [cluster, cfg] of Object.entries(CLUSTERS)) {
  for (const lang of ['uk', 'ru', 'en']) {
    const t = cfg[lang];
    const s = SITE_LABELS[lang];
    const html = `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    width: 1200px;
    height: 630px;
    font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
    background: #0b1120;
    color: #f1f5f9;
    padding: 56px 64px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    border-top: 10px solid ${cfg.accent};
    border-right: 2px solid #1e293b;
    border-bottom: 2px solid #1e293b;
    border-left: 2px solid #1e293b;
  }
  .top {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
  .brand {
    display: flex;
    align-items: center;
    gap: 16px;
    font-size: 26px;
    font-weight: 800;
    letter-spacing: -0.02em;
  }
  .bolt {
    width: 44px;
    height: 44px;
    border-radius: 12px;
    background: ${cfg.accent};
    color: #0b1120;
    display: grid;
    place-items: center;
    font-size: 26px;
    font-weight: 900;
  }
  .tag {
    padding: 10px 20px;
    border-radius: 999px;
    border: 2px solid ${cfg.accent};
    color: ${cfg.accent};
    font-size: 22px;
    font-weight: 700;
    background: rgba(15, 23, 42, 0.75);
  }
  .main {
    display: flex;
    flex-direction: column;
    gap: 24px;
    max-width: 1020px;
  }
  h1 {
    font-size: 54px;
    line-height: 1.14;
    font-weight: 800;
    letter-spacing: -0.02em;
    color: #ffffff;
  }
  .sub {
    font-size: 27px;
    line-height: 1.4;
    color: #cbd5e1;
    font-weight: 500;
  }
  .footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    border-top: 2px solid #263246;
    padding-top: 24px;
    font-size: 22px;
    color: #94a3b8;
    font-weight: 600;
  }
  .url {
    color: ${cfg.accent};
    font-weight: 800;
  }
</style>
</head>
<body>
  <div class="top">
    <div class="brand">
      <div class="bolt">⚡</div>
      <span>${escapeHtml(s.brand)}</span>
    </div>
    <div class="tag">${escapeHtml(t.tag)}</div>
  </div>
  <div class="main">
    <h1>${escapeHtml(t.title)}</h1>
    <p class="sub">${escapeHtml(t.sub)}</p>
  </div>
  <div class="footer">
    <span>${escapeHtml(s.badge)}</span>
    <span class="url">${escapeHtml(s.url)}</span>
  </div>
</body>
</html>`;
    await page.setContent(html, { waitUntil: 'load' });
    const outPath = path.join(OUT_DIR, `${cluster}-${lang}.png`);
    await page.screenshot({ path: outPath, type: 'png' });
    const bytes = fs.statSync(outPath).size;
    if (bytes > 300 * 1024) {
      throw new Error(`${outPath} exceeded 300 KB (${bytes} bytes)`);
    }
    generated++;
  }
}

await browser.close();
console.log(`✓ Generated ${generated} cluster OG PNG(s) in public/og/ (all <= 300 KB).`);
