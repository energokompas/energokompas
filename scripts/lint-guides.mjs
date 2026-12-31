#!/usr/bin/env node
/**
 * Compliance, Security & OPSEC Linter (Red Zone Gate)
 * Blocks CI/build if any Red Zone pattern, OPSEC violation, external egress,
 * affiliate/brand bias, or pure-core violation is detected.
 */

import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const errors = [];

function addError(file, rule, detail) {
  const rel = path.relative(ROOT, file).replace(/\\/g, '/');
  errors.push(`[${rule}] ${rel}: ${detail}`);
}

function walkFiles(dir, exts) {
  if (!fs.existsSync(dir)) return [];
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(full, exts));
    } else if (exts.some((ext) => entry.name.endsWith(ext))) {
      results.push(full);
    }
  }
  return results;
}

// 1. Audit wrangler.jsonc (Zero Worker code, Zero Observability)
function checkWrangler() {
  const wranglerPath = path.join(ROOT, 'wrangler.jsonc');
  if (!fs.existsSync(wranglerPath)) {
    addError(wranglerPath, 'R2-WRANGLER', 'Missing wrangler.jsonc');
    return;
  }
  const raw = fs.readFileSync(wranglerPath, 'utf8');
  const stripped = raw
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '');
  let parsed;
  try {
    parsed = JSON.parse(stripped);
  } catch (err) {
    addError(wranglerPath, 'R2-WRANGLER', `Invalid JSONC: ${err.message}`);
    return;
  }
  const forbiddenKeys = [
    'main',
    'observability',
    'kv_namespaces',
    'd1_databases',
    'r2_buckets',
    'durable_objects',
    'analytics_engine_datasets',
    'logpush',
  ];
  for (const key of forbiddenKeys) {
    if (key in parsed) {
      addError(wranglerPath, 'R2-WRANGLER', `Forbidden key "${key}" detected in wrangler.jsonc`);
    }
  }
  if (!parsed.assets || parsed.assets.directory !== './dist') {
    addError(wranglerPath, 'R2-WRANGLER', 'assets.directory must be strictly "./dist"');
  }
}

