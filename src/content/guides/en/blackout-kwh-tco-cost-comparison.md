---
title: "True Cost per kWh in Blackouts (TCO): Grid, Station, Inverter & Generator"
description: "Transparent Total Cost of Ownership per 1 kWh delivered: night grid rate (2.16 UAH), LiFePO4 station wear, stationary inverter+battery, generator, and hybrid."
locale: "en"
slugKey: "blackout-kwh-tco-cost-comparison"
evergreenOnly: true
brandNeutral: true
safetyNotice: "Educational guide (AS IS). Delivered kWh cost depends strictly on your actual hardware prices, tariffs, and fuel rates and does not constitute financial advice."
calculatorHashPreset: "#preset=tco-compare"
diagramSvg: "/guides-svg/arbitrage-vs-night-recharge.svg"
diagramAlt: "Cost comparison per 1 kWh across grid power, battery cycles, and fuel generators"
datePublished: "2027-01-01"
dateModified: "2027-01-01"
sources:
  - label: "Verkhovna Rada of Ukraine: CMU Resolution No. 1245 Electricity Tariffs (4.32 / 2.16 UAH)"
    url: "https://zakon.rada.gov.ua"
  - label: "NEURC Ukraine: Time-of-use electricity metering guide"
    url: "https://www.nerc.gov.ua"
order: 32
faq:
  - q: "Why does 1 kWh from a portable power station cost several times grid electricity?"
    a: "Beyond grid recharge cost with ~24% round-trip losses, each cycle adds hardware depreciation: purchase price divided by lifetime delivered kWh."
  - q: "When is a hybrid 'generator -> power station' workflow better than running the generator continuously?"
    a: "During low home loads (50-200 W): idling a generator wastes 0.8-1.2 L/h for tiny output, whereas fast-charging a battery lets you shut the noisy engine off for hours."
---

## Delivered 1 kWh Cost (TCO) Across Five Sources

Comparing only the grid tariff misses battery cycle depreciation and generator fuel + oil maintenance. In **Tariffs → section 4 (TCO)** you can plug in your own hardware and fuel inputs across five sources:

| Power Source | Primary Cost Driver | Rough `1 kWh` Range | Best Fit |
|---|---|---|---|
| Grid (day / night) | CMU tariff `4.32` / `2.16 UAH` | `2.16-4.32 UAH` | Whenever mains power is live |
| Stationary inverter + battery | High cycle life (`5000+` cycles) | `~5-9 UAH` | Frequent extended outages in houses/apartments |
| Portable station (`1 kWh`) | Fast recharge & portability | `~14-27 UAH` | Compact backup for lights, xPON, laptop |
| Fuel generator (direct) | Fuel (~`1.1 L/h`) + oil service | `~45-65+ UAH` | Heavy loads (`1.5+ kW`) or rapid charging |
| Hybrid (generator → station) | Two conversion stages + both assets | Higher per kWh at high load | Saves fuel & noise when night home draw is `< 300 W` |

## Three Ways to Lower Your Outage Cost per kWh

1. Recharge batteries inside the **23:00-07:00** night window on a 2-zone meter (`2.16 UAH/kWh`).
2. Run fiber ONU and routers on direct `12 V DC` instead of paying `230 V AC` inverter idle draw.
3. Batch-charge batteries via generator in short high-load runs rather than running lightly loaded for hours.
