---
title: "Gas Boiler and Floating Neutral (IT Grid): Why Flame Sensor Errors Occur"
description: "Why portable power stations output an isolated neutral (IT grid) and how to avoid dangerous DIY neutral-ground bonding."
locale: "en"
slugKey: "gas-boiler-it-grid-floating-neutral"
evergreenOnly: true
brandNeutral: true
safetyNotice: "Reference guide (AS IS). NEVER improvise DIY neutral-ground bonding in a socket or plug — lethal electric shock hazard. Only a certified electrician may install an isolation transformer or transfer switch."
calculatorHashPreset: "#preset=family-60plus-care"
diagramSvg: "/guides-svg/gas-boiler-safety.svg"
diagramAlt: "Isolated neutral diagram and safe gas boiler backup power checklist"
sources:
  - label: "DSNS of Ukraine — Household Electrical Safety"
    url: "https://dsns.gov.ua"
  - label: "Legislation of Ukraine — DBN V.2.5-20:2018 (Gas Supply)"
    url: "https://zakon.rada.gov.ua"
order: 15
---

## Quick Answer

Most portable power stations operate as an **isolated-neutral (IT) grid**: both outlet pins sit at roughly `115 V` relative to earth instead of `230 V` live + `0 V` neutral. Phase-dependent gas boilers using ionization flame rectification lose their ground reference and trigger a flame-failure lockout.

| Cause of Flame Error | Safe Check / Solution | Strictly Forbidden |
|---|---|---|
| Floating neutral (IT grid) | Certified isolation transformer or proper TN-S grounding | DIY neutral-ground jumper inside a plug or socket |
| Reversed polarity | Correct live/neutral orientation in TN-S grid | Male-to-male cord adapters |
| Modified sine wave | Pure sine wave inverter (`Pure Sine Wave`) | Square/modified wave for circulation pump |

## Why DIY Neutral Bonding Is Dangerous

Connecting an inverter output leg directly to the apartment protective earth (`PE`) without engineered RCD/GFCI protection can energize metal pipes or the boiler chassis during a fault. Always consult a certified electrician for boiler neutral conditioning.
