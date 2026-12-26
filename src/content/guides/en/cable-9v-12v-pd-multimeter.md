---
title: "Checking 9V/12V Boost & USB-C PD Cables with a DCV Multimeter"
description: "How to prevent router or ONU damage from reverse polarity, missing 12V PDO profiles, PPS 11V ceilings, barrel plug mismatches, or USB-A boost overcurrent."
locale: "en"
slugKey: "cable-9v-12v-pd-multimeter"
evergreenOnly: true
brandNeutral: true
safetyNotice: "SAFETY NOTICE: reverse polarity or excessive voltage can permanently destroy networking hardware in an instant. Always measure open-circuit voltage and polarity in DCV mode prior to connection."
calculatorHashPreset: "#preset=cable-pd-check"
diagramSvg: "/guides-svg/multimeter-dcv-polarity.svg"
diagramAlt: "Diagram of verifying 5.5x2.1 mm center-positive barrel plug voltage and polarity using a multimeter set to DCV 20V"
sources:
  - label: "USB Implementers Forum: USB Power Delivery specifications"
    url: "https://www.usb.org/documents"
  - label: "DSNS Ukraine: safe operation of household electrical devices"
    url: "https://dsns.gov.ua"
order: 2
---

## 4 Common Causes of Router & ONU DC Cable Incompatibility

- **USB-A `5V` boost current ceiling:** a `5V / 2.1A` port supplies at most `10.5 W` input. At `0.85` boost efficiency, maximum `12V` output is approximately **`8.925 W` (`0.744 A`)**, which is insufficient for a `1.5 A` router.
- **Optional `12V PDO` and `PPS 11V` ceiling:** in USB-C PD 3.0, fixed `12V PDO` is optional. A `PPS 3.3-11V` range stops at `11V`, causing a fixed `12V` PD trigger cable to drop to `9V` or fail.
- **Barrel plug fit (`5.5×2.5` vs `5.5×2.1` mm):** identical outer diameter, but a `2.5 mm` inner bore sits loosely on a `2.1 mm` center pin and causes intermittent power drops.
- **Multi-port renegotiation & `< 3 W` auto-shutoff:** plugging a second device into a multi-port powerbank often cuts output briefly, while very low-draw ONUs can trigger idle port shutoff.

## Step-by-Step `DCV` Multimeter Verification

- Set the multimeter dial to direct current voltage (**`DCV`**, `20V` range).
- Touch the **red probe (`+`)** to the inner barrel contact and the **black probe (`−`)** to the outer metal sleeve.
- Confirm the screen displays the expected rated voltage (`~9.0V` or `~12.0V`) **with no minus sign** for standard center-positive equipment.
- If the meter shows a minus sign (**`−12.0V`**), polarity is reversed: do **not** connect that cable to a center-positive device.
