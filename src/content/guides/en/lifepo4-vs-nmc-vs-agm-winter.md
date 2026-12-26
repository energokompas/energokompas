---
title: "LiFePO4, NMC, and AGM in Winter: Cold Derating and Charging Rules"
description: "Why usable battery capacity drops in freezing weather, why LiFePO4 charging locks out at <= 0 °C, and how Peukert's law affects AGM batteries."
locale: "en"
slugKey: "lifepo4-vs-nmc-vs-agm-winter"
evergreenOnly: true
brandNeutral: true
safetyNotice: "Reference educational guide (AS IS). Charging LiFePO4 or NMC cells at <= 0 °C risks irreversible lithium plating; always follow your equipment manual."
calculatorHashPreset: "#preset=xpon-12v-dc"
datePublished: "2026-12-08"
dateModified: "2026-12-08"
sources:
  - label: "IEC: Battery storage and inverter safety standards"
    url: "https://www.iec.ch"
  - label: "DSNS Ukraine: Household electrical safety rules"
    url: "https://dsns.gov.ua"
order: 7
---

## Cold-Weather Charging Rules for LiFePO4, NMC, and AGM

In winter, battery chemistry determines both usable energy and safe charging limits. **LiFePO4** must not be charged at `<= 0 °C`, requires reduced current (`0.1C-0.25C`) at `+1…+5 °C`, while **AGM** loses capacity under heavy inverter loads due to Peukert's law (`n = 1.20`) and risks electrolyte freezing around `-7…-10 °C` when discharged.

## Winter Chemistry Comparison Table

| Metric | LiFePO4 | NMC (Li-ion) | AGM (Lead-Acid) |
|---|---|---|---|
| Typical DoD | `0.90` | `0.85` | `0.50` |
| Reference kT at `0 °C` | `0.85` | `0.82` | `0.78` |
| Charging at `<= 0 °C` | Locked out (`BMS` block) | Locked out | Allowed with voltage compensation |
| Caution band `+1…+5 °C` | Yes (`0.1C` strict / `0.25C` basic) | Reduced current | Normal |
| Main cold hazard | Anode lithium plating | Cell degradation | Electrolyte freeze when flat (`-7…-10 °C`) |

## How the Simulator Models This

Usable energy is estimated as `E_usable = capacityWh × DoD × SoH × kT(chemistry, T)`. For AGM, a bounded Peukert factor (`peukertFactor <= 1.0`) avoids over-crediting light loads while reflecting capacity drop under high AC draws.

## Practical Checkpoints

- Keep your power station or battery indoors at `+10…+25 °C` and never block cooling vents.
- If a battery was brought in from freezing air, let it warm above `+5 °C` before charging.
- For off-season storage, monitor charge level periodically (`50-60%` for LiFePO4/NMC; keep AGM near `100%`).
