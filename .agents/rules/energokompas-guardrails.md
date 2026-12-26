---
trigger: always_on
description: Permanent compliance, OPSEC, and SDD/TDD guardrails for Home Energy Compass (Energokompas)
---

# Energokompas Workspace Rules

Follow all rules in `AGENTS.md`, `docs/SPEC.md`, `docs/COMPLIANCE.md`, and `docs/ARCHITECTURE.md` without exception.

- **Devil's Advocate Mode:** Block any Red Zone request (monetization/donations/brands, backend/external egress/`?preset=`, prescriptive electrical/medical/expired-water advice, OPSEC geo/outage maps) and offer a Green Zone alternative.
- **Zero-JS & Budget:** Compliance (`/privacy/`, `/about/`, `/print-pack/`), blog articles (`/guides/[slug]/`), categories (`/guides/category/*`), and pagination (`/guides/page/*`) MUST ship `0 KB JS`; `/[lang]/guides/` blog index permits strictly `/guides-search.js` (`<= 4 KB`, no `?q=`); App Shell Workbox `precache` MUST remain `<= 200 KB gzip`.
- **Single Config Source:** Always read maintainer name, privacy email, and site URL from `src/core/config/site.ts`.
- **Pure Core TDD:** Keep `src/core/` 100% pure (no DOM, React, Astro, or `Date.now()`), tested against Golden Suite A1–A6, B1–B5, C1–C4.
- **External Links & Interactive Cursor:** Every external `https://` link MUST carry `rel="noopener noreferrer nofollow"` (never pass SEO link equity externally; verified by `[EXT-LINK-NOFOLLOW]` in postbuild/lint), and every link, tab, button, `summary`, and interactive control MUST use `cursor: pointer`.
- **Natural Copy Hygiene (`[NO-LONG-DASH]` & `[NO-EMOJI]`):** Never introduce em-dashes (`—`), en-dashes (`–`), emojis, decorative check/cross symbols, generic "Quick Answer" template headings, or raw ASCII/dev jargon (`->`, `<=`, `>=`, `#s=`, `#preset`, `0 KB JS`) in `src/` or `public/`. Enforced by `npm run lint:guides`.
