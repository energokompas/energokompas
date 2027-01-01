---
title: "Summer Heatwave Blackout >= 30 °C: Water x2, 1-Hour Fridge & 12 V Cooling"
description: "Why water demand doubles during heatwaves, why perishable food limits shrink to 1 hour (> +32 °C), and why 12 V DC fans outlast 230 V AC fans on stations."
locale: "en"
slugKey: "summer-heatwave-blackout-water-fridge-12v"
evergreenOnly: true
brandNeutral: true
safetyNotice: "Reference guide (AS IS). Hydration multipliers reflect emergency household planning norms under CMU No. 261; they do not replace medical advice or food thermometer checks."
calculatorHashPreset: "#preset=summer-heat-blackout"
datePublished: "2027-01-01"
dateModified: "2027-01-01"
sources:
  - label: "CMU Resolution No. 261 (25.02.2026): Household water supply norms"
    url: "https://zakon.rada.gov.ua"
  - label: "USDA FSIS: 1-hour perishable food rule above +32 °C (90 °F)"
    url: "https://www.fsis.usda.gov/food-safety/safe-food-handling-and-preparation/emergencies/keep-your-food-safe-during-emergencies"
order: 43
faq:
  - q: "Why does the calculator double drinking water requirements at >= 30 °C?"
    a: "Heatwaves increase fluid loss while air conditioning is offline. The ×2 multiplier builds a practical safety margin so families do not exhaust potable stock early."
  - q: "Why power a summer fan via 12 V DC or USB instead of a 230 V AC socket?"
    a: "A compact 8-15 W 12 V/USB fan avoids spinning up the station 230 V inverter, saving 15-20 W of constant idle conversion losses."
---

## Key Points in 30 Seconds

- **Drinking water `×2`:** when room or outdoor temperature reaches `>= 30 °C`, the daily potable water norm doubles automatically inside the simulator.
- **Strict `+32 °C` (`1-hour`) food ceiling:** per **USDA FSIS**, perishable items held above `+4 °C` in `> +32 °C` ambient heat must be discarded after `1 hour` instead of `2`.
- **Cooling without `230 V`:** `12 V / USB` fans (`10-15 W`) plus night cross-ventilation preserve battery Wh for connectivity and refrigeration.

## Four Priorities During a Heatwave Outage

| System | Summer Mode (`>= 30 °C`) | Practical Limit / Reference |
|---|---|---|
| Drinking water (`CMU No. 261`) | `×2` potable norm (`5.0 L/day` per adult in reserve) | Store bottles in shade; poured tap water stays safe up to `24 h` |
| Fridge & freezer | Keep doors shut; verify `<= +4 °C` with a fridge thermometer | Unrefrigerated perishables: `1 h` ceiling above `+32 °C` |
| Power station (`LiFePO4`/`NMC`) | Keep in shade away from sun-lit windows | Sustained `> +30 °C` heat accelerates cell aging |
| Comms & airflow (`12 V`) | Direct `12 V DC` `xPON` router + `10-15 W` USB/`12 V` fan | Avoids `230 V AC` inverter idle draw |

## Pre-Heatwave Setup in the Simulator

1. Open **Reserves → Water & Fridge**, set ambient temperature to `>= 30 °C` to inspect your adjusted autonomy days, and verify freezer load (`half` vs `full`).
2. Rinse and rotate poured tap water **every 24 hours** using the 1-tap water timer in the simulator or Emergency Card.
3. Shade sunlit windows during peak afternoon heat (blinds or exterior reflective cover) and open cross-draft vents once outdoor night air cools below indoor temperature.
