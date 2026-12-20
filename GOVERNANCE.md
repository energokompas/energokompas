# Governance & Non-Commercial FOSS Status

**«Домашній енергокомпас» (Home Energy Compass)** is a strictly non-commercial, zero-monetization Free and Open Source Software (FOSS) project distributed under the **Apache License, Version 2.0 (`AS IS`)** — see [LICENSE](./LICENSE).

## Maintainership Model
- **Maintainer:** Individual contributor operating non-commercially from Spain (EU).
- **Commercial Activity:** **None.** The project does not sell products or services, does not display advertising, does not use affiliate/referral links, does not accept personal developer donations (Patreon, Ko-fi, BuyMeACoffee, GitHub Sponsors, Monobank jars, crypto), and does not offer paid SLAs, enterprise support, or commercial warranties.
- **Regulatory Alignment:**
  - **EU Product Liability Directive (EU) 2024/2853 (Art. 2(2) / Recital 14):** Open-source software developed and supplied outside the course of a commercial activity (without payment or collection of personal data beyond strict security/compatibility) falls outside the scope of strict commercial product liability (transposition deadline `09.12.2026`; pending national transposition in Spain as of `14.12.2026`, where TRLGDCU Arts. 128–149 continue to apply).
  - **EU Cyber Resilience Act (EU) 2024/2847 (Art. 2(1), Art. 3(14), Recitals 15 & 18) & Commission Notice C/2026/6013 (`17.11.2026` OJEU / `C(2026) 5252`):** Non-commercial open-source software made publicly available without monetization is exempt from commercial manufacturer and steward obligations; furthermore, browser-accessed PWAs without packaged local installers fall outside the scope of "products with digital elements".
  - **Spain LSSI-CE (Ley 34/2002):** Non-commercial informational/educational static site with zero economic activity.
  - **EU MDR / MDCG 2019-11 Rev. 1:** Strictly non-medical educational reference simulator; see [docs/regulatory/non-mdsw-qualification.md](./docs/regulatory/non-mdsw-qualification.md).

## Contribution & Compliance Gate
Every pull request and release MUST pass `npm run verify` (Vitest Golden Suite, Compliance/OPSEC linter, `astro check`, production CSP `sha256` & `<= 200 KB gzip` budget gate, and Playwright Zero-Egress + Axe WCAG 2.1 AA E2E suite).