// 2. Audit src/ for Zero Egress, Zero Query Presets, Single Config Source & Pure Core
function checkSourceTree() {
  const srcDir = path.join(ROOT, 'src');
  const files = walkFiles(srcDir, ['.ts', '.tsx', '.astro', '.css', '.md', '.mdx']);

  const bannedGlobalPatterns = [
    { rule: 'R2-QUERY-PRESET', re: /\?preset=/i, msg: 'Forbidden ?preset= query parameter (must use #preset=)' },
    { rule: 'R2-EGRESS-FONTS', re: /fonts\.googleapis\.com|fonts\.gstatic\.com/i, msg: 'Forbidden external Google Fonts URL' },
    { rule: 'R2-EGRESS-CDN', re: /cdn\.jsdelivr\.net|unpkg\.com|cdnjs\.cloudflare\.com/i, msg: 'Forbidden external CDN URL' },
    { rule: 'R2-EGRESS-RUM', re: /\/cdn-cgi\/rum|cloudflareinsights\.com|googletagmanager|google-analytics/i, msg: 'Forbidden analytics/RUM script' },
    { rule: 'R2-EMBED', re: /<iframe\b|youtube\.com\/embed|t\.me\//i, msg: 'Forbidden iframe or YouTube/Telegram embed' },
    { rule: 'R1-MONETIZATION', re: /patreon\.com|buymeacoffee\.com|ko-fi\.com|github\.com\/sponsors|send\.monobank\.ua/i, msg: 'Forbidden personal developer donation link' },
    { rule: 'R1-AFFILIATE', re: /[?&](utm_|ref=|aff=)/i, msg: 'Forbidden tracking or affiliate URL parameter' },
    { rule: 'R4-OPSEC-GEO', re: /navigator\.geolocation/i, msg: 'Forbidden Geolocation API (OPSEC Art. 114-2)' },
    { rule: 'NO-LONG-DASH', re: /[\u2014\u2013]/, msg: 'Forbidden em-dash (U+2014) or en-dash (U+2013) in copy/code/guides' },
    { rule: 'NO-EMOJI', re: /[\u{1F300}-\u{1FAFF}\u2600-\u27BF\u2713\u2714\u2717\u2718]/u, msg: 'Forbidden emoji or decorative check/cross glyph' },
  ];

  const pureCoreForbidden = [
    { rule: 'PURE-CORE-REACT', re: /from\s+['"]react['"]|from\s+['"]astro:/i, msg: 'React/Astro import forbidden inside src/core/' },
    { rule: 'PURE-CORE-DOM', re: /\b(window|document|localStorage|sessionStorage)\s*[.\[(]|typeof\s+(window|document|localStorage)\b/, msg: 'DOM/Web Storage access forbidden inside src/core/' },
    { rule: 'PURE-CORE-CLOCK', re: /\bDate\.now\s*\(|\bnew\s+Date\s*\(\s*\)/, msg: 'Non-deterministic system clock forbidden inside src/core/' },
  ];

  const siteConfigPath = path.normalize(path.join(ROOT, 'src/core/config/site.ts'));
  const contentConfigPath = path.normalize(path.join(ROOT, 'src/content.config.ts'));
  const coreDir = path.normalize(path.join(ROOT, 'src/core'));

  for (const file of files) {
    const content = fs.readFileSync(file, 'utf8');
    const norm = path.normalize(file);

    for (const { rule, re, msg } of bannedGlobalPatterns) {
      // src/content/config.ts defines the Zod blocklist token literals (no actual http/https URLs)
      if (
        norm === contentConfigPath &&
        (rule === 'R1-MONETIZATION' || rule === 'R1-AFFILIATE') &&
        !/https?:\/\/[^\s'"]*(patreon|buymeacoffee|ko-fi|monobank|utm_|ref=|aff=)/i.test(content)
      ) {
        continue;
      }
      if (re.test(content)) {
        addError(file, rule, msg);
      }
    }

    // External anchors in .astro/.tsx must include rel="...nofollow..."
    if ((file.endsWith('.astro') || file.endsWith('.tsx')) && content.includes('target="_blank"')) {
      const bareRelRe = /rel=["']noopener noreferrer["']/g;
      if (bareRelRe.test(content)) {
        addError(file, 'EXT-LINK-NOFOLLOW', 'External anchor uses rel="noopener noreferrer" without nofollow');
      }
    }

    // Single source of truth for maintainer/email/domain
    if (norm !== siteConfigPath) {
      if (/privacy@example\.invalid|Artur Yusupov|energokompas\.workers\.dev/i.test(content)) {
        addError(file, 'SINGLE-CONFIG', 'Hardcoded maintainer/email/domain outside src/core/config/site.ts');
      }
    }

    // Pure core invariant
    if (norm.startsWith(coreDir + path.sep)) {
      for (const { rule, re, msg } of pureCoreForbidden) {
        if (re.test(content)) {
          addError(file, rule, msg);
        }
      }
    }

    // Human copy hygiene inside src/core/i18n/ (no raw ASCII operators or developer hash/JS jargon)
    if (norm.includes(`${path.sep}core${path.sep}i18n${path.sep}`) && file.endsWith('.ts')) {
      if (/->|<=|>=|#s=|#preset|0 KB JS/.test(content)) {
        addError(file, 'I18N-HYGIENE', 'Raw ASCII operator (->, <=, >=) or dev jargon (#s=, #preset, 0 KB JS) forbidden in src/core/i18n/');
      }
    }

    // Zero free-text inputs & zero payment entities in OSBB module (GDPR / NKU 133.4 / PSD2 guardrails)
    if (norm.includes(`${path.sep}osbb${path.sep}`)) {
      if (/<textarea\b|type=["']text["']/i.test(content)) {
        addError(file, 'OSBB-NO-FREE-TEXT', 'Free-text inputs (<input type="text"> / <textarea>) forbidden in OSBB components');
      }
      if (/\b(IBAN|ЄДРПОУ|ЕГРПОУ|EDRPOU|UA\d{10,}|privat24|monobank|bank:\/\/)\b/i.test(content)) {
        addError(file, 'OSBB-NO-PAYMENT', 'Payment/IBAN/EDRPOU/bank entities forbidden in OSBB components');
      }
    }
  }
}

// 3. Audit Evergreen Blog Guides (Red Zone Copy, Brands, Medical, OPSEC, Frontmatter)
function checkGuides() {
  const guidesDir = path.join(ROOT, 'src/content/guides');
  const files = walkFiles(guidesDir, ['.md', '.mdx']);

  const forbiddenGuidePatterns = [
    {
      rule: 'R3-PRESCRIPTIVE',
      re: /(підключіть так|подключите так|сміливо переходьте|смело переходите|обов'язково підключіть|обязательно подключите)/i,
      msg: 'Prescriptive/imperative advice violates neutral educational framing (Código Civil Art. 1902)',
    },
    {
      rule: 'R3-MEDICAL',
      re: /\b(cpap|bipap|сіпап|сипап|швл|ивл|ventilator)\b|киснев\w+\s+концентратор|кислородн\w+\s+концентратор/i,
      msg: 'Life-support medical device mention forbidden in guides (EU MDR / MDCG 2019-11)',
    },
    {
      rule: 'R1-BRAND-NEUTRAL',
      re: /\b(ecoflow|bluetti|jackery|anker|zendure|fossibot|allpowers|tp-link|mikrotik|keenetic|asus|xiaomi)\b/i,
      msg: 'Commercial brand mention violates brandNeutral compliance policy',
    },
    {
      rule: 'R4-OPSEC',
      re: /(карт\w*\s+відключен\w*|карт\w*\s+отключен\w*|пункт\w*\s+незламност\w*|графік\w*\s+черг\w*|график\w*\s+очеред\w*|підстанці\w*|подстанци\w*|обстріл\w*|обстрел\w*|прильот\w*|прилёт\w*|координат\w*\s+(укрит\w*|сховищ\w*|убежищ\w*))/i,
      msg: 'OPSEC/geo/outage/news term forbidden in evergreen guides (Art. 114-2)',
    },
    {
      rule: 'R2-EXT-IMG',
      re: /!\[[^\]]*\]\(https?:\/\/|<img[^>]+src=["']https?:\/\//i,
      msg: 'External image URL forbidden (must use local /guides-svg/*.svg)',
    },
    {
      rule: 'R2-RAW-HTML',
      re: /<\s*(script|iframe|object|embed)\b|\bon[a-z]+\s*=|javascript\s*:/i,
      msg: 'Raw active HTML, inline event handlers, or javascript: URLs forbidden in guides',
    },
  ];

  const localeSlugs = { uk: new Set(), ru: new Set(), en: new Set() };
  const slugBodies = new Map();
  const presetsSource = fs.readFileSync(path.join(ROOT, 'src/core/state/presets.ts'), 'utf8');
  const allowedPresetIds = new Set(
    [...presetsSource.matchAll(/'([a-z0-9-]+)'/g)].map((m) => m[1]),
  );
  const glossaryPath = path.join(ROOT, 'src/core/i18n/glossary.json');
  const canonicalNumbers = fs.existsSync(glossaryPath)
    ? JSON.parse(fs.readFileSync(glossaryPath, 'utf8')).canonicalNumbers ?? []
    : [];

  for (const file of files) {
    const raw = fs.readFileSync(file, 'utf8');
    const fmMatch = raw.match(/^---\r?\n([\s\S]*?)\r?\n---/);
    if (!fmMatch) {
      addError(file, 'GUIDE-SCHEMA', 'Missing YAML frontmatter');
      continue;
    }
    const fm = fmMatch[1];
    const body = raw.slice(fmMatch[0].length);

    if (!/^evergreenOnly:\s*true\s*$/m.test(fm)) {
      addError(file, 'GUIDE-SCHEMA', 'Frontmatter must declare evergreenOnly: true');
    }
    if (!/^brandNeutral:\s*true\s*$/m.test(fm)) {
      addError(file, 'GUIDE-SCHEMA', 'Frontmatter must declare brandNeutral: true');
    }
    if (!/^safetyNotice:\s*.{20,}/m.test(fm)) {
      addError(file, 'GUIDE-SCHEMA', 'Frontmatter must include non-empty safetyNotice (>= 20 chars)');
    }
    const presetMatch = fm.match(/^calculatorHashPreset:\s*["']?#preset=([a-z0-9-]+)["']?\s*$/m);
    if (!presetMatch) {
      addError(file, 'GUIDE-SCHEMA', 'calculatorHashPreset must strictly match #preset=<slug>');
    } else if (!allowedPresetIds.has(presetMatch[1])) {
      addError(file, 'GUIDE-PRESET', `Unknown #preset=${presetMatch[1]} not in src/core/state/presets.ts`);
    }

    const localeMatch = fm.match(/^locale:\s*["']?(uk|ru|en)["']?\s*$/m);
    const slugMatch = fm.match(/^slugKey:\s*["']?([a-z0-9-]+)["']?\s*$/m);
    if (localeMatch && slugMatch) {
      localeSlugs[localeMatch[1]].add(slugMatch[1]);
      if (!slugBodies.has(slugMatch[1])) slugBodies.set(slugMatch[1], {});
      slugBodies.get(slugMatch[1])[localeMatch[1]] = `${fm}\n${body}`;
    }

    const svgMatch = fm.match(/^diagramSvg:\s*["']?(\/guides-svg\/[a-z0-9-]+\.svg)["']?\s*$/m);
    if (svgMatch) {
      const svgRel = svgMatch[1];
      const svgDiskPath = path.join(ROOT, 'public', svgRel.replace(/^\//, ''));
      if (!fs.existsSync(svgDiskPath)) {
        addError(file, 'GUIDE-ASSET', `Referenced diagramSvg not found in public/: ${svgRel}`);
      } else if (localeMatch) {
        const loc = localeMatch[1];
        const svgRaw = fs.readFileSync(svgDiskPath, 'utf8');
        if (loc === 'uk' && (!svgRel.startsWith('/guides-svg/uk-') || !/[А-Яа-яІіЇїЄєҐґ]/.test(svgRaw))) {
          addError(file, 'GUIDE-SVG-LOCALE', `Ukrainian guide must reference localized /guides-svg/uk-*.svg with Cyrillic labels (got ${svgRel})`);
        } else if (loc === 'ru' && (!svgRel.startsWith('/guides-svg/ru-') || !/[А-Яа-яЁё]/.test(svgRaw))) {
          addError(file, 'GUIDE-SVG-LOCALE', `Russian guide must reference localized /guides-svg/ru-*.svg with Cyrillic labels (got ${svgRel})`);
        } else if (loc === 'en' && /^\/guides-svg\/(uk|ru)-/.test(svgRel)) {
          addError(file, 'GUIDE-SVG-LOCALE', `English guide must not reference uk-/ru- diagramSvg (got ${svgRel})`);
        }
      }
    }

    for (const { rule, re, msg } of forbiddenGuidePatterns) {
      if (re.test(body) || re.test(fm)) {
        addError(file, rule, msg);
      }
    }
  }

  // Cross-Locale Parity & Statutory Numeric Parity Check
  const allSlugs = new Set([...localeSlugs.uk, ...localeSlugs.ru, ...localeSlugs.en]);
  for (const slug of allSlugs) {
    for (const loc of ['uk', 'ru', 'en']) {
      if (!localeSlugs[loc].has(slug)) {
        addError(
          path.join(guidesDir, loc),
          'CROSS-LOCALE-PARITY',
          `Missing guide "${slug}" in locale "${loc}" (all 3 locales must stay in parity)`,
        );
      }
    }
    const perLoc = slugBodies.get(slug) ?? {};
    for (const numToken of canonicalNumbers) {
      const locsWithToken = ['uk', 'ru', 'en'].filter(
        (loc) => perLoc[loc] && perLoc[loc].includes(numToken),
      );
      if (locsWithToken.length > 0 && locsWithToken.length < 3) {
        addError(
          path.join(guidesDir, 'uk'),
          'NUMERIC-PARITY',
          `Guide "${slug}" mentions "${numToken}" in [${locsWithToken.join(', ')}] but not all 3 locales`,
        );
      }
    }
    if (slug === 'water-reserve-kmu-261-and-24h-barrier') {
      for (const loc of ['uk', 'ru', 'en']) {
        const bodyLoc = perLoc[loc] ?? '';
        for (const reqNorm of ['2.5', '5.0', '7.5', '21.0']) {
          if (!bodyLoc.includes(reqNorm)) {
            addError(
              path.join(guidesDir, loc, `${slug}.md`),
              'KMU-261-NORMS',
              `Water reserve guide must reflect official KMU No. 261 norm ${reqNorm} L/day`,
            );
          }
        }
      }
    }
  }

  console.log(`lint:guides checked ${files.length} guide file(s), cross-locale parity (${allSlugs.size} slugs), wrangler.jsonc, and src/ compliance rules.`);

  const searchJsPath = path.join(ROOT, 'public/guides-search.js');
  if (fs.existsSync(searchJsPath)) {
    const searchRaw = fs.readFileSync(searchJsPath, 'utf8');
    if (/innerHTML|outerHTML|insertAdjacentHTML|\?q=|\?preset=|https?:\/\//i.test(searchRaw)) {
      addError(searchJsPath, 'BLOG-SEARCH-HYGIENE', 'guides-search.js must not use innerHTML, URL queries (?q=/?preset=), or external URLs');
    }
  }

  // Enforce NO-LONG-DASH and NO-EMOJI across all text assets in public/
  const publicDir = path.join(ROOT, 'public');
  if (fs.existsSync(publicDir)) {
    const publicFiles = walkFiles(publicDir, ['.js', '.svg', '.json', '.webmanifest', '.txt']);
    for (const pFile of publicFiles) {
      const raw = fs.readFileSync(pFile, 'utf8');
      if (/[\u2014\u2013]/.test(raw)) {
        addError(pFile, 'NO-LONG-DASH', 'Forbidden em-dash (U+2014) or en-dash (U+2013) in public/ asset');
      }
      if (/[\u{1F300}-\u{1FAFF}\u2600-\u27BF\u2713\u2714\u2717\u2718]/u.test(raw)) {
        addError(pFile, 'NO-EMOJI', 'Forbidden emoji or decorative check/cross glyph in public/ asset');
      }
    }
  }

  // Forbid generic AI template H2 headings inside guides
  for (const file of files) {
    const raw = fs.readFileSync(file, 'utf8');
    if (/^##\s*(Швидка відповідь|Коротка відповідь|Быстрый ответ|Краткий ответ|Quick Answer)\b/im.test(raw)) {
      addError(file, 'NO-AI-HEADINGS', 'Generic template heading ("Quick Answer" / "Коротка відповідь" / "Краткий ответ") forbidden; use a topic-specific H2');
    }
  }
}

checkWrangler();
checkSourceTree();
checkGuides();

// 4. Audit src/core/config/programs.ts validUntilIso dates & UI auto-archival wiring
function checkTimedPrograms() {
  const progPath = path.join(ROOT, 'src/core/config/programs.ts');
  if (!fs.existsSync(progPath)) {
    addError(progPath, 'PROGRAMS-MISSING', 'Missing src/core/config/programs.ts');
    return;
  }
  const raw = fs.readFileSync(progPath, 'utf8');
  if (!raw.includes('export function getProgramExpiryStatus')) {
    addError(progPath, 'PROGRAMS-API', 'programs.ts must export getProgramExpiryStatus for automatic UI archival');
  }
  const dates = [...raw.matchAll(/validUntilIso:\s*['"](\d{4}-\d{2}-\d{2})['"]/g)].map((m) => m[1]);
  if (dates.length < 3) {
    addError(progPath, 'PROGRAMS-DATES', 'Expected >= 3 validUntilIso entries in TIMED_PROGRAMS');
  }
  const todayIso = new Date().toISOString().slice(0, 10);
  for (const iso of dates) {
    const daysLeft = Math.floor((Date.parse(`${iso}T00:00:00Z`) - Date.parse(`${todayIso}T00:00:00Z`)) / 86_400_000);
    if (daysLeft < 0) {
      console.warn(`  ⚠ [PROGRAMS-EXPIRED] validUntilIso ${iso} is past (${daysLeft}d) — UI auto-archives via getProgramExpiryStatus; review official renewal.`);
    } else if (daysLeft <= 21) {
      console.warn(`  ⚠ [PROGRAMS-SOON] validUntilIso ${iso} expires in ${daysLeft} day(s) — UI displays expiring_soon notice.`);
    }
  }
}
checkTimedPrograms();

if (errors.length > 0) {
  console.error('\nCOMPLIANCE LINT FAILED:');
  for (const e of errors) console.error('  ✗', e);
  process.exit(1);
}

console.log('✓ Compliance & OPSEC lint passed with 0 errors.');
