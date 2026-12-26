---
title: "UPS vs EPS Mode in Power Stations: Why 10 ms vs 20 ms Matters for Gas Boilers"
description: "Understanding online double-conversion UPS (0 ms), fast EPS (<= 10 ms), and slow relay bypass (20 ms+) for sensitive gas boilers, routers, and desktop PCs."
locale: "en"
slugKey: "charging-station-ups-eps-mode-10ms-20ms"
evergreenOnly: true
brandNeutral: true
safetyNotice: "Reference & educational material (AS IS). Verify transfer time, pure sine wave rating, and pass-through neutral behavior in both station and boiler manuals; never perform DIY neutral-ground bonding."
calculatorHashPreset: "#preset=boiler-ups"
diagramSvg: "/guides-svg/gas-boiler-safety.svg"
diagramAlt: "Pure sine wave and continuous neutral vs hazardous DIY bonding"
datePublished: "2026-12-20"
dateModified: "2026-12-20"
lastReviewed: "2026-12-20"
sources:
  - label: "IEC 62040: Uninterruptible Power Systems standards"
    url: "https://www.iec.ch"
  - label: "DSNS Ukraine: household electrical safety"
    url: "https://dsns.gov.ua"
order: 23
faq:
  - q: "What is the practical difference between UPS and EPS labels on portable stations?"
    a: "A true online double-conversion UPS delivers 0 ms transfer gap, whereas portable station EPS (Emergency Power Supply) relays switch in 10-30 ms."
  - q: "Will a 20 ms transfer time reboot a gas boiler or desktop PC?"
    a: "A full 50 Hz mains cycle lasts 20 ms. While switch-mode adapters often hold through 16 ms, sensitive boiler control boards and desktop PSUs frequently fault or reboot at >= 20 ms."
---

## What Happens During a Grid Drop (10 ms vs 20 ms)

In wall-bypass mode, an internal relay passes `230V AC` mains directly to output sockets. When utility power vanishes, contacts open and the inverter takes over:

- **Online UPS (`0 ms`):** inverter continuously supplies output power with zero transfer dip, which is ideal for sensitive boiler ignition boards and critical electronics.
- **Fast EPS (`<= 10 ms`):** interruption stays under half a `50 Hz` cycle; most routers, laptops, and many heating controls ride through uninterrupted.
- **Standard relay bypass (`15-30 ms`):** gaps of `>= 20 ms` drop an entire mains cycle, frequently triggering boiler fault lockouts or desktop restarts.

## Pass-Through Neutral and Idle Standby Draw

Keeping `230V AC` inverter electronics awake 24/7 in EPS standby adds constant internal losses (`~10-25 W`), and many portable stations interrupt continuous neutral (`N`) when switching to battery mode. Phase-sensitive boilers require pure sine wave output paired with manufacturer-approved pass-through or isolation hardware.
