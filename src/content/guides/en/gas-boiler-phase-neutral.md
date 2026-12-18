---
title: "Gas Boiler & Phase Sensitivity: Pure Sine Wave Without DIY Bonding"
description: "Why combi gas boilers show ignition errors (E01/F28/501) on backup inverters and why DIY neutral-ground jumpering is lethal."
locale: "en"
slugKey: "gas-boiler-phase-neutral"
evergreenOnly: true
brandNeutral: true
safetyNotice: "Reference guide (AS IS). NEVER perform DIY neutral-to-ground bonding or use male-to-male ('suicide') cords. Any work inside a 230 V distribution panel must be done by a licensed electrician."
calculatorHashPreset: "#preset=xpon-12v-dc"
diagramSvg: "/guides-svg/gas-boiler-safety.svg"
diagramAlt: "Comparison of prohibited DIY neutral-ground bonding vs pure sine wave pass-through neutral UPS"
sources:
  - label: "DSNS Ukraine — Electrical & Gas Safety Rules"
    url: "https://dsns.gov.ua"
  - label: "Verkhovna Rada of Ukraine — MIA Order No. 1417 (Fire Safety Rules)"
    url: "https://zakon.rada.gov.ua/laws/show/z0252-15"
  - label: "Legislation of Ukraine — DBN V.2.5-20:2018 (Gas Supply)"
    url: "https://zakon.rada.gov.ua"
order: 4
---

## Why a Boiler Hums or Fails Ignition on Backup Power

1. **Waveform (Pure Sine Wave):** Circulation pumps and flue fans require pure sine wave AC; modified/stepped sine waves cause overheating and humming.
2. **Ionization Flame Sensor (Phase Sensitivity):** Many gas boilers sense flame via a micro-current between the electrode and protective earth. Portable stations or off-grid inverters often output floating split voltage (`~115 V + ~115 V` with no grounded neutral), causing ignition faults (`E01`, `F28`, `501`, etc.).

## Strictly Prohibited (DSNS Rules)

- **DIY neutral-to-ground bonding:** Jumping a socket pin to ground without a proper grounding system and transfer switch can put `230 V` on gas pipes and the boiler chassis.
- **Male-to-male cords:** Lethal electric shock and backfeed hazard when grid power returns.

## Safe Approach

- Check the boiler manual for waveform, running wattage, and pump startup surge requirements.
- For phase-sensitive boilers, consult a licensed electrician or authorized boiler technician to install a factory-certified solution (pass-through neutral UPS or isolation transformer with proper earthing and transfer switch / ATS).
