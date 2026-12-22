#!/usr/bin/env node
/**
 * Postbuild Security, Zero-JS, CSP sha256 Injection & App Shell Gzip Budget Gate.
 * Runs immediately after `astro build`.
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const ROOT = process.cwd();
const DIST = path.join(ROOT, 'dist');
const HARD_PRECACHE_GZIP_LIMIT = 200 * 1024; // 200 KB hard limit
const TARGET_PRECACHE_GZIP = 150 * 1024;     // 150 KB target

const errors = [];

function fail(msg) {
  errors.push(msg);
}

function walkFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkFiles(full));
    else out.push(full);
  }
  return out;
}

function isZeroJsRoute(relPosix) {
  if (relPosix === 'index.html' || relPosix === '404.html') return true;
  if (/^(uk|ru|en)\/(privacy|about|print-pack)\/index\.html$/.test(relPosix)) return true;
  if (/^(uk|ru|en)\/guides\/.+\/index\.html$/.test(relPosix)) return true;
  return false;
}

function isBlogSearchIndex(relPosix) {
  return /^(uk|ru|en)\/guides\/index\.html$/.test(relPosix);
}

if (!fs.existsSync(DIST)) {
  console.error('✗ dist/ directory does not exist. Run `astro build` first.');
  process.exit(1);
}

const allDistFiles = walkFiles(DIST);
const htmlFiles = allDistFiles.filter((f) => f.endsWith('.html'));

// 1. Zero-JS enforcement on static compliance & blog pages + Inline script/style sha256 collection
const inlineScriptHashes = new Set();
const inlineStyleHashes = new Set();
let zeroJsCheckedCount = 0;

const LD_JSON_TYPE_RE = /\btype\s*=\s*["']application\/ld\+json["']/i;

for (const file of htmlFiles) {
  const rel = path.relative(DIST, file).replace(/\\/g, '/');
  const html = fs.readFileSync(file, 'utf8');
  const scriptRegex = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
  const styleRegex = /<style\b[^>]*>([\s\S]*?)<\/style>/gi;

  let styleMatch;
  while ((styleMatch = styleRegex.exec(html)) !== null) {
    const cssBody = styleMatch[1] ?? '';
    if (cssBody.length > 0) {
      const hash = crypto.createHash('sha256').update(cssBody, 'utf8').digest('base64');
      inlineStyleHashes.add(`'sha256-${hash}'`);
    }
  }

  if (isZeroJsRoute(rel)) {
    zeroJsCheckedCount++;
    let match;
    while ((match = scriptRegex.exec(html)) !== null) {
      const attrs = match[1] ?? '';
      const body = match[2] ?? '';
      const isPassiveLdJson = LD_JSON_TYPE_RE.test(attrs) && !/\bsrc\s*=/i.test(attrs);
      if (!isPassiveLdJson) {
        fail(`[ZERO-JS] ${rel} contains an executable <script> tag (must ship strictly 0 KB JS)`);
      } else {
        try {
          JSON.parse(body);
        } catch {
          fail(`[ZERO-JS] ${rel} contains invalid JSON inside application/ld+json`);
        }
      }
    }
    if (/<link[^>]+rel=["']modulepreload["']/i.test(html)) {
      fail(`[ZERO-JS] ${rel} contains a modulepreload JS link`);
    }
  } else if (isBlogSearchIndex(rel)) {
    let match;
    let searchScripts = 0;
    while ((match = scriptRegex.exec(html)) !== null) {
      const attrs = match[1] ?? '';
      const body = match[2] ?? '';
      const isPassiveLdJson = LD_JSON_TYPE_RE.test(attrs) && !/\bsrc\s*=/i.test(attrs);
      if (isPassiveLdJson) {
        try {
          JSON.parse(body);
        } catch {
          fail(`[BLOG-SEARCH-JS] ${rel} contains invalid JSON inside application/ld+json`);
        }
        continue;
      }
      const isAllowedSearchScript = /\bsrc=["']\/guides-search\.js["']/i.test(attrs) && body.trim().length === 0;
      if (!isAllowedSearchScript) {
        fail(`[BLOG-SEARCH-JS] ${rel} contains disallowed script (only <script src="/guides-search.js" defer> allowed)`);
      } else {
        searchScripts++;
      }
    }
    if (searchScripts > 1) {
      fail(`[BLOG-SEARCH-JS] ${rel} includes more than 1 /guides-search.js script tag`);
    }
    if (/<link[^>]+rel=["']modulepreload["']/i.test(html)) {
      fail(`[BLOG-SEARCH-JS] ${rel} contains a modulepreload JS link`);
    }
  } else {
    // Collect sha256 hashes for any executable inline <script> blocks (excluding passive ld+json & external src=)
    let match;
    while ((match = scriptRegex.exec(html)) !== null) {
      const attrs = match[1] ?? '';
      const body = match[2] ?? '';
      if (LD_JSON_TYPE_RE.test(attrs)) continue;
      if (!/\bsrc\s*=/i.test(attrs) && body.length > 0) {
        const hash = crypto.createHash('sha256').update(body, 'utf8').digest('base64');
        inlineScriptHashes.add(`'sha256-${hash}'`);
      }
    }
  }
}

console.log(`✓ Zero-JS verification inspected ${zeroJsCheckedCount} static HTML page(s).`);

// 2. Inject sha256 hashes into dist/_headers and verify security headers
const headersPath = path.join(DIST, '_headers');
if (!fs.existsSync(headersPath)) {
  fail('[HEADERS] dist/_headers is missing');
} else {
  let headersContent = fs.readFileSync(headersPath, 'utf8');
  const scriptHashSegment =
    inlineScriptHashes.size > 0 ? ' ' + [...inlineScriptHashes].sort().join(' ') : '';
  const styleHashSegment =
    inlineStyleHashes.size > 0 ? ' ' + [...inlineStyleHashes].sort().join(' ') : '';
  headersContent = headersContent.replace(/\{\{INLINE_SCRIPT_HASHES\}\}/g, scriptHashSegment);
  headersContent = headersContent.replace(/\{\{INLINE_STYLE_HASHES\}\}/g, styleHashSegment);
  fs.writeFileSync(headersPath, headersContent, 'utf8');

  if (
    headersContent.includes('{{INLINE_SCRIPT_HASHES}}') ||
    headersContent.includes('{{INLINE_STYLE_HASHES}}')
  ) {
    fail('[CSP] Unreplaced inline hash placeholder token in dist/_headers');
  }
  const scriptSrcMatch = headersContent.match(/script-src\s+([^;]+)/i);
  if (!scriptSrcMatch) {
    fail('[CSP] Missing script-src directive in dist/_headers');
  } else {
    const scriptSrcVal = scriptSrcMatch[1];
    if (/'unsafe-inline'|'unsafe-eval'/i.test(scriptSrcVal)) {
      fail(`[CSP] Forbidden unsafe directive in script-src: ${scriptSrcVal}`);
    }
  }
  if (!/Permissions-Policy:.*geolocation=\(\)/i.test(headersContent)) {
    fail('[HEADERS] Missing strict Permissions-Policy');
  }
  if (!/Referrer-Policy:\s*no-referrer/i.test(headersContent)) {
    fail('[HEADERS] Missing Referrer-Policy: no-referrer');
  }
  if (!/X-Content-Type-Options:\s*nosniff/i.test(headersContent)) {
    fail('[HEADERS] Missing X-Content-Type-Options: nosniff');
  }
  if (!/\/sw\.js[\r\n]+\s+Cache-Control:\s*no-cache/i.test(headersContent)) {
    fail('[HEADERS] Missing Cache-Control: no-cache for /sw.js');
  }
  const headerLines = headersContent.split(/\r?\n/);
  let ruleCount = 0;
  for (let i = 0; i < headerLines.length; i++) {
    const line = headerLines[i];
    if (line.length > 2000) {
      fail(`[HEADERS] Line ${i + 1} exceeds Cloudflare 2000-char limit (${line.length} chars)`);
    }
    const trimmed = line.trim();
    if (trimmed && !trimmed.startsWith('#') && !/^\s/.test(line)) {
      ruleCount++;
    }
  }
  if (ruleCount > 100) {
    fail(`[HEADERS] Rule count (${ruleCount}) exceeds Cloudflare 100-rule limit`);
  }
  console.log(
    `✓ CSP injected ${inlineScriptHashes.size} inline script and ${inlineStyleHashes.size} inline style sha256 hash(es) into dist/_headers (${ruleCount} rules, max line <= 2000 chars).`,
  );
}

// 2b. Verify public/guides-search.js byte cap (<= 4 KB) if built
const searchJsDist = path.join(DIST, 'guides-search.js');
if (fs.existsSync(searchJsDist)) {
  const searchJsSize = fs.statSync(searchJsDist).size;
  if (searchJsSize > 4 * 1024) {
    fail(`[BLOG-SEARCH-JS] dist/guides-search.js exceeds 4 KB hard limit (${searchJsSize} B)`);
  }
}

// 3. Workbox Precache Audit (no /guides/* leaked + <= 200 KB gzip App Shell budget)
const swPath = path.join(DIST, 'sw.js');
if (!fs.existsSync(swPath)) {
  fail('[PWA] dist/sw.js was not generated by workbox-build');
} else {
  const swText = fs.readFileSync(swPath, 'utf8');
  // Match precache manifest entries: {url:"...",revision:...} or {"url":"..."}
  const urlRegex = /["']?url["']?\s*:\s*["']([^"']+)["']/g;
  const precacheUrls = new Set();
  let m;
  while ((m = urlRegex.exec(swText)) !== null) {
    precacheUrls.add(m[1]);
  }

  if (precacheUrls.size === 0) {
    fail('[PWA] No precached assets detected in dist/sw.js');
  }

  const categories = { html: 0, js: 0, css: 0, iconsAndManifest: 0, other: 0 };
  let totalGzipBytes = 0;

  for (const entryUrl of precacheUrls) {
    if (/(^|\/)guides(\/|$)|guides-svg/i.test(entryUrl)) {
      fail(`[PWA-PRECACHE] Blog guide asset leaked into initial precache: ${entryUrl}`);
      continue;
    }
    const cleanRel = entryUrl.replace(/^\/+/, '');
    const candidates = [
      path.join(DIST, cleanRel),
      path.join(DIST, cleanRel, 'index.html'),
      path.join(DIST, `${cleanRel}.html`),
    ];
    let diskPath = null;
    for (const cand of candidates) {
      if (fs.existsSync(cand) && fs.statSync(cand).isFile()) {
        diskPath = cand;
        break;
      }
    }
    if (!diskPath) {
      fail(`[PWA-PRECACHE] Precached entry not found on disk: ${entryUrl}`);
      continue;
    }
    const buf = fs.readFileSync(diskPath);
    const gz = zlib.gzipSync(buf, { level: 9 }).length;
    totalGzipBytes += gz;

    if (diskPath.endsWith('.html')) categories.html += gz;
    else if (diskPath.endsWith('.js')) categories.js += gz;
    else if (diskPath.endsWith('.css')) categories.css += gz;
    else if (/\.(svg|png|webmanifest)$/.test(diskPath)) categories.iconsAndManifest += gz;
    else categories.other += gz;
  }

  const kb = (b) => `${(b / 1024).toFixed(2)} KB`;
  console.log('\nApp Shell Workbox Precache Gzip Budget Breakdown:');
  console.log(`  HTML:            ${kb(categories.html)}`);
  console.log(`  JS (_astro):     ${kb(categories.js)}`);
  console.log(`  CSS (_astro):    ${kb(categories.css)}`);
  console.log(`  Icons/Manifest:  ${kb(categories.iconsAndManifest)}`);
  if (categories.other > 0) console.log(`  Other:           ${kb(categories.other)}`);
  console.log(`  ------------------------------------`);
  console.log(`  TOTAL PRECACHE:  ${kb(totalGzipBytes)} gzip (hard cap: 200.00 KB, target: <= 150.00 KB)`);

  if (totalGzipBytes > HARD_PRECACHE_GZIP_LIMIT) {
    fail(`[BUDGET] App Shell precache ${kb(totalGzipBytes)} exceeds hard 200 KB gzip limit!`);
  } else if (totalGzipBytes > TARGET_PRECACHE_GZIP) {
    console.warn(`⚠ App Shell precache ${kb(totalGzipBytes)} exceeds 150 KB soft target (still under 200 KB hard limit).`);
  }
}

// 4. Zero-Egress Static Build Audit across dist/
const egressPatterns = [
  /fonts\.googleapis\.com/i,
  /fonts\.gstatic\.com/i,
  /cdn\.jsdelivr\.net/i,
  /unpkg\.com/i,
  /cdnjs\.cloudflare\.com/i,
  /\/cdn-cgi\/rum/i,
  /cloudflareinsights\.com/i,
  /\?preset=/i,
];

for (const file of allDistFiles) {
  if (!/\.(html|js|css)$/.test(file)) continue;
  const rel = path.relative(DIST, file).replace(/\\/g, '/');
  if (rel.startsWith('workbox-')) continue; // Workbox runtime library comments/strings
  const content = fs.readFileSync(file, 'utf8');
  for (const re of egressPatterns) {
    if (re.test(content)) {
      fail(`[ZERO-EGRESS] Forbidden external/query pattern ${re} found in dist/${rel}`);
    }
  }
}

// 5. Offline Internal Link & Asset Integrity Check across dist/*.html
const internalRefRe = /\b(?:href|src)=["'](\/[^"']*)["']/g;
for (const htmlFile of htmlFiles) {
  const rel = path.relative(DIST, htmlFile).replace(/\\/g, '/');
  const html = fs.readFileSync(htmlFile, 'utf8');
  let m;
  while ((m = internalRefRe.exec(html)) !== null) {
    const rawTarget = m[1];
    if (rawTarget.startsWith('//')) {
      fail(`[LINK-CHECK] Protocol-relative external ref "${rawTarget}" in dist/${rel}`);
      continue;
    }
    const cleanPath = rawTarget.split('#')[0].split('?')[0];
    if (!cleanPath || cleanPath === '/') continue;
    const withoutSlash = cleanPath.replace(/^\/+/, '');
    const directDisk = path.join(DIST, withoutSlash);
    const indexDisk = path.join(DIST, withoutSlash, 'index.html');
    if (!fs.existsSync(directDisk) && !fs.existsSync(indexDisk)) {
      fail(`[LINK-CHECK] Broken internal link/asset "${rawTarget}" in dist/${rel}`);
    }
  }

  // Enforce rel="noopener noreferrer nofollow" on every external HTTPS <a> anchor
  const extAnchorRe = /<a\b[^>]*\bhref=["']https?:\/\/[^"']+["'][^>]*>/gi;
  let extM;
  while ((extM = extAnchorRe.exec(html)) !== null) {
    const tag = extM[0];
    const relMatch = /\brel=["']([^"']*)["']/i.exec(tag);
    const relTokens = new Set((relMatch?.[1] ?? '').toLowerCase().split(/\s+/).filter(Boolean));
    if (!relTokens.has('nofollow') || !relTokens.has('noopener') || !relTokens.has('noreferrer')) {
      fail(`[EXT-LINK-NOFOLLOW] External anchor in dist/${rel} missing rel="noopener noreferrer nofollow": ${tag.slice(0, 120)}`);
    }
  }
}

// 6. SEO <head>, OG Image Size (<= 300 KB) & RFC 9116 security.txt Verification
for (const loc of ['uk', 'ru', 'en']) {
  const indexFile = path.join(DIST, loc, 'index.html');
  if (!fs.existsSync(indexFile)) {
    fail(`[SEO-HEAD] Missing dist/${loc}/index.html`);
    continue;
  }
  const indexHtml = fs.readFileSync(indexFile, 'utf8');
  if (!/<link[^>]+rel=["']canonical["']/i.test(indexHtml)) {
    fail(`[SEO-HEAD] Missing canonical link in dist/${loc}/index.html`);
  }
  if (!/<link[^>]+hreflang=["']uk["']/i.test(indexHtml) || !/<link[^>]+hreflang=["']x-default["']/i.test(indexHtml)) {
    fail(`[SEO-HEAD] Missing hreflang/x-default links in dist/${loc}/index.html`);
  }
  if (!/<meta[^>]+property=["']og:image["']/i.test(indexHtml)) {
    fail(`[SEO-HEAD] Missing og:image meta tag in dist/${loc}/index.html`);
  }
}

const ogDir = path.join(DIST, 'og');
if (!fs.existsSync(ogDir)) {
  fail('[OG] Missing dist/og directory');
} else {
  const ogPngs = fs.readdirSync(ogDir).filter((f) => f.endsWith('.png'));
  if (ogPngs.length < 24) {
    fail(`[OG] Expected >= 24 OG PNG cards in dist/og, found ${ogPngs.length}`);
  }
  for (const png of ogPngs) {
    const size = fs.statSync(path.join(ogDir, png)).size;
    if (size > 300 * 1024) {
      fail(`[OG] dist/og/${png} exceeds 300 KB limit (${(size / 1024).toFixed(1)} KB)`);
    }
  }
  for (const htmlFile of htmlFiles) {
    const rel = path.relative(DIST, htmlFile).replace(/\\/g, '/');
    const html = fs.readFileSync(htmlFile, 'utf8');
    const ogMatches = html.matchAll(/property=["']og:image["'][^>]+content=["']https:\/\/[^/]+(\/og\/[^"']+)["']/gi);
    for (const m of ogMatches) {
      const ogDisk = path.join(DIST, m[1].replace(/^\/+/, ''));
      if (!fs.existsSync(ogDisk)) {
        fail(`[OG-REF] Missing og:image asset "${m[1]}" referenced in dist/${rel}`);
      }
    }
  }
}

const secTxtPath = path.join(DIST, '.well-known', 'security.txt');
if (!fs.existsSync(secTxtPath)) {
  fail('[SECURITY-TXT] Missing dist/.well-known/security.txt');
} else {
  const secTxt = fs.readFileSync(secTxtPath, 'utf8');
  const expMatch = /^Expires:\s*(\S+)/m.exec(secTxt);
  if (!expMatch) {
    fail('[SECURITY-TXT] Missing Expires field in security.txt');
  } else {
    const expMs = Date.parse(expMatch[1]);
    if (!Number.isFinite(expMs)) {
      fail(`[SECURITY-TXT] Invalid Expires date: ${expMatch[1]}`);
    } else {
      const daysLeft = Math.floor((expMs - Date.now()) / 86_400_000);
      if (daysLeft <= 0) {
        fail(`[SECURITY-TXT] security.txt Expires (${expMatch[1]}) has expired!`);
      } else if (daysLeft < 30) {
        console.warn(`⚠ [SECURITY-TXT] security.txt expires in ${daysLeft} day(s) — renew soon.`);
      }
    }
  }
}

if (errors.length > 0) {
  console.error('\nPOSTBUILD QUALITY GATE FAILED:');
  for (const e of errors) console.error('  ✗', e);
  process.exit(1);
}

console.log('\n✓ All Postbuild CSP, Zero-JS, Precache Budget, Zero-Egress, and Offline Link gates PASSED.');
