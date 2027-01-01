---
title: "Blackout Communications: xPON Fiber vs Cellular Networks & Router Setup"
description: "Why cellular networks saturate within hours during outages and how 12 V DC passive xPON fiber stays online efficiently."
locale: "en"
slugKey: "comms-blackout-xpon-vs-cell-towers"
evergreenOnly: true
brandNeutral: true
safetyNotice: "Reference guide (AS IS). Use only certified DC cables or USB-C PD triggers and verify polarity and voltage with a multimeter (DCV) before plugging into your ONU or router."
calculatorHashPreset: "#preset=xpon-12v-dc"
diagramSvg: "/guides-svg/comms-112-roaming.svg"
diagramAlt: "Comparison of 12 V DC passive xPON fiber runtime versus cellular networks during blackouts"
sources:
  - label: "SSSCIP of Ukraine: Electronic Communications Resilience"
    url: "https://cip.gov.ua"
  - label: "DSNS of Ukraine: Preparedness for Extended Outages"
    url: "https://dsns.gov.ua"
order: 17
---

## Why xPON Outlasts Cellular Towers

*Looking for the basic `112`, national roaming, and battery-saving phone checklist first? Start with [Emergency Comms Without Power (112 & National Roaming)](/en/guides/comms-without-power-112/). Below focuses specifically on home `xPON` fiber vs `FTTB`.*

During widespread power outages, thousands of users fall back onto cellular data simultaneously, saturating cell towers and draining their backup batteries rapidly. **Passive optical xPON** requires zero power in your hallway: only your home ONU and router need `12 V DC` (`~8-15 W`).

| Link Type | Home Draw | Hallway Power Needed | Blackout Resilience |
|---|---|---|---|
| Passive fiber (`xPON`) | `~8-15 W` (`12 V DC`) | None (passive splitter) | High when provider headend has backup power |
| `Ethernet (FTTB)` | `~8-15 W` + hallway switch | Full (requires building UPS) | Depends on hallway battery runtime |
| Cellular (`4G/LTE`) | Phone charging (`~5 W`) | None | Rapid congestion and throughput drop |

## Practical Power-Saving Tweaks

- In a single room, disabling the secondary `5 GHz` Wi-Fi radio slightly reduces router draw.
- Pre-cache offline guides in your browser using the **"Save all guides offline"** button in the calculator before outages begin.
