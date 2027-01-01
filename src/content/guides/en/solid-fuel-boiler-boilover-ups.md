---
title: "Solid-Fuel Boiler in Blackouts: 7-10 Min Boil-Over & Burnout UPS Sizing"
description: "Thermodynamics of boiler water-jacket boiling (50 L from 70 to 100 °C) when circulation pumps stop and sizing backup battery Wh for the full fuel burnout."
locale: "en"
slugKey: "solid-fuel-boiler-boilover-ups"
evergreenOnly: true
brandNeutral: true
safetyNotice: "Reference guide (AS IS). Does NOT provide 230 V panel wiring or plumbing designs. Safety relief valves and pure-sine UPS units must match the boiler manual via a certified installer."
calculatorHashPreset: "#preset=solid-fuel-ups"
diagramSvg: "/guides-svg/gas-boiler-safety.svg"
diagramAlt: "Safe pure-sine backup power arrangement for a heating boiler circulation pump during outages"
datePublished: "2027-01-01"
dateModified: "2027-01-01"
sources:
  - label: "DSNS Ukraine: Safe operation of solid-fuel boilers and heating units"
    url: "https://dsns.gov.ua"
  - label: "Verkhovna Rada of Ukraine: Building and fire safety legislation"
    url: "https://zakon.rada.gov.ua"
order: 31
faq:
  - q: "Why does a solid-fuel boiler pose higher blackout risk than a gas boiler?"
    a: "A gas boiler shuts off fuel flow instantly when grid power drops, whereas burning wood or coal inside a solid-fuel firebox keeps releasing 10-20 kW of heat for hours."
  - q: "How much UPS battery capacity covers one full fuel burnout cycle?"
    a: "A 60 W circulation pump over an 8-hour burnout window at 85% inverter efficiency typically requires roughly 650-800 Wh of battery capacity after DoD/SoH."
---

## Why Stopping the Pump Causes Boiling in 7-10 Minutes

When grid power drops in a private house, a gas boiler closes its gas valve immediately. By contrast, an active **solid-fuel boiler** still holds burning wood or coal delivering `10-15 kW` of residual heat that cannot be switched off. Without gravity circulation, a `50 L` water jacket climbs from `70 °C` to `100 °C` in roughly `7-10.5 minutes`:

| Residual Heat | Water Jacket | Time to `100 °C` (from `70 °C`) | Safety Valve Behavior |
|---|---|---|---|
| `15 kW` (peak burn) | `50 L` | `~7.0 min` | Pressure relief opens (`1.5-3 bar`), steam shock risk |
| `10 kW` (moderate burn) | `50 L` | `~10.5 min` | Rapid pressure spike if circulation pump is unpowered |
| `60 W` pump on UPS | `1024 Wh` | Controlled `8+ h` cycle | Heat safely transfers into radiators or buffer tank |

## Pre-Winter Checklist

1. Choose an inverter or UPS outputting a **pure sine wave** so circulation pump motors do not overheat.
2. Check your exact boil-over margin and burnout battery Wh in **Engineer → step 6 (Solid-Fuel Boiler)**.
3. Have a certified technician inspect your safety relief valve and expansion vessel pressure before heating season.
