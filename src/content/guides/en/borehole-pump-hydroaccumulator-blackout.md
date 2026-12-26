---
title: "Borehole Pump & Hydroaccumulator Reserve: Real Usable Water and Inverter Surge"
description: "Boyle-Mariotte reserve for a 100 L tank (~35 L water), air precharge P_pre = 0.9 x P_min, and why deep-well pumps pull ~5.5x startup surge without soft start."
locale: "en"
slugKey: "borehole-pump-hydroaccumulator-blackout"
evergreenOnly: true
brandNeutral: true
safetyNotice: "Reference & educational material (AS IS). Measure bladder air precharge strictly after disconnecting pump power and draining water pressure completely to zero."
calculatorHashPreset: "#preset=hydroaccumulator"
datePublished: "2026-12-20"
dateModified: "2026-12-26"
lastReviewed: "2026-12-26"
sources:
  - label: "IEC: household pump and electrical equipment standards"
    url: "https://www.iec.ch"
  - label: "DSNS Ukraine: private home electrical safety"
    url: "https://dsns.gov.ua"
order: 25
faq:
  - q: "Why does a 100 L expansion tank deliver only ~30-38 L of usable water during a blackout?"
    a: "Compressed air inside the bladder occupies most of the vessel volume to maintain pressure; once water pressure drops to P_pre, flow stops."
  - q: "What happens if the bladder loses its air charge?"
    a: "Usable reserve plunges toward ~10-15% instead of ~35%, and short-cycling hammers both motor windings and battery runtime."
---

## Why a 100 L Pressure Tank Yields ~35 L of Usable Water (Boyle-Mariotte)

Usable reserve follows Boyle-Mariotte gas expansion using absolute pressure `P_abs = P_gauge + 1.013` bar:

- At common switch settings `P_min = 1.8 bar`, `P_max = 3.2 bar`, and precharge `P_pre = 1.6 bar` (`0.9 x P_min`), drawdown equals roughly **`34-36%`**: about **`34-36 L`** from a **100 L tank** or **`~8 L`** from a **24 L tank**.

## Borehole Pump Surge vs. Pure Sine Inverter Rating

Submersible pumps rated `800-1100 W` without a VFD or soft-start controller pull up to **`~5.5x` locked-rotor startup surge** (`4400-6000 W` peak!). Adding soft start or a VFD lowers surge to roughly **`~2.5x`**. Test both options using **`+ Borehole pump`** in the Energy tab and the Hydroaccumulator panel in **Reserves**.
