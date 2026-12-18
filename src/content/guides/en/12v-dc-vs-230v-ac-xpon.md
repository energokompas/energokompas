---
title: "12V DC vs 230V AC for xPON & Router Backup: The Physics of Idle Losses"
description: "Why powering an optical network terminal and Wi-Fi router directly via 12V DC delivers more than double the approximate runtime of a 230V AC inverter outlet."
locale: "en"
slugKey: "12v-dc-vs-230v-ac-xpon"
evergreenOnly: true
brandNeutral: true
safetyNotice: "Educational reference material (AS IS). Always verify DC voltage and center-pin polarity with a multimeter in DCV mode before connecting network equipment, and follow manufacturer specifications."
calculatorHashPreset: "#preset=xpon-12v-dc"
diagramSvg: "/guides-svg/xpon-dc-vs-ac.svg"
diagramAlt: "Comparison of approximate 512 Wh LiFePO4 runtime for a 12 W xPON load: 12.50–15.03 h via 230V AC versus 33.93 h via direct 12V DC"
sources:
  - label: "DSNS Ukraine — household electrical safety guidance"
    url: "https://dsns.gov.ua"
  - label: "IEC — energy storage and inverter technical standards"
    url: "https://www.iec.ch"
order: 1
---

## Why a 230V AC Outlet Wastes Most Energy on Low-Power Loads

An optical terminal (ONU) and a home Wi-Fi router typically draw around `10–15 W` combined at `12V` or `9V` DC. Running them from a portable station's `230V AC` socket introduces double conversion losses:

- **Inverter idle draw (`P_idle`):** even with zero load attached, an active `230V AC` inverter continuously consumes roughly `10–25 W`.
- **Conversion efficiency (`η_AC`):** stepping battery DC up to `230V AC` loses `12–20%`, and the router's wall adapter loses additional energy stepping `230V AC` back down to `12V DC`.

## Reference Numeric Example (512 Wh LiFePO4, 12 W Load)

Under standard reference assumptions (`DoD = 0.90`, `SoH = 0.95`, `T = +20 °C`), usable energy is `437.76 Wh`:

- **Via `230V AC`** (`P_idle = 15 W`, `η_AC = 0.85`): battery draw equals `15 + 12 / 0.85 = 29.12 W`. Approximate runtime range: **`12.50 – 15.03 h`** (conservative – realistic).
- **Via Direct `12V DC`** (AC inverter switched off, `η_DC = 0.93`): battery draw drops to `12 / 0.93 = 12.90 W`. Approximate realistic runtime reaches **`33.93 h`** — a **`+125.7%`** runtime gain from the exact same battery.

## Practical Pre-Checks

- Confirm the exact rated input voltage (`12V`, `9V`, or `5V`) printed on the router/ONU label.
- Ensure the station's `230V AC` inverter output is switched completely off while running on `12V DC`.
- Verify open-circuit DC voltage and barrel-plug polarity with a `DCV` multimeter before plugging in.
