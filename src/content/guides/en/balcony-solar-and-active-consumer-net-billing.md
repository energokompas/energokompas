---
title: "Balcony Solar for Power Stations vs. Active Consumer (Net Billing) Rules"
description: "Comparing portable balcony panels charging a battery station off-grid (+15.7..+17.5% cold Voc jump at -20..-25 °C) vs. Active Consumer Net Billing contracts and the 23% export tax."
locale: "en"
slugKey: "balcony-solar-and-active-consumer-net-billing"
evergreenOnly: true
brandNeutral: true
safetyNotice: "Reference & educational material (AS IS). Never plug uncertified grid-tie microinverters into household wall sockets without DSO approval and certified anti-islanding protection."
calculatorHashPreset: "#preset=solar-erb"
datePublished: "2026-12-20"
dateModified: "2026-12-26"
lastReviewed: "2026-12-26"
sources:
  - label: "Law of Ukraine on the Electricity Market No. 2019-VIII: Active Consumer Net Billing"
    url: "https://zakon.rada.gov.ua/laws/show/2019-19"
  - label: "Tax Code of Ukraine No. 2755-VI: PIT and Military Levy Rates"
    url: "https://zakon.rada.gov.ua/laws/show/2755-17"
order: 30
faq:
  - q: "Do I need an Active Consumer contract to charge a portable power station from a folding balcony panel?"
    a: "No, provided the solar array connects strictly to the low-voltage DC MPPT input of an isolated battery station with zero backfeed into the 230V AC grid."
  - q: "Why does self-consumption beat grid export under Ukraine Net Billing?"
    a: "Grid exports settle at wholesale hourly market prices (lowest at sunny noon), and individual payouts carry 18% PIT + 5% military levy (23% total tax)."
---

## Option 1: Portable Balcony Solar Feeding a Battery Station (Off-Grid DC)

Connecting a folding `100-400 W` panel to a power station's **DC/MPPT port** remains strictly isolated from utility lines. Check the station's maximum open-circuit voltage (`Voc`): at **`-20..-25 °C`** (`45-50 °C` below `+25 °C` STC, at a typical `-0.35%/°C` coefficient), panel **`Voc` rises by `+15.7%..+17.5%`**, so preserve headroom (verify using the Cold Voc calculator in the Energy tab), anchor panels against wind gusts, and never backfeed power into wall outlets.

## Option 2: Formal Active Consumer Contract (Net Billing)

For permanent grid-interactive PV installations, Ukraine's **Net Billing** self-production framework applies:

- **Self-consumption retains 100% value:** every kWh consumed directly or stored in household batteries offsets the full retail tariff (e.g., `4.32 UAH/kWh`).
- **Surplus grid export:** settles as a financial credit at hourly wholesale day-ahead rates (`18%` PIT + `5%` military levy = **`23%`** tax on household payouts) and requires a bidirectional DSO meter plus certified `anti-islanding` inverter protection.
