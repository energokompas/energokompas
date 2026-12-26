---
title: "Startup Surge of Fridges, Boilers, and Pumps: Why Inverters Trip"
description: "Understanding continuous vs startup surge wattage (3-5×), inverter vs standard fridge compressors, and the 5-minute power-return pause rule."
locale: "en"
slugKey: "inverter-surge-fridge-boiler-pump"
evergreenOnly: true
brandNeutral: true
safetyNotice: "Reference guide (AS IS). Never connect backup power to a wall outlet with a male-to-male cord, and never rely on this simulator for life-support medical equipment."
calculatorHashPreset: "#preset=boiler-ups"
datePublished: "2026-12-08"
dateModified: "2026-12-08"
sources:
  - label: "DSNS Ukraine: Household electrical safety rules"
    url: "https://dsns.gov.ua"
  - label: "IEC: Inverter and backup power standards"
    url: "https://www.iec.ch"
order: 8
---

## Rated Power vs. Motor Startup Surge

The label on an appliance lists **running** wattage, whereas electric motors in refrigerators, heating circulation pumps, and well pumps draw **`1.5-5×` higher** power at startup. Your inverter must support total continuous load while simultaneously absorbing the highest single startup surge.

## Reference Startup Surge Multipliers

| Appliance | Typical Running Draw | Surge Multiplier | Estimated Startup Peak |
|---|---|---|---|
| Gas boiler (board + small pump) | `120-150 W` | `1.5×` | `180-225 W` |
| Heating circulation pump | `60-100 W` | `3.0×` | `180-300 W` |
| Refrigerator (inverter compressor) | `100-120 W` | `1.5×` | `150-180 W` |
| Refrigerator (standard compressor) | `120-150 W` | `5.0×` | `600-750 W` |

## Why the 5-Minute Power-Return Pause Matters

When grid electricity returns, brief voltage fluctuations are common, and starting all heavy appliances at once can trip breakers or overload backup equipment. Wait about `5 minutes` for grid voltage to stabilize, then turn on major loads one by one.

## What to Check in the Calculator

- Use **average daily** fridge wattage (`40-60 W` including compressor duty cycle) for runtime, and **active compressor** wattage (`~120 W × 5.0`) for inverter surge checks.
- Avoid chaining another UPS or charger into an AC inverter outlet (`AC → DC → AC` doubles conversion losses).
