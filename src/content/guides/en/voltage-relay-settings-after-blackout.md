---
title: "Voltage Relay Thresholds After a Blackout: 185–245 V and the 5-Minute Delay"
description: "Why the first minutes after power returns risk surges and brownouts, educational reference windows (185–245 V, 300 s delay), and why licensed electricians handle panel work."
locale: "en"
slugKey: "voltage-relay-settings-after-blackout"
evergreenOnly: true
brandNeutral: true
safetyNotice: "Reference & educational material (AS IS). Never open a 230V breaker panel or size breakers/cables DIY — all distribution panel work must be performed by a licensed electrician under appliance manuals."
calculatorHashPreset: "#preset=power-return-5m"
datePublished: "2026-12-20"
dateModified: "2026-12-20"
lastReviewed: "2026-12-20"
sources:
  - label: "EN 50160 — voltage characteristics of electricity supplied by public distribution networks"
    url: "https://zakon.rada.gov.ua"
  - label: "DSNS Ukraine — residential electrical safety"
    url: "https://dsns.gov.ua"
order: 24
faq:
  - q: "Why wait 300 seconds (5 minutes) before reconnecting a refrigerator or boiler?"
    a: "Refrigerant pressure must equalize inside the compressor before restarting, otherwise locked-rotor current overheats windings; the 5-minute pause also rides out building-wide startup voltage swings."
  - q: "Can a homeowner install a DIN-rail voltage relay themselves?"
    a: "No. Working inside live 230V AC main panels creates severe electrocution and loose-terminal fire hazards; rely strictly on a certified electrician."
---

## Why Grid Restoration Carries High Surge and Brownout Risk

When neighborhood electricity returns, water heaters, pumps, and refrigerators start simultaneously. That surge often creates severe undervoltage dips or phase imbalances pushing line voltage outside nominal `230 V ± 10%` (`207–253 V`).

## Educational Voltage Relay Window Overview

| Parameter | Common Household Reference | Physical Reason |
|---|---|---|
| Lower cutoff | **`185–190 V`** | Prevents refrigerator compressor stall and winding overheating during brownouts |
| Upper cutoff | **`245–253 V`** | Protects boiler control boards, varistors, and electronics from overvoltage |
| Reconnect delay | **`300 s` (`5 min`)** | Lets multi-unit inrush settle and compressor pressures equalize |

When no DIN-rail relay is installed, manually wait out the first 5 minutes using the **`Power just returned — start 5 min`** countdown inside the Resources tab before gradually reconnecting boilers and refrigerators.
