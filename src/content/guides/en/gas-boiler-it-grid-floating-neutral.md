---
title: "Floating Neutral (~115 V IT Grid): Engineering Physics of Boiler Flame Sensors"
description: "Why portable power stations output symmetric ~115 V + ~115 V relative to earth, how ionization flame sensing works, and certified isolation methods."
locale: "en"
slugKey: "gas-boiler-it-grid-floating-neutral"
evergreenOnly: true
brandNeutral: true
safetyNotice: "Reference guide (AS IS). NEVER improvise DIY neutral-ground bonding in a socket or plug: lethal electric shock hazard. Only a certified electrician may install an isolation transformer or transfer switch."
calculatorHashPreset: "#preset=boiler-ups"
diagramSvg: "/guides-svg/gas-boiler-safety.svg"
diagramAlt: "Isolated neutral diagram and safe gas boiler backup power checklist"
datePublished: "2026-12-08"
dateModified: "2026-12-26"
sources:
  - label: "DSNS of Ukraine: Household Electrical Safety"
    url: "https://dsns.gov.ua"
  - label: "Legislation of Ukraine: DBN V.2.5-20:2018 (Gas Supply)"
    url: "https://zakon.rada.gov.ua"
order: 15
---

## Physics of an Isolated Neutral (IT Grid) on Power Stations

In a utility grid (`TN-S` or `TN-C-S`), neutral (`N`) is bonded to earth at the transformer (~`0 V`), while live (`L`) swings to `230 V`. Portable power stations generate AC without an earth-referenced neutral (**IT earthing arrangement**): the voltage across the two socket pins is `230 V`, yet each leg floats around **`~115 V + ~115 V`** relative to protective earth (`PE`).

A phase-sensitive boiler detects combustion via micro-amp (`1-10 uA`) DC ionization current between the flame rod and the grounded chassis. Without a `0 V` neutral reference, the rectification loop opens and the control board shuts the gas valve. For home plug polarity and sine checks, see [Why Your Gas Boiler Fails Ignition](/en/guides/gas-boiler-phase-neutral/).

| Wiring Topology | Neutral Behavior | Electrical Safety Assessment (DSNS) |
|---|---|---|
| Pass-through neutral UPS | Preserves utility neutral path | Permitted when installed by a licensed electrician with ATS |
| Certified galvanic isolation transformer | Establishes clean secondary neutral bonded safely | Permitted strictly with matched breaker + RCD protection |
| DIY `N-PE` jumper in a cord or outlet | Grounds one inverter leg blindly | **PROHIBITED:** risks putting `230 V` on gas pipes and chassis |

## Why DIY Neutral Bonding Defeats RCD Protection

Tying an inverter output leg to household protective earth (`PE`) without engineered RCD coordination and earthing verification can leave residual-current protection blind and energize shared metal plumbing. Always hire a certified electrician for neutral conditioning.
