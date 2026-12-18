---
title: "Battery Tariff Arbitrage vs Blackout Night Recharge: The Math of Cycle Wear"
description: "Why cycling a portable battery solely for day/night tariff arbitrage usually loses money, whereas recharging a blackout-discharged station at night saves directly."
locale: "en"
slugKey: "tariff-arbitrage-vs-night-recharge"
evergreenOnly: true
brandNeutral: true
safetyNotice: "Educational economic reference calculation (AS IS) based on CMU Resolution No. 1245 (valid through 30.04.2027). Not financial or investment advice."
calculatorHashPreset: "#preset=tariff-night-recharge"
diagramSvg: "/guides-svg/arbitrage-vs-night-recharge.svg"
diagramAlt: "Comparison between pure tariff arbitrage (−10.22 UAH/kWh net loss) and blackout night recharge (+2.45 UAH/kWh net saving)"
sources:
  - label: "NEURC (НКРЕКП) — official Ukrainian electricity tariff portal"
    url: "https://www.nerc.gov.ua"
  - label: "Verkhovna Rada of Ukraine — official legislation database"
    url: "https://zakon.rada.gov.ua"
order: 3
---

## Why Pure Tariff Arbitrage on a Portable Station Loses Money

Consider a reference `1024 Wh` station costing `25,000 UAH` with `3000` rated cycles (`DoD = 0.90`, average `SoH = 0.90`, charger efficiency `0.88`, inverter efficiency `0.86`) under Ukraine's 2-zone tariff (`4.32` day / `2.16` night):

- **Round-trip efficiency (`η_RT`):** `0.88 × 0.86 = 0.7568` (`75.68%`). Delivering `1 kWh` AC during the day requires drawing `1 / 0.7568 = 1.321 kWh` at night.
- **Gross tariff spread:** `4.32 − 2.16 / 0.7568 = +1.47 UAH/kWh`.
- **Battery cycle degradation:** lifetime AC output equals `1.024 × 3000 × 0.90 × 0.90 × 0.86 ≈ 2139.96 kWh`, yielding wear cost of `25,000 / 2139.96 ≈ 11.68 UAH/kWh`.
- **Net arbitrage outcome:** `1.47 − 11.68 = −10.22 UAH/kWh` (net loss).

## When Night Tariffs Actually Save Money

When a battery has **already been discharged during a power outage**, cycle wear is a sunk cost and recharging is unavoidable.

- Restoring `1 kWh` of stored battery energy pulls `1 / 0.88 = 1.136 kWh` from the grid.
- Scheduling that recharge during the `23:00–07:00` night window yields an approximate direct saving of **`(4.32 − 2.16) / 0.88 = +2.45 UAH`** per restored battery kWh with zero extra cycle wear.
