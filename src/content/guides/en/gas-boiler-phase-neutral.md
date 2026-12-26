---
title: "Why Your Gas Boiler Fails Ignition on Backup Power (E01/F28/501): Pure Sine & Plug Check"
description: "Practical household troubleshooting for boiler ignition errors on power stations or UPS: sine wave shape, plug polarity without lethal DIY bonding, and DSNS rules."
locale: "en"
slugKey: "gas-boiler-phase-neutral"
evergreenOnly: true
brandNeutral: true
safetyNotice: "Reference guide (AS IS). NEVER perform DIY neutral-to-ground bonding or use male-to-male ('suicide') cords. Any work inside a 230 V panel must be done by a licensed electrician."
calculatorHashPreset: "#preset=boiler-ups"
diagramSvg: "/guides-svg/gas-boiler-safety.svg"
diagramAlt: "Comparison of prohibited DIY neutral-ground bonding vs pure sine wave pass-through neutral UPS"
datePublished: "2026-11-25"
dateModified: "2026-12-26"
sources:
  - label: "DSNS Ukraine: Electrical & Gas Safety Rules"
    url: "https://dsns.gov.ua"
  - label: "Verkhovna Rada of Ukraine: MIA Order No. 1417 (Fire Safety Rules)"
    url: "https://zakon.rada.gov.ua/laws/show/z0252-15"
  - label: "Legislation of Ukraine: DBN V.2.5-20:2018 (Gas Supply)"
    url: "https://zakon.rada.gov.ua"
order: 4
---

## Symptoms When Switching to Battery Backup

On grid power, a combi gas boiler starts normally. When switched to a portable station or office UPS, three distinct issues appear:

1. **Pump humming and overheating (modified sine wave):** Entry-level PC UPS units output stepped square waves that overheat circulation pump windings. Gas boilers require pure 50 Hz sine wave AC.
2. **Spark clicks, then flame cuts off after 2-5 s (`E01`, `F28`, `501`, `EA`):** The ionization flame sensor trips because portable inverters often output floating `~115 V + ~115 V` with no grounded neutral reference. For the electrical physics and certified transformer/UPS wiring methods, read our engineering guide [IT Grids & Floating Neutral ~115 V](/en/guides/gas-boiler-it-grid-floating-neutral/).
3. **Socket plug polarity on pass-through UPS:** On line-interactive UPS units that preserve mains neutral continuity, flipping the boiler plug in the outlet swaps L and N and often restores ignition. On an isolated `115/115 V` station output, flipping the plug will not resolve the fault.

## Strictly Prohibited (DSNS Rules)

- **DIY neutral-to-ground bonding:** Jumping a socket pin to earth without a certified grounding loop and transfer switch risks putting `230 V` on gas pipes and the boiler casing.
- **Male-to-male cords:** Lethal electric shock and backfeed hazard when utility power returns.

## Safe Checklist at Home

- Verify boiler manual specs for pure sine wave AC, running wattage, and pump startup surge.
- Check runtime and inverter headroom in the [Backup & Inverter Calculator](/en/#preset=boiler-ups).
- If ignition errors persist with a pure sine inverter, engage a licensed electrician or authorized technician to fit a factory pass-through neutral UPS or galvanic isolation transformer.
