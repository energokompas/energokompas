# Record of Processing Activities (RoPA) — Art. 30 GDPR / RGPD & LOPDGDD

**Document Type:** Internal Voluntary Record of Processing Activities (Art. 30(1) Regulation (EU) 2016/679 & Spain Ley Orgánica 3/2018 — LOPDGDD)  
**Project:** «Домашній енергокомпас» (Home Energy Compass) — Non-Commercial FOSS (`Apache-2.0`, `AS IS`)  
**Last Reviewed:** `2026-12-17` (`v3.1.1`)

---

## 1. Controller Identification
- **Controller:** Individual open-source maintainer (`MAINTAINER_NAME` in `src/core/config/site.ts`), resident in Spain (European Union).
- **Privacy Contact:** `privacy@energokompas.org` (`PRIVACY_EMAIL` in `src/core/config/site.ts`, forwarded via Cloudflare Email Routing to maintainer mailbox).
- **Supervisory Authority:** Agencia Española de Protección de Datos (**AEPD**, `https://www.aepd.es`).
- **Nature of Activity:** Strictly non-commercial educational open-source software (zero revenue, ads, subscriptions, affiliate links, or donations).

---

## 2. Summary of Processing Activities

| # | Processing Activity | Legal Basis (GDPR) | Categories of Data Subjects | Categories of Personal Data | Recipients / Processor | International Transfers | Retention Period |
|---|---|---|---|---|---|---|---|
| **1** | **Static Web Asset Delivery & Edge DDoS / Bot Protection** | **Art. 6(1)(f)** — Legitimate interest in secure, resilient delivery of static web pages and defense against network abuse (*Breyer*, CJEU C-582/14). | Website / PWA visitors. | Transient network metadata processed at Cloudflare edge: IP address, TLS handshake metadata, HTTP request headers, and strictly technical Cloudflare security cookies (`__cf_bm`, `cf_clearance`) when challenged. | **Cloudflare, Inc.** (Processor under Cloudflare Customer DPA v6.4, automatically incorporated into Self-Serve / Free terms; Cloudflare Workers Static Assets with `observability` disabled and zero custom Worker code). | Covered by **EU–US Data Privacy Framework (DPF)** certification and **EU Standard Contractual Clauses (SCCs)** under Cloudflare Customer DPA. | Edge security logs retained strictly per Cloudflare's standard short-term network security policy; **0 days** retained by the Controller (Controller has no server, database, or raw IP log storage). |
| **2** | **Voluntary Direct Email Inquiries (GDPR Rights / Bug Reports)** | **Art. 6(1)(c)** (handling GDPR Art. 15–22 requests) & **Art. 6(1)(f)** (answering user inquiries). | Individuals who voluntarily send an email to `PRIVACY_EMAIL`. | Sender email address, timestamp, and message content voluntarily written by the sender. | Email service provider of `PRIVACY_EMAIL` (no third-party CRM, ticketing SaaS, or marketing list). | Per email provider's GDPR DPA / adequacy mechanism. | Deleted within **`<= 30` calendar days** after resolving the inquiry, unless statutory retention is required to document a GDPR rights request. |

---

## 3. Out-of-Scope Client-Only Technical Storage (Zero Controller Access)
- **`localStorage` (`energokompas:state:v1`) & Workbox `Cache Storage`:** Stored exclusively on the user's own device (exempt from consent under **Art. 22.2 Spain LSSI-CE** as strictly necessary technical storage requested by the user to operate the offline calculator). Never transmitted over the network (`connect-src 'self'`, zero backend).
- **Stateless `#s=v1/...` & `#preset=...` URL Fragments:** Strictly numeric/enum hash fragments (`#...`) that are never sent in HTTP requests to servers (RFC 3986 §3.5) and are immediately cleared via `history.replaceState`.

---

## 4. Technical & Organizational Security Measures (Art. 32 GDPR)
1. **Zero-Backend / Data Minimization by Design (Art. 25 GDPR):** No database, user accounts, analytics, tracking pixels, Web Fonts, CDNs, or free-text PII forms (`OSBB-NO-FREE-TEXT`, `OSBB-NO-PAYMENT`).
2. **Hardened Delivery Headers (`dist/_headers`):** Strict `sha256` `Content-Security-Policy` (`default-src 'none'`, zero `'unsafe-inline'`), `Referrer-Policy: no-referrer`, `Permissions-Policy: geolocation=(), camera=(), microphone=(), payment=(), usb=(), display-capture=(), serial=(), hid=(), bluetooth=()`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `COOP/CORP: same-origin`, TLS (`https://`).
3. **Cloudflare Edge Hygiene (Verified on `energokompas.org`):** Rocket Loader, Email Address Obfuscation, Replace insecure JavaScript libraries, Cloudflare RUM (`/cdn-cgi/rum`), Speed Brain, Bot Fight Mode, Bot Preference Sync, and Share site and page insights all disabled.
