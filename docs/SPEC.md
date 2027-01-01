# «Домашній енергокомпас» (Home Energy Compass) — Product & Mathematical Specification v5.6.1

- **Status:** Live Release Specification (`v1.0–v5.6.1` Production Baseline; original Milestone 0 math contracts & Red Zone rules intact)
- **Version:** `5.6.1` (package version `1.0.1`)
- **License:** Apache-2.0 (`AS IS`, strictly non-commercial FOSS)
- **Primary Language:** Ukrainian (`uk`); supported locales: `uk`, `ru`, `en`
- **Themes:** High-Contrast Light (`#f4f5f7`) default everywhere + optional manual Soft Dark (`#121212` / `#F1F5F9`) toggle
- **Maintainer Config Source of Truth:** `src/core/config/site.ts`
  - `MAINTAINER_NAME`: `Artur Yusupov`
  - `PRIVACY_EMAIL`: `privacy@energokompas.org`
  - `SITE_URL`: `https://energokompas.org`

---

## 1. Product Mission & Scope

**«Домашній енергокомпас»** is a 100% client-side, offline-first Progressive Web App (PWA) and evergreen educational blog/guide hub for residents of Ukraine. It functions strictly as a **reference and educational simulator («Довідково-навчальний симулятор», AS IS)** with zero backend, zero telemetry, zero external network egress, and zero brand/commercial bias.

### 1.1 Historical MVP v1.0 Scope (Extended in `v2.0–v5.3.2` via `§5.1–§5.12` & Magazine Blog)
1. **Module A — Energy & Connectivity (`src/core/energy/`)**:
   - Portable power station / battery usable energy (`DoD`, `SoH`, piecewise-linear temperature derating `kT`, cold-charge lockout).
   - Powerbank capacity conversion (`mAh @ 3.7V -> Wh`).
   - `230V AC` (with inverter idle draw) vs `12V DC` (with `dcIdleW` `0 W` mini-UPS / `~4 W` portable station idle draw set on quick station presets) autonomy simulator with dual output (`Консервативно / Реалістично`) and 3 mode tabs (`Базовий | Суворий | Власні коефіцієнти`), plus collapsible engineering accordions (`7`) and `10s` sticky Undo toast on `#preset=` / `#s=` overrides.
   - Inverter continuous & worst-case single-startup surge verification (no duty-cycle averaging).
   - Energy Recovery Balance (`ERB%`) and `survivableOutages` on abstract `offHours / onHours` schedules with taper factor `f_taper` and `C_max` charge-rate cap.
   - `9V/12V` cable compatibility wizard (`USB-A boost`, `USB-C PD` optional 12V PDO, PPS 11V ceiling, multi-port renegotiation reboot, low-load `< 3W` auto-shutoff, barrel plugs `5.5×2.1` vs `5.5×2.5`, reverse polarity + mandatory `DCV` multimeter check).
   - Reference checklist for gas boilers (pure sine wave, isolated neutral / ionization flame sensor) + mandatory DSNS red safety block.
2. **Module B — Electricity Tariffs & Synergy (`src/core/tariffs/`)**:
   - Ukrainian residential tariffs per **CMU Resolution No. 1245 (07.10.2026)**, valid through **`2027-04-30`** with automatic expiration banner starting **`2027-05-01`**.
   - 1-zone (`4.32`), 2-zone (`1.0 / 0.5`), 3-zone (`1.5 / 1.0 / 0.4`), and winter electric heating (`01.10–30.04`, first `2000 kWh` at `2.64` allocated proportionally across zones; excess at base `4.32`).
   - 3 tariff rounding tabs: `Точні коеф. КМУ (1,728 / 1,056) | Таблиця постачальника (1,73 / 1,05) | Власні ставки`.
   - Analytical 3-zone vs 2-zone advantage criterion (`N > 5 × P`).
   - 2-zone meter payback calculator with editable reference presets (0 UAH investment program, parameterization, DTEK `3999 / 6999` + veteran discount up to `1200 UAH`, YASNO `5299–14099`).
   - Synergy A+B: pure tariff arbitrage (net loss due to cycle degradation) vs nighttime recharge of a battery already discharged during a blackout (net saving).
3. **Module C — Resources Core & v2/v3 Extensions (`src/core/resources/`, `src/core/v2/`)**:
   - Off-season battery storage planner linked with Module A chemistry (`LiFePO4`/`NMC` at `50–60% SoC`, `+10…+25 °C`, `2.5%/mo`, 3-month check + BMS calibration memo; `AGM` automatically at `100% SoC`, min `85%`, `5%/mo`).
   - Water reserve calculator: 2 presets (`Побутовий мінімум` and `КМУ № 261 від 25.02.2026`), heatwave `×2` multiplier (`>= 30 °C`), 3 view tabs (`Питна | +Приготування | Повна норма НС`), 24-hour sanitary barrier (DSanPiN 2.2.4-171-10 §3.12), and 1-tap `evaluateTapWaterTimer`.
   - Sticky mobile/tablet **Bottleneck Strip** (`< 1024 px`: `Світло ч · Зв'язок xPON ч · Вода питна дн.`); on desktop (`>= 1024 px`), drinking-water vital is integrated directly into the right-hand Hero card.
   - Pure RFC 5545 `.ics` reminder generator (`\r\n`, deterministic `UID`, escaping, `<= 75` UTF-8 octet line folding).
   - Static DSNS & MIA Order No. 1417 (§§2.11, 2.14, 5.7) + MIA Order No. 67 (27.01.2026) safety memo (portable gas canisters, generators, & fuel).
   - Additional implemented Green Zone modules in `§5.1–§5.11`: generator fuel & E10 conservation, abstract 24h schedule planner, non-medical FIFO food stock, FDA/USDA `4/24/48` fridge/freezer timer, room cooling + ISO 13788 dew-point mold check, hydroaccumulator usable volume, 5-min power-return timer, and lazy **OSBB Hub** (`calcOsbbShare`, `calcOsbbGenCost`, `estimateOsbbBackupNeeds`, `validateOsbbGeneratorSite`).
4. **Evergreen Magazine Blog (`v1.0 → v5.3.2`, `src/content/guides/{uk,ru,en}/`, `src/core/blog/categories.ts`)**:
   - **30 slugs × 3 locales = `90` `0 KB JS` article HTML pages + `90` clean `.md` mirrors** (`max-w-3xl` readable measure, light-themed `/guides-svg/*.svg` diagrams placed below prose, visible `lastReviewed` date, 3 same-cluster related links, `JSON-LD` `@graph` with `Article`, `BreadcrumbList`, `FAQPage`, and `citation`).
   - **Magazine Index `/[lang]/guides/`:** Featured article + 2-column grid + sticky sidebar (`6` latest guides) + passive `<= 4 KB` same-origin `/guides-search.js` offline search (with `ё -> е` normalization and `<noscript>` fallback; `0` `?q=` URL queries, `0` React), **`21` static category pages** (`/[lang]/guides/category/[cluster]/`, `7` clusters × `3` locales, `0 KB JS`), and **`6` static pagination pages** (`/[lang]/guides/page/[2,3]/`, `0 KB JS`, `12` items per page). Zero guide count badges anywhere in nav/UI.
   - Standalone A4 duplex print guide `/[lang]/print-pack/` (`0 KB JS`, `WebPage` `JSON-LD`) + `#preset=...` calculator deep links (`history.replaceState` cleanup, `10s` Undo toast, `#preset=room-cooling` auto-open).

### 1.2 Permanent Non-Goals & Red Zone Exclusions (Even After `v5.2`)
- **220 g collet gas canister burn-rate calculators inside apartments** (UI shows ONLY the static DSNS / MIA Order No. 1417 §2.11 safety memo).
- **Medication lists, dosages, or thermolabile drug timers** (`Non-MDSW` boundary; FIFO tracker handles food/technical items only).
- **Any Red Zone item (`docs/COMPLIANCE.md`):** outage/shelter maps, city/address/queue/substation inputs, geolocation, 230 V panel wiring schematics, brand recommendations, monetization/donations, or external network egress.

---

## 2. Global Calculation & Presentation Rules

1. **Pure Deterministic Core (`src/core/`)**:
   - Zero imports from React, Astro, DOM APIs, `window`, `localStorage`, or non-deterministic time (`Date.now()`, `new Date()`).
   - Current date/timestamp is ALWAYS passed explicitly as an ISO string parameter (`currentDateIso`, `dtstampUtc`).
2. **Floating-Point Precision**:
   - All intermediate calculations execute in full IEEE-754 double precision (`number`).
   - Rounding is applied ONLY at presentation/formatting boundaries (`roundTo(x, decimals)` helper) and in explicit unit assertions.
   - Division-by-zero and invalid/negative/NaN inputs are guarded cleanly (returning `null` or `0` per contract, never `NaN` or `Infinity`).
3. **Neutral Non-Prescriptive Language**:
   - Every result is framed as an approximate range («орієнтовний діапазон», «за введеними параметрами»).
   - Every calculation card includes a collapsible `<details>` disclosure («Як це пораховано») displaying the exact formula, substituted inputs, and coefficients.
4. **Mode / Variant Tabs & Deviation Badge**:
   - Each configurable tab group (`Базовий | Суворий | Власні коефіцієнти`, `Точні коеф. КМУ | Таблиця постачальника | Власні ставки`, `Питна | +Приготування | Повна норма НС`) displays an active deviation badge when non-default/custom values are set and provides a 1-click reset button («Скинути до стандартних»).

---

## 3. Mathematical Specification — Module A (`src/core/energy/`)

### 3.1 Battery Chemistry Reference Constants

| Chemistry | Default `DoD` | Default `SoH` | `C_max` (charge rate) | `f_taper` (CC/CV taper) | Cold Charge Lock (`<= 0 °C`) | Off-Season Target `SoC` | Off-Season Min `SoC` | Self-Discharge (`%/mo`) |
|---|---:|---:|---:|---:|---|---:|---:|---:|
| `LiFePO4` | `0.90` | `0.95` | `0.50 C` | `0.95` | Yes (unless `hasSelfHeating`) | `55%` (`50–60%`) | `20%` | `2.5` |
| `NMC` | `0.85` | `0.90` | `0.50 C` | `0.85` | Yes (unless `hasSelfHeating`) | `55%` (`50–60%`) | `20%` | `2.5` |
| `AGM` | `0.50` | `0.95` | `0.20 C` | `0.65` | No (warning `< 0 °C`) | `100%` | `85%` | `5.0` |

### 3.2 Piecewise-Linear Temperature Coefficient `kT(chemistry, tempC)`

Clamped outside `[-20, +20] °C` (`kT = kT(-20)` for `tempC < -20`; `kT = 1.00` for `tempC >= 20`). Linear interpolation between consecutive breakpoints `(t0, k0)` and `(t1, k1)`:

$$k_T(T) = k_0 + (k_1 - k_0) \cdot \frac{T - t_0}{t_1 - t_0}$$

| Temperature `T (°C)` | `LiFePO4` | `NMC` | `AGM` |
|---:|---:|---:|---:|
| `-20` | `0.50` | `0.55` | `0.50` |
| `-10` | `0.65` | `0.70` | `0.65` |
| `0` | `0.80` | `0.84` | `0.78` |
| `+10` | `0.92` | `0.94` | `0.90` |
| `>= +20` | `1.00` | `1.00` | `1.00` |

- **Thermal Warning:** If `tempC > 35`, emit advisory warning (`HIGH_TEMP_AGING`).
- **AGM Freeze Warning:** If `chemistry === 'AGM'` and `tempC <= 0`, emit advisory warning (`agmFreezeWarning` — discharged AGM electrolyte freezes around `-7…-10 °C`).
- **Cold Charge Lockout:**
  $$\text{chargeBlocked} = (\text{chemistry} \in \{\text{LiFePO4}, \text{NMC}\}) \land (T \le 0) \land (\neg \text{hasSelfHeating})$$
- **LiFePO4 Cold Charge Caution (`+1…+5 °C` `0.1C` / `+1…+10 °C` soft warning):**
  $$\text{coldChargeCaution} = (\text{chemistry} = \text{LiFePO4}) \land (0 < T \le 5) \land (\neg \text{hasSelfHeating})$$
  $$\text{coldChargeSoftWarning} = (\text{chemistry} = \text{LiFePO4}) \land (5 < T \le 10) \land (\neg \text{hasSelfHeating})$$
  - When `coldChargeCaution` is active, strict/lower-bound charge rate is capped at `0.1 C` (and baseline at `<= 0.25 C` / `0.5 * C_max`).

### 3.3 Usable Station / Battery Energy (`calculateUsableEnergyWh`)

$$E_{\text{usable}} = E_{\text{nom}} \cdot \text{DoD} \cdot \text{SoH} \cdot k_T(\text{chemistry}, T)$$

Where:
- `E_nom` (`capacityWh` > 0): nameplate capacity in Wh (or `Ah * nominalVoltageV`).
- `DoD` clamped `[0.10, 1.00]`, `SoH` clamped `[0.50, 1.00]`.

### 3.4 Powerbank Conversion (`calculatePowerbankWh`)

$$E_{\text{nom, pb}} = \frac{\text{mAh} \cdot V_{\text{cell}}}{1000}$$
$$E_{\text{realistic, pb}} = E_{\text{nom, pb}} \cdot \eta_{\text{pb}} \cdot \text{SoH} \cdot k_T(\text{NMC}, T)$$

Default `V_cell = 3.7 V` (editable `3.2–3.85 V`), default `η_pb = 0.82`, default `SoH = 0.90`.
Conservative powerbank energy applies DC conservative shifts:
- `η_pb,cons = max(0.75, η_pb - 0.05)`
- `SoH_cons = max(0.70, SoH - 0.05)`
- `E_conservative, pb = E_nom, pb * η_pb,cons * SoH_cons * kT(NMC, T)`

### 3.5 Autonomy Simulator: `230V AC` vs `12V DC` (`calculateAutonomy`)

Always returns a pair `{ conservativeHours, realisticHours }` for both AC and DC, plus DC gain percentage.

#### Conservative Coefficient Shifts (applied to derive the conservative bound)
- `acEff_cons = max(0.65, acEff - 0.06)`
- `dcEff_cons = max(0.75, dcEff - 0.05)`
- `idleW_cons = idleW * 1.20`
- `soh_cons = max(0.70, soh - 0.05)`
- `E_usable,cons = E_nom * DoD * soh_cons * kT(chemistry, T)`

#### Three User Mode Tabs (applies to the baseline coefficients)
1. **`basic` (`Базовий`)**: standard station defaults (`acEff = 0.85`, `dcEff = 0.93`, `idleW = 15`, `soh = chemistry default`, `DoD = chemistry default`). Shows `[conservative — realistic]` range using default shifts above.
2. **`strict` (`Суворий`)**: shifts the baseline itself conservatively (`acEff - 0.06`, `dcEff - 0.05`, `idleW * 1.20`, `soh - 0.05`, same lower clamps) — e.g. cold stairwell / aged unit / cheap inverter — and computes conservative bound with an additional half-step margin (`acEff - 0.03` min `0.65`, `dcEff - 0.03` min `0.75`, `idleW * 1.10`, `soh - 0.03` min `0.70`) so both bounds remain ordered (`conservative <= realistic`).
3. **`custom` (`Власні коефіцієнти`)**: user edits `acEff`, `dcEff`, `idleW`, `soh`, `DoD` directly; conservative bound uses the standard shifts above relative to user inputs.

#### Runtime Formulas (`loadW > 0`; if `loadW <= 0`, returns `null`)
- **AC path** (inverter idle + converted load):
  $$P_{\text{batt, AC}} = P_{\text{idle}} + \frac{P_{\text{load}}}{\eta_{\text{AC}}}, \quad t_{\text{AC, lin}} = \frac{E_{\text{usable}}}{P_{\text{batt, AC}}}$$
- **DC path** (direct regulated DC output, configurable `dcIdleW >= 0`, default `4 W` for portable stations `>= 200 Wh` or `0 W` for mini-UPS/powerbanks):
  $$P_{\text{batt, DC}} = P_{\text{idle, DC}} + \frac{P_{\text{load}}}{\eta_{\text{DC}}}, \quad t_{\text{DC, lin}} = \frac{E_{\text{usable}}}{P_{\text{batt, DC}}}$$
- **Combined AC + DC path** (simultaneous AC + DC draw from the same battery when `acLoadW > 0` and `dcLoadW > 0`):
  $$P_{\text{batt, comb}} = P_{\text{idle, AC}} + \frac{P_{\text{load, AC}}}{\eta_{\text{AC}}} + P_{\text{idle, DC}} + \frac{P_{\text{load, DC}}}{\eta_{\text{DC}}}, \quad t_{\text{comb, lin}} = \frac{E_{\text{usable}}}{P_{\text{batt, comb}}}$$
  (When only one channel is active, `combined` equals that active channel.)
- **AGM Peukert Correction (`chemistry === 'AGM'`):**
  With `C20` reference draw $P_{20} = \text{capacityWh} / 20$ and Peukert exponent $n \in [1.05, 1.35]$ (default `1.20`):
  $$k_{\text{peukert}} = \min\!\left(1.0,\; \left(\frac{P_{20}}{P_{\text{batt}}}\right)^{n - 1}\right), \quad t = t_{\text{lin}} \cdot k_{\text{peukert}}$$
  For `LiFePO4` and `NMC`, $k_{\text{peukert}} = 1.0$.
- **DC Advantage Percentage** (strictly equal-load comparison for `dcLoadW` routed via AC vs direct 12V DC, computed on unrounded realistic hours):
  $$P_{\text{batt, AC-for-DC}} = P_{\text{idle, AC}} + \frac{P_{\text{load, DC}}}{\eta_{\text{AC}}}, \quad \Delta_{\text{DC vs AC}}\% = \frac{t_{\text{DC, real}} - t_{\text{AC-for-DC, real}}}{t_{\text{AC-for-DC, real}}} \times 100$$

### 3.6 Inverter Continuous & Startup Surge Check (`checkInverterLoad`)

Given inverter limits `(ratedContinuousW, ratedSurgeW)` and active AC loads `L_i = { watts, surgeMultiplier }`:
- **No duty-cycle averaging** is ever applied to inverter power checks.
- **Continuous load**:
  $$P_{\text{cont}} = \sum_i P_i$$
- **Worst-case single startup surge** (all active loads running simultaneously while the single device with the largest startup increment starts):
  $$P_{\text{surge, worst}} = P_{\text{cont}} + \max_i \left( P_i \cdot \max(0, m_i - 1) \right)$$
  (If load list is empty, `P_cont = 0`, `P_surge,worst = 0`.)
- Statuses:
  - `continuousOk = P_cont <= ratedContinuousW`
  - `surgeOk = P_surge,worst <= ratedSurgeW`
  - Utilization percentages: `contPct = ratedContinuousW > 0 ? (P_cont / ratedContinuousW) * 100 : null`, `surgePct = ratedSurgeW > 0 ? (P_surge,worst / ratedSurgeW) * 100 : null`.

### 3.7 Energy Recovery Balance (`ERB%`) & `survivableOutages` (`calculateErb`)

Inputs: `capacityWh`, `usableWh` (already incorporating `DoD`, `SoH`, `kT`), `chemistry`, `tempC`, `hasSelfHeating`, `offHours`, `onHours`, `avgBatteryDrawW`, charger spec `{ mode: 'ac', acChargeW, chargeEff } | { mode: 'dc', dcChargeW }`.

1. **Outage Consumption**:
   $$E_{\text{off}} = P_{\text{draw}} \cdot t_{\text{off}}$$
2. **Cold Charge Lockout**:
   If `chargeBlocked === true`:
   - `effectiveChargeW = 0`, `energyChargedWh = 0`, `recoveryRatio = 0`, `erbPct = 0`.
   - `survivableOutages = E_off > 0 ? Math.floor(E_usable / E_off) : null`.
3. **Normal Charge Recovery** (`!chargeBlocked`):
   - `batterySideChargeW = mode === 'ac' ? acChargeW * chargeEff : dcChargeW`
   - `cMaxRateEff = coldChargeCaution ? C_max(chemistry) * 0.5 : C_max(chemistry)`
   - `cMaxChargeW = capacityWh * cMaxRateEff`
   - `effectiveChargeW = Math.min(batterySideChargeW, cMaxChargeW)`
   - `energyChargedWh = effectiveChargeW * t_on * f_taper(chemistry)`
   - `fullChargeHours = effectiveChargeW > 0 ? usableWh / (effectiveChargeW * f_taper(chemistry)) : null`
   - If `E_off <= 0`: `recoveryRatio = null`, `erbPct = 100`, `survivableOutages = null`.
   - Else:
     $$\text{recoveryRatio} = \frac{E_{\text{chg}}}{E_{\text{off}}}, \quad \text{ERB}\% = \min(100,\; \text{recoveryRatio} \times 100)$$
     - If `E_off > E_usable`: `survivableOutages = 0`
     - Else if `E_chg >= E_off`: `survivableOutages = null` *(sustainable indefinitely)*
     - Else (`deficit = E_off - E_chg > 0`):
       $$\text{survivableOutages} = 1 + \left\lfloor \frac{E_{\text{usable}} - E_{\text{off}}}{E_{\text{off}} - E_{\text{chg}}} \right\rfloor$$

### 3.8 Cable Compatibility Wizard (`checkCableCompatibility`)

Inputs:
- `sourceType`: `'usb_a_boost' | 'usb_c_pd' | 'dc_direct'`
- `targetVoltageV`: `9 | 12` (or custom `5–24 V`)
- `deviceRequiredA`: required current (A)
- USB-A boost params: `usbAInputV` (default `5`), `usbAMaxA` (default `2.1`), `boostEff` (default `0.85`)
- USB-C PD params: `supports12vPdo` (`boolean`), `ppsMaxV` (`number | null`, e.g. `11`), `pdMaxW` (`number`), `isMultiPort` (`boolean`)
- Mechanical / electrical params: `cablePlug` (`'5.5x2.1' | '5.5x2.5'`), `devicePlug` (`'5.5x2.1' | '5.5x2.5'`), `cablePolarity` (`'center_positive' | 'center_negative'`), `devicePolarity` (`'center_positive' | 'center_negative'`)

Calculations & Diagnostic Codes:
1. **USB-A Boost Output Limits** (when `sourceType === 'usb_a_boost'`):
   $$P_{\text{max}} = V_{\text{in}} \cdot I_{\text{in, max}} \cdot \eta_{\text{boost}}, \quad I_{\text{max}} = \frac{P_{\text{max}}}{V_{\text{target}}}$$
   - If `deviceRequiredA > I_max`: emit error code **`USB_A_BOOST_OVERCURRENT`** (`severity: 'error'`, forces status `'INCOMPATIBLE'`).
2. **USB-C PD 12V PDO & PPS Ceiling** (when `sourceType === 'usb_c_pd'` and `targetVoltageV === 12`):
   - If `!supports12vPdo`: emit error code **`PD_NO_12V_PDO`** (`severity: 'error'`, forces status `'INCOMPATIBLE'`), with metadata `ppsCappedAt11V: ppsMaxV !== null && ppsMaxV < 12` (explaining that 12V PDO is optional in USB-PD 3.0 and PPS 3.3–11V stops at 11V, causing fallback to 9V or failure).
   - If `pdMaxW < targetVoltageV * deviceRequiredA`: emit **`PD_INSUFFICIENT_POWER`** (`severity: 'error'`, forces `'INCOMPATIBLE'`).
3. **Multi-Port Renegotiation Reboot**:
   - If `isMultiPort`: emit **`MULTIPORT_REBOOT_RISK`** (`severity: 'warning'`).
4. **Low-Load Auto-Shutoff**:
   - If `targetVoltageV * deviceRequiredA < 3.0` and `sourceType !== 'dc_direct'`: emit **`LOW_LOAD_AUTO_SHUTOFF`** (`severity: 'warning'`).
5. **Barrel Plug Geometry**:
   - If `cablePlug !== devicePlug`: emit **`BARREL_PLUG_MISMATCH`** (`severity: 'error'`, forces `'INCOMPATIBLE'`).
6. **Polarity Safety**:
   - If `cablePolarity !== devicePolarity`: emit **`REVERSE_POLARITY_DANGER`** (`severity: 'critical'`, forces `'INCOMPATIBLE'`).
7. **Overall Status**:
   - `'INCOMPATIBLE'` if any issue has severity `'error'` or `'critical'`.
   - `'WARNING'` if no `'error'`/`'critical'` issues, at least one `'warning'`.
   - `'COMPATIBLE'` if zero issues.
8. **Mandatory Multimeter Flag**:
   - Always returns `multimeterCheckRequired: true` (verify open-circuit `DCV` voltage & center-pin polarity before plugging into router/ONU).

### 3.9 Gas Boiler Reference Checklist (Non-Prescriptive)
Static structured checklist in Module A (informational only, zero wiring schematics):
1. Pure sine wave output requirement (modified sine wave causes circulation pump humming/overheating).
2. Isolated neutral vs ionization flame-sensor sensitivity (explicitly states NEVER to perform DIY neutral-ground jumpering / «занулення»; consult a certified electrician / boiler service technician).
3. Continuous + startup surge verification via Section 3.6.
4. Permanent DSNS red safety warning banner immediately adjacent to the checklist.

---

## 4. Mathematical Specification — Module B (`src/core/tariffs/`)

### 4.1 Tariff Constants & Expiration (CMU Resolution No. 1245 of 07.10.2026)

- `TARIFF_EFFECTIVE_FROM = '2026-10-07'`
- `TARIFF_VALID_UNTIL = '2027-04-30'`
- `HEATING_SEASON_START = { month: 10, day: 1 }` (`01.10`)
- `HEATING_SEASON_END = { month: 4, day: 30 }` (`30.04`)
- `HEATING_PREF_LIMIT_KWH = 2000`
- Expiration predicate:
  $$\text{isTariffExpired}(\text{isoDate}) \iff \text{isoDate} > \text{'2027-04-30'}$$

#### Rate Tables by Rounding Mode (`roundingMode`)

| Tier / Zone | `kmu_exact` (UAH/kWh) | `supplier_rounded` (UAH/kWh) | `custom` |
|---|---:|---:|---|
| Base 1-zone (`1.0`) | `4.32` | `4.32` | user-defined |
| Base 2-zone Day (`1.0`) / Night (`0.5`) | `4.32` / `2.16` | `4.32` / `2.16` | user-defined |
| Base 3-zone Peak (`1.5`) / Half-Peak (`1.0`) / Night (`0.4`) | `6.48` / `4.32` / `1.728` | `6.48` / `4.32` / `1.73` | user-defined |
| Electric Heating Pref (`<= 2000 kWh`) 1-zone | `2.64` | `2.64` | user-defined |
| Electric Heating Pref 2-zone Day / Night | `2.64` / `1.32` | `2.64` / `1.32` | user-defined |
| Electric Heating Pref 3-zone Peak / Half-Peak / Night | `3.96` / `2.64` / `1.056` | `3.96` / `2.64` / `1.05` | user-defined |

### 4.2 Proportional Allocation for Winter Electric Heating (`calculateTariffBills`)

Given total monthly consumption `K_total = sum(K_z)` across zones `z`:
- If `!hasElectricHeating || !isHeatingSeason || K_total <= 0`:
  - `prefRatio = 0`, `baseRatio = 1`.
- Else:
  $$\text{prefRatio} = \min\!\left(1,\; \frac{2000}{K_{\text{total}}}\right), \quad \text{baseRatio} = 1 - \text{prefRatio}$$
- Cost for each zone `z`:
  $$\text{Cost}_z = K_z \cdot \left(\text{prefRatio} \cdot R_{\text{pref}, z} + \text{baseRatio} \cdot R_{\text{base}, z}\right)$$
- Total bill for a meter plan:
  $$\text{Bill} = \sum_z \text{Cost}_z$$

### 4.3 Analytical 3-Zone vs 2-Zone Criterion

For exact KMU coefficients (`1.5 / 1.0 / 0.4` vs `1.0 / 0.5`), letting `P` = peak kWh, `H` = half-peak kWh, `N` = night kWh (and 2-zone day = `P + H`, night = `N`):
$$\text{Bill}_{2\text{z}} - \text{Bill}_{3\text{z}} = R_{\text{eff}} \cdot (0.1 N - 0.5 P) = 0.1 \cdot R_{\text{eff}} \cdot (N - 5 P)$$
- 3-zone is strictly cheaper than 2-zone if and only if **`N > 5 × P`** (assuming exact KMU coefficients and `R_eff > 0`).
- Break-even night threshold: `breakEvenNightKwh = 5 * P`.
- Note: Under `supplier_rounded` (`1.73` / `1.05`) or `custom` rates, the exact calculated bill comparison `bill3Zone < bill2Zone` is reported alongside the analytical `N > 5P` benchmark.

### 4.4 2-Zone Meter Payback (`calculateMeterPayback`)

Inputs: `monthlySavingUah` (`Bill_1z - Bill_2z`), `meterCostUah`, `veteranDiscountUah` (default `0`, capped so `effectiveCostUah = Math.max(0, meterCostUah - veteranDiscountUah)`).
- Editable reference presets (strictly informational, neutral):
  - Investment program (OSR queue): `0 UAH`
  - Parameterization of compatible existing meter: `0 UAH` (DTEK first parameterization) / editable `300–600 UAH` (other OSRs; `600 UAH` default placeholder)
  - DTEK turnkey reference: `3999 UAH` (1-phase) / `6999 UAH` (3-phase), optional veteran discount up to `1200 UAH` (program expiry flag `VETERAN_DISCOUNT_VALID_UNTIL = '2026-12-31'`)
  - YASNO («Розумний Watt») turnkey reference: `5299 UAH` (1-ph «Оптимальний»), `8499 UAH` (3-ph «Експерт»), `8999 UAH` (1-ph GSM Plus — automatic meter reading via GSM, incompatible with ASKOE), `14099 UAH` (3-ph GSM Plus — GSM, incompatible with ASKOE)
- Formula:
  - If `monthlySavingUah <= 0`: `paybackMonths = null` *(no positive savings -> never pays back)*.
  - Else if `effectiveCostUah <= 0`: `paybackMonths = 0`.
  - Else: `paybackMonths = effectiveCostUah / monthlySavingUah`.

### 4.5 Synergy A+B: Tariff Arbitrage vs Blackout Night Recharge (`calculateStationTariffSynergy`)

Inputs: `stationPriceUah`, `capacityWh`, `ratedCycles`, `dod`, `avgSoh`, `chargeEff`, `inverterEff`, `dayRateUah` (default `4.32`), `nightRateUah` (default `2.16`).

1. **Round-Trip AC Efficiency**:
   $$\eta_{\text{RT}} = \eta_{\text{chg}} \cdot \eta_{\text{inv}}$$
2. **Lifetime AC Energy Delivered (kWh)**:
   $$E_{\text{life, AC}} = \frac{\text{capacityWh}}{1000} \cdot N_{\text{cycles}} \cdot \text{DoD} \cdot \overline{\text{SoH}} \cdot \eta_{\text{inv}}$$
3. **Battery Cycle Degradation Cost per 1 kWh AC Delivered**:
   $$C_{\text{deg}} = \frac{\text{stationPriceUah}}{E_{\text{life, AC}}}$$
4. **Gross Tariff Arbitrage Gain per 1 kWh AC Delivered**:
   $$G_{\text{arb}} = R_{\text{day}} - \frac{R_{\text{night}}}{\eta_{\text{RT}}}$$
5. **Net Tariff Arbitrage Result per 1 kWh AC Delivered**:
   $$N_{\text{arb}} = G_{\text{arb}} - C_{\text{deg}}$$
   *(Normally strongly negative — demonstrates why buying/cycling a portable station solely for day/night tariff arbitrage is financially unprofitable.)*
6. **Night Recharge Saving for an Already-Discharged Blackout Station (per 1 kWh of stored battery capacity restored)**:
   $$S_{\text{night}} = \frac{R_{\text{day}} - R_{\text{night}}}{\eta_{\text{chg}}}$$
   *(Degradation is already sunk due to the blackout; recharging at night saves strictly positive UAH per restored battery kWh.)*

---

## 5. Mathematical Specification — Module C (`src/core/resources/`)

### 5.1 Off-Season Battery Storage Planner (`calculateBatteryStoragePlan`)

Auto-linked to Module A battery chemistry (`LiFePO4 | NMC | AGM`):
- `LiFePO4` / `NMC`:
  - `targetSocRangePct = [50, 60]`, default `startSocPct = 55`
  - `minSafeSocPct = 20`, `tempRangeC = [10, 25]`
  - Default `selfDischargePctPerMonth = 2.5`
  - `needsBmsCalibrationMemo = (chemistry === 'LiFePO4')`
- `AGM`:
  - `targetSocRangePct = [100, 100]`, default `startSocPct = 100`
  - `minSafeSocPct = 85` (sulfation threshold), `tempRangeC = [10, 25]`
  - Default `selfDischargePctPerMonth = 5.0`
  - `needsBmsCalibrationMemo = false`
- Check interval (months):
  $$\text{checkIntervalMonths} = \max\!\left(1,\; \min\!\left(3,\; \left\lfloor \frac{\text{startSocPct} - \text{minSafeSocPct}}{\text{selfDischargePctPerMonth}} \right\rfloor\right)\right)$$
  (If `selfDischargePctPerMonth <= 0`, defaults to `3` months.)
- Projected SoC at check date:
  $$\text{projectedSocPct} = \max\!\left(0,\; \text{startSocPct} - \text{selfDischargePctPerMonth} \cdot \text{checkIntervalMonths}\right)$$
- Next check ISO date: pure calendar month addition `addCalendarMonthsIso(startDateIso, checkIntervalMonths)` (clamps day to target month's last day, e.g. `2026-11-25 + 3m -> 2027-02-25`).

### 5.2 Water Reserve Calculator (`calculateWaterReserve`)

#### Presets (Liters per person per day, before heatwave multiplier)

| Category | `kmu_261` (CMU No. 261 of 25.02.2026) | `household_min` (Default — Editable Household Min) |
|---|---:|---:|
| Drinking — Adult | `2.5 L` | `3.0 L` |
| Drinking — Child (1–14) / Nursing Mother | `5.0 L` | `3.5 L` |
| Cooking & Washing (per person) | `7.5 L` | `2.0 L` |
| Hygiene & Sanitation (per person) | `21.0 L` | `6.0 L` |

- `totalPeople = adults + childrenAndNursing`
- `heatMultiplier = ambientTempC >= 30 ? 2 : 1` (applies **strictly to base adult drinking water**, NOT to the already elevated child/nursing norm or cooking/hygiene norms)
- Daily demands:
  - `drinkingDailyL = (adults * norm.adultDrinking * heatMultiplier) + (childrenAndNursing * norm.childNursingDrinking)`
  - `cookingDailyL = totalPeople * norm.cookingPerPerson`
  - `hygieneDailyL = totalPeople * norm.hygienePerPerson`
  - `drinkingAndCookingDailyL = drinkingDailyL + cookingDailyL`
  - `fullEmergencyDailyL = drinkingDailyL + cookingDailyL + hygieneDailyL`
- 3 Display Tabs:
  - `drinking` (`Питна`) -> active daily rate = `drinkingDailyL`
  - `drinking_cooking` (`+Приготування`) -> active daily rate = `drinkingAndCookingDailyL`
  - `full_emergency` (`Повна норма НС`) -> active daily rate = `fullEmergencyDailyL`
- **24-Hour Sanitary Barrier (Держпродспоживслужба)**:
  - `tapWaterExpired24h = tapDrinkingL > 0 && tapWaterAgeHours > 24` (Wait: even if `tapDrinkingL === 0`, if `tapWaterAgeHours > 24`, report `tapWaterExpired24h = true` when user tracks poured water age > 24 h! Specifically: `tapWaterExpired24h = tapWaterAgeHours > 24`.)
  - `safeDrinkingStockL = sealedBottledL + (tapWaterExpired24h ? 0 : tapDrinkingL)`
  - `effectiveTechnicalStockL = technicalWaterL + (tapWaterExpired24h ? tapDrinkingL : 0)`
  - `drinkingDays = drinkingDailyL > 0 ? safeDrinkingStockL / drinkingDailyL : null`
  - `totalReserveDays` (for active tab):
    - `drinking`: `drinkingDays`
    - `drinking_cooking`: `drinkingAndCookingDailyL > 0 ? safeDrinkingStockL / drinkingAndCookingDailyL : null`
    - `full_emergency`: `fullEmergencyDailyL > 0 ? (safeDrinkingStockL + effectiveTechnicalStockL) / fullEmergencyDailyL : null`

### 5.3 Three-Contour Bottleneck Strip (`calculateBottleneck`)

Inputs: `{ electricityHours: number | null, connectivityHours: number | null, waterDrinkingDays: number | null }`.
- Normalize all non-null values to hours:
  - `electricity` -> `electricityHours`
  - `connectivity` -> `connectivityHours`
  - `water` -> `waterDrinkingDays * 24`
- Select the contour with the strictly smallest hour value.
- Tie-breaking order (safety priority): `'water'`, then `'electricity'`, then `'connectivity'`.
- Returns `{ bottleneck: 'electricity' | 'connectivity' | 'water' | null, limitingHours: number | null, contours }`.

### 5.4 RFC 5545 `.ics` Calendar Generator (`generateIcsCalendar`)

Inputs: `{ events: IcsEventInput[], dtstampUtc: string }` where each event has `{ stableKey: string, startDateIso: string, summary: string, description: string, alarmTrigger?: string }`.
- Mandatory rules:
  1. Line endings: strictly `\r\n` (CRLF), ending with `\r\n`.
  2. Deterministic UID: `UID:energokompas-${sanitizeStableKey(stableKey)}@local` (no random values).
  3. Text escaping (RFC 5545 §3.3.11): `\` -> `\\`, `;` -> `\;`, `,` -> `\,`, `\r\n` or `\n` -> `\n`.
  4. UTF-8 Octet Line Folding (RFC 5545 §3.1):
     - Measure byte lengths via `TextEncoder`.
     - Iterate over Unicode code points (`for (const ch of line)`), never splitting multi-byte UTF-8 sequences (Cyrillic/emoji).
     - First line segment `<= 75` UTF-8 bytes; each continuation line prefixed by `' '` (0x20) and total line length `<= 75` UTF-8 bytes (`1 + <= 74`).
  5. All-day event format (`DTSTART;VALUE=DATE:YYYYMMDD`, `DTEND;VALUE=DATE:YYYYMMDD` next day) + `VALARM` display trigger (`-P1D` default).

### 5.5 Green Zone `v2.0` Modules (`src/core/v2/`)

1. **E10 Fuel Rotation & Generator Engine-Hours (`calculateFuelAndGeneratorPlan`):**
   - `fuelType`: `'E10'` (`90` days max storage, Law No. 4777-IX mandatory from 01.07.2026) | `'E0_A98'` (`180` days) | `'DIESEL'` (`180` days).
   - Pure calendar ISO addition `rotateByDateIso`, `daysUntilRotation` (`<= 0` -> `rotationDue: true`).
   - Generator maintenance: `hoursSinceOilChange = max(0, engineHoursTotal - lastOilChangeHours)`, `hoursUntilOilChange = oilIntervalHours - hoursSinceOilChange` (`<= 0` -> `oilChangeDue: true`).
2. **Abstract 24-Hour Outage Energy Planner (`calculate24hAbstractPlan`):**
   - Simulates 24 abstract hour slots `0..23` (`offSlots[h] === true` -> outage, `false` -> grid available). Zero cities, addresses, dates, or queue numbers.
   - Starts at `startSocPct` of `usableWh`, subtracts `offLoadDrawW` during off slots (clamped `>= 0`), adds `chargePerHourWh` during on slots (clamped `<= usableWh`).
   - Outputs `{ totalOffHours, totalOnHours, minSocPct, endSocPct, deficitSlotsCount, slotSocPct }`.
3. **Generic FIFO Stock Expiry Tracker (`evaluateFifoStock`):**
   - Accepts free-form user items `{ id, label, quantity, expiryDateIso }` (zero preset medication lists or dosages; explicit non-medication disclaimer).
   - Sorts by `expiryDateIso` ascending, calculates `daysRemaining` vs `todayIso`: `< 0` (`'EXPIRED'`), `<= 30` (`'SOON'`), `> 30` (`'OK'`). Never advises consuming expired items.

### 5.6 Green Zone `v2.1B` Modules (`src/core/v2/`)

1. **Local Offline FDA/USDA Fridge Outage Timer (`evaluateFridgeOutage`):**
   - Deterministic evaluation from `elapsedHours >= 0`, `fridgeDoorOpened` (`boolean`), `freezerLoad`: `'full' | 'half'`, optional `above4CHours` (`number`, default `0`), and optional `ambientTempC` (`number`).
   - Reference thresholds (FDA/USDA):
     - Refrigerator compartment: `4 h` unopened (`1 h` if `ambientTempC > 32 °C` / `> 90 °F`, `ambientHotLimitApplied: true`). Status is `'SAFE'` if `elapsed <= fridgeLimitHours` and `!fridgeDoorOpened` and `above4CHours <= 2`; `'DISCARD_RISK'` if `elapsed > fridgeLimitHours` or `above4CHours > 2`.
     - Freezer compartment: `48 h` if `'full'`, `24 h` if `'half'`.
   - Explicitly excludes insulin and thermolabile medications (`insulinExcluded: true`).
2. **Winter Room Cooling Estimator (`estimateRoomCoolingHours`):**
   - Newtonian exponential cooling model (educational approximate range `±15–20%`, zero geo/address inputs):
     $$T_{\text{asymp}} = T_{\text{out}} + \min(6, \text{peopleCount} \cdot 1.5 \cdot (\text{cornerRoom} ? 0.80 : 1.0)), \quad \tau_{\text{eff}} = \tau \cdot (\text{cornerRoom} ? 0.80 : 1.0)$$
     $$T(t) = T_{\text{asymp}} + (T_{\text{in},0} - T_{\text{asymp}}) e^{-t / \tau_{\text{eff}}}$$
     $$t(T_{\text{target}}) = -\tau_{\text{eff}} \cdot \ln\!\left(\frac{T_{\text{target}} - T_{\text{asymp}}}{T_{\text{in},0} - T_{\text{asymp}}}\right)$$
   - Building envelope presets (`panel_uninsulated`: `τ = [10, 16] h`, `brick_standard`: `τ = [20, 30] h`, `modern_insulated`: `τ = [34, 52] h`), optional `peopleCount` (`0..10`, ~90 W/person internal metabolic heat) and `cornerRoom` (`boolean`).
   - Computes approximate time ranges to reach `+5 °C` (severe indoor chill) and `0 °C` (pipe-freeze risk), linked via `#preset=room-cooling` to `one-warm-room-frost-pipes`.
3. **Seasonal Portable Solar Panel Estimator (`estimatePortableSolarWh`):**
   - Latitude band `48–50° N` (Ukraine educational DC-only range, no mounting/roof wiring advice):
     - `ratedPanelW` (`W`), `sunHoursWindow` (default `5` h), `season`: `'winter'` (`0.15–0.30`), `'shoulder'` (`0.40–0.65`), `'summer'` (`0.65–0.85`), `cloudCover`: `'clear'` (`1.0`), `'partly_cloudy'` (`0.65`), `'overcast'` (`0.25`), `mpptEfficiency` (default `0.85`).
     - Returns `{ conservativeWh, realisticWh, avgSolarChargeW }` which can be optionally added into `calculateErb` during `onHours` / daytime recovery.

### 5.7 Green Zone `v2.3` Modules

1. **Cold-Weather Solar `Voc` Check (`calculateColdVocV` in `src/core/v2/`):**
   - $$V_{\text{oc,cold}} = V_{\text{oc,STC}} \cdot \left(1 + \frac{\alpha_{V_{\text{oc}}}}{100} \cdot (T_{\text{min}} - 25)\right)$$
   - Default conservative temperature coefficient $\alpha_{V_{\text{oc}}} = -0.35\text{ \%/°C}$ (clamped `[-1.0, 0]`). Returns `{ vocColdV, exceedsMppt }` (`vocColdV > mpptMaxV`).
2. **Generator Fuel & MIA No. 67 Group Storage Estimator (`estimateGeneratorFuel` in `src/core/resources/`):**
   - Inputs: `ratedKw`, `loadPct` (`25 | 50 | 75`), `fuelPriceUahPerL`, `tankLiters`, `groupTotalLiters`.
   - Specific consumption: `0.62 L/kWh` (`25%`), `0.48 L/kWh` (`50%`), `0.42 L/kWh` (`75%`), with idle floor `0.30 L/h` when `ratedKw > 0`.
   - Outputs `{ loadKw, litersPerHour, hoursPerTank, uahPerHour, uahPerKwh, exceedsGroup100L, exceedsGarage40L }`: `exceedsGroup100L` (`groupTotalLiters > 100`, MIA Order No. 67 of 27.01.2026) and `exceedsGarage40L` (`groupTotalLiters > 40`, MIA Order No. 1417).
3. **Water Reserve Pet & Container Breakdown (`calculateWaterReserve` in `src/core/resources/`):**
   - Optional `petsWeightKg?: number` adds `petsWeightKg * 0.05` L/day (`~50 mL/kg/day` non-veterinary reference) as `petDrinkingDailyL` into `drinkingDailyL`.
   - Container & weight breakdown on `safeDrinkingStockL`: `bottles6L = Math.ceil(safeDrinkingStockL / 6)`, `canisters20L = Math.ceil(safeDrinkingStockL / 20)`, `totalWeightKg = Math.round(safeDrinkingStockL)`.
4. **Numeric-Only Stateless `#s=` Snapshot Hash (`src/core/state/snapshot.ts`):**
   - Pure numeric tuple `#s=v2/<battWh>/<chemIdx>/<dod>/<soh>/<invEff>/<loadW>/<onH>/<offH>/<adults>/<children>/<tempC>/<presetIdx>/<uiModeIdx>/<fontScaleIdx>/<xponLoadW>/<dcIdleW>/<sealedBottledL>/<tapDrinkingL>/<electricStoveOnlyFlag>` (zero PII, zero strings, strict numeric clamping; `/` avoids messenger auto-link comma breaks, Markdown underscores, decimals, and negative numbers). `decodeSnapshotHash` keeps 100% backward compatibility with `#s=v1/...` and legacy comma-separated `#s=v1,...` hashes (12 or 14 fields), preserves an already running `tapWaterFilledAtMs` timer, and clears the URL hash immediately via `history.replaceState` on mount.

### 5.8 Green Zone `v2.4` Modules

1. **Tariff Electric-Heating Threshold Mode (`calculateTariffBills` in `src/core/tariffs/`):**
   - Optional `heatingThresholdMode?: 'marginal' | 'cliff'` (default `'marginal'` per CMU No. 37: first `2000 kWh` at `2.64`, excess at `4.32`; `'cliff'` applies `4.32` to the entire volume when `totalKwh > 2000` for supplier-table comparison).
2. **Hybrid Generator → Charging Station Cycle (`estimateHybridGenStationCycle` in `src/core/resources/`):**
   - Compares direct generator operation at low household load (`directLoadW`) vs bulk charging (`0-80%`, optimal `60-75%` generator load, `chargeEff`, `inverterEff`), AND separately models the full `0-100%` cycle accounting for charger power taper in the `80-100%` CV tail (`cvTaperFactor = 0.85` -> `full100CycleLitersPerKwh`, `full100CycleUahPerKwh`, `full100SavingPct`). Returns `{ directUahPerKwh, hybridUahPerKwh, savingPct, directLitersPerKwh, hybridLitersPerKwh, full100CycleLitersPerKwh, full100CycleUahPerKwh, full100SavingPct }`.
3. **USB-C PD / QC Powerbank Compatibility (`evaluatePowerbankPdCompatibility` in `src/core/energy/`):**
   - Evaluates `powerbankMah`, `maxPortW`, `supports20vPd`, `supports12vPdo` against laptop (`targetLaptopW`, e.g. `65 W` `20V/3.25A`) and router (`targetRouterW`, e.g. `12 W` `12V`) using `0.85` DC conversion efficiency. Returns `{ laptopCompatible, routerCompatible, usableWh, laptopRuntimeHours, routerRuntimeHours }`.
4. **HOA (OSBB) Rough Daily Backup Estimator (`estimateOsbbBackupNeeds` in `src/core/v2/`):**
   - Educational rough daily energy estimator (`kWh/day`, suggested battery `kWh` at `DoD 0.85`, `eff 0.88`) for heating pumps, water booster pumps (duty cycle), stairwell LED lighting, and hallway comms. Zero 230 V wiring diagrams, zero cable sizing, zero elevator automation.
5. **Unified `validUntil` Program Registry (`src/core/config/programs.ts`):**
   - Central registry for timed programs (`kmu_483_tariff`: `2027-04-30`, `dtek_veteran_discount`: `2026-12-31`, `svitlodim_2026_deadline`: `2026-12-29` per CMU No. 1612) with deterministic `isProgramExpired(id, todayIso)`.
   - KMU Resolution No. 37 of `17.01.2025` sets marginal electric heating calculation (`2.64` on first `2000 kWh`, `4.32` on excess). The 2-zone meter discount input (`0..meterCostUah`) remains editable as a universal discount/compensation field even after `2026-12-31`.

### 5.9 Green Zone `v2.5` OSBB Hub Modules (`src/core/v2/`)

1. **OSBB Apartment Share Calculator (`osbbShare.ts` / `calcOsbbShare`):**
   - Integer arithmetic in kopiyky (`1 UAH = 100 kop`) and hundredths of $\text{m}^2$ (`S_cent = Math.round(S_eff * 100)`).
   - Separate equipment (`equipUah`) and ancillary/installation (`ancillaryUah`) inputs: grant $G \le C_{\text{equip}}$ applies strictly to equipment (`ancillaryUah` is never reduced).
   - Reserve fund (Art. 21 Law on OSBB): `'additive'` (`Math.ceil(C_net * (1 + p))`) or exact `'grossup'` (`Math.ceil(C_net / (1 - p))`, `p` clamped `[0, 0.50]`, with `grossUpHighRisk = (reserveMode === 'grossup' && reservePctApplied > 25)`).
   - Primary basis `'area'` per **Art. 20 Law of Ukraine "On OSBB"**: total area of all apartments and non-residential premises in ownership (`residentialAreaM2 + commercialAreaM2`, excluding common areas MZK), optional commercial coefficient $k \in [0, 5]$ (`S_eff = S_res + k * S_com`). Secondary basis `'equal'` (per unit) with legal advisory.
   - Ceiling rounding (`Math.ceil` to `0.01 UAH/m²`, optional `1.00 UAH/m²`) guarantees zero shortfall (`collectedKop >= targetKop`, `surplusKop >= 0`).
2. **OSBB Generator 1-Hour Operating Cost Report (`osbbGeneratorCost.ts` / `calcOsbbGenCost`):**
   - Strictly framed as operating cost share for common property maintenance (protected against NKU Art. 133.4 non-profit risk; zero kWh tariff/sale wording).
   - Fuel input modes: `'total_liters'` or `'liters_per_hour'`.
   - Oil/maintenance modes: `'actual'` or `'accrual'` (`serviceCostUah / max(1, serviceIntervalH) * engineHours`).
   - Strict CAPEX isolation: `includeCapex: false` default (`capexKop === 0`); when `true`, isolated as informational-only line.
3. **Zero-Markdown, Zero-Emoji Viber/Telegram Formatters (`osbbFormatters.ts`):**
   - Plain-text templates (`uk / ru / en`) strictly banning Markdown formatting (`*`, `_`, `~`, `` ` ``), decorative emojis, and long dashes, using `≈` (`\u2248`) instead of `~`, tabular key-value line length `<= 32` chars, `[!]` disclaimer prefix in a single flowing paragraph, and `\u00A0` before units.
4. **Hard Anti-Requirements (Red Zone Guardrails):**
   - Zero free-text inputs (`<input type="text">`, `<textarea>`), zero PII (names, addresses, apartment numbers), zero IBAN/EDRPOU/payment QR codes, zero city selectors.

### 5.10 Green Zone `v3.1` & `v3.1.1` Modules (`src/core/resources/` & `src/core/state/`)

1. **Local 24-Hour Poured-Water Timer (`evaluateTapWaterTimer` in `src/core/resources/waterTimer.ts`):**
   - Pure function receiving `{ filledAtMs: number | null, nowMs: number }` (zero `Date.now()` inside `src/core/`).
   - When `filledAtMs === null` or `!Number.isFinite(filledAtMs)`: `{ active: false, elapsedHours: 0, remainingHours: 24, status: 'idle' }`.
   - When active: `elapsedHours = Math.max(0, (nowMs - filledAtMs) / 3_600_000)`, `remainingHours = Math.max(0, 24 - elapsedHours)`.
   - `status`: `'expired_24h'` when `elapsedHours > 24`; `'warn_20h'` when `elapsedHours >= 20`; otherwise `'fresh'`. Strictly non-medical reference under DSanPiN 2.2.4-171-10 §3.12 (UI displays 1-line safe-storage conditions adjacent to the timer: clean closed vessel, `+5…+20 °C`, shade, never top up old water, boil if in doubt).
2. **Parents 60+ Viber / Telegram Share Helper (`formatParentViberMessage` in `src/core/state/snapshot.ts`):**
   - Pure formatter receiving `{ state: AppStateV1, baseUrl: string, introText: string, openInBrowserHint?: string }` and forcing `uiMode: 'simple'` and `fontScale: 'lg'` in the generated `#s=v1/...` slash-delimited URL (zero PII, zero query parameters, safe for mobile Viber/Telegram linkifiers).
   - Guaranteed Zero-Markdown output (bans `*`, `_`, `~`, and `` ` ``) with optional 1-line in-app browser escape hint appended below the link.

### 5.11 Green Zone `v3.2` Modules (`src/core/`)

1. **Power-Return 5-Minute Countdown Timer (`evaluatePowerReturnTimer` in `src/core/energy/powerReturnTimer.ts`):**
   - Pure function receiving `{ startedAtMs: number | null, nowMs: number, durationSec?: number }` (default `300` seconds / `5:00`, clamped `[60, 1800]`). Zero `Date.now()`.
   - Returns `{ active: boolean, remainingSec: number, done: boolean }`. When active and `nowMs >= startedAtMs + durationSec * 1000`, `done = true` and `remainingSec = 0`.
2. **Dew Point & ISO 13788 Mold-Risk Calculator (`calculateDewPointAndMoldRisk` in `src/core/v2/dewPoint.ts`):**
   - Uses Alduchov–Eskridge (1996) Magnus constants ($a = 17.625$, $b = 243.04\text{ °C}$):
     $$\gamma(T, \text{RH}) = \ln\!\left(\frac{\text{RH}}{100}\right) + \frac{a \cdot T}{b + T}, \qquad T_d = \frac{b \cdot \gamma}{a - \gamma}$$
   - Surface relative humidity at cold wall/window temperature $T_{\text{surf}}$:
     $$\text{RH}_{\text{surf}} = \min\!\left(100,\; 100 \cdot \frac{\text{RH}_{\text{in}}}{100} \cdot \exp\!\left(\frac{a \cdot T_{\text{in}}}{b + T_{\text{in}}} - \frac{a \cdot T_{\text{surf}}}{b + T_{\text{surf}}}\right)\right)$$
   - Status classification per **ISO 13788**: `'CONDENSATION'` if $T_{\text{surf}} \le T_d$ or $\text{RH}_{\text{surf}} \ge 99.5\%$; `'MOLD_RISK'` if $\text{RH}_{\text{surf}} \ge 80\%$; `'CAUTION'` if $\text{RH}_{\text{surf}} \ge 75\%$; otherwise `'SAFE'`.
3. **Hydroaccumulator Usable Water Volume (`calculateHydroaccumulatorUsableL` in `src/core/resources/hydroaccumulator.ts`):**
   - Pure Boyle–Mariotte isothermal model ($P_{\text{atm}} = 1.013\text{ bar}$) with gauge pressures `prechargeBar`, `cutInBar`, `cutOutBar` (`cutOutBar > cutInBar`):
     $$P_0 = P_{\text{pre}} + 1.013, \quad P_{\min} = P_{\text{cutIn}} + 1.013, \quad P_{\max} = P_{\text{cutOut}} + 1.013$$
     $$V_{\text{usable}} = \max\!\left(0,\; V_{\text{tank}} \cdot P_0 \cdot \left(\frac{1}{\max(P_0, P_{\min})} - \frac{1}{\max(P_0, P_{\max})}\right)\right)$$
   - Typical `100 L` (`pre=1.35`, `in=1.5`, `out=3.0`) yields `35.15 L` (`35.1%`) working cycle, with `minUsableAtCutInL = V_tank * (1 - P_0 / max(P_0, P_min))` (`5.97 L` minimum drain if power fails right at `cutIn`, or `6.40 L` at `pre=1.62 / in=1.8 / out=3.2`) and `maxTotalDrainL = V_tank * (1 - P_0 / max(P_0, P_max))` (`41.12 L` / `37.50 L`). Flags `prechargeStatus: 'LOW_PRESSURE_RISK'` when `prechargeBar < 0.7 * cutInBar` (e.g. `pre = 0` drops usable reserve sharply toward `~10–15%`) and `'OVER_PRECHARGE'` when `prechargeBar >= cutInBar` (where `minUsableAtCutInL = 0`).
   - Also in `calculateAutonomy`, `appliedCoeffs` exposes `dcIdleW` and `dcIdleWCons` alongside `idleW` / `idleWCons` so UI formula details stay synchronized with active station DC overhead.
4. **Spring Generator E10 Conservation Check (`evaluateE10Conservation` in `src/core/v2/`):**
   - Evaluates **Law No. 4777-IX** E10 bioethanol phase-separation risk across `[30, 90]` storage days (`'HIGH'` >= 60 days unstabilized, `'MEDIUM'` >= 30 days, `'LOW'` `< 30` days) and flags seasonal spring/warm-month (`month1Based` 3..10) conservation & periodic 30-min preventive run reminders.
5. **Post-`2027-04-30` User Scenario Modeling & Night Appliance Share (`src/core/tariffs/`):**
   - Optional `scenarioBaseRateUah` inside `TariffBillInput`: applies statutory zone coefficients (`1.0 / 0.5 / 1.5 / 0.4`) to a user-entered scenario rate strictly labeled as a hypothetical user scenario (*«Це ваш розрахунковий сценарій, а не прогноз»*).
   - `estimateMonthlyNightSharePct`: deterministic simple-mode estimator for boiler, washing machine, dishwasher, and night battery recharge kWh share.
6. **OSBB 2027 Upfront vs Post-Compensation Grant Delivery & Site Validator (`src/core/v2/osbbShare.ts` & `osbbGeneratorSite.ts`):**
   - Adds optional `grantDeliveryMode: 'upfront' | 'post_credit_compensation'` to `OsbbShareInput` (`'upfront'` default). In `'post_credit_compensation'`, reports both upfront cash-outlay target/shares (`upfrontTargetKop`, `upfrontRateResKop`, `upfrontShare36Kop/54/72/Custom`) and net post-compensation cost (`targetKop`, `rateResKop`, `share*`).
   - `validateOsbbGeneratorSite`: deterministic compliance checks against **MIA Order No. 67 (27.01.2026)** (group tanks `<= 100 L`, spacing `>= 1.0 m`, distance to windows/doors `>= 6 m` minimum / `>= 10–12 m` advisory for larger tanks, garage/outbuilding storage `<= 40 L` + `10 kg` oil at `>= 7 m` per MIA Order No. 1417 — independent of `2000 L` tax threshold) and **MOH (МОЗ) Order No. 463** sanitary noise limits (`<= 40/30 dBA` indoor day/night, `<= 55/45 dBA` site day/night).

### 5.12 Green Zone `v5.5` Utility & TCO Modules (`src/core/`)

1. **TCO Comparator & CMU No. 673 / 1407 Household Energy Credit Reference (`src/core/tariffs/tco.ts`):**
   - Pure deterministic comparison of 5 sources in UAH per delivered `1 kWh` (`grid`, `station_lifepo4`, `inverter_battery`, `generator_direct`, `hybrid_gen_station`), strictly editable by user (zero brand recommendations, zero live prices, zero financial advice):
     - Depreciation per cycle for battery equipment: `purchaseUah / (usableCycleKwh * ratedCycles * roundTripEff)`.
     - Grid recharge added: `gridRateUah / roundTripEff`.
     - Direct generator: `(burnLPerHour * fuelPriceUah + maintUahPerHour) / max(0.1, loadKw)`.
     - Hybrid cycle (`generator -> station -> load`): usable kWh per generator-hour `(genToBattKw * chgEff * invEff)` amortizes fuel + hourly maintenance + station cycle wear.
   - **CMU No. 673 / 1407 ("Energo-Credit 0-5-7%") reference evaluator (`evaluateEnergyCredit673`):**
     - Checks eligibility flags (`houseAreaM2 <= 300`, `noGreenTariff === true`, principal clamped `[10_000, 480_000]` UAH, term `[1, 120]` months, rate `0% | 5% | 7%`, state principal compensation tier `0%` none / `20%` generator / `25%` solar+storage / `30%` hybrid solar+generator).
     - Net loan `P_net = principalUah * (1 - compensationPct / 100)`, monthly annuity payment `P_net / termMonths` at `0%` or `P_net * r / (1 - (1 + r)^(-termMonths))` where `r = (annualRatePct / 100) / 12`.
2. **Light-Window Task & Socket-Line Feasibility Planner (`src/core/v2/lightWindow.ts`):**
   - Pure deterministic evaluator (`evaluateLightWindowSchedule`) on user-entered light window `onHours` (`0.5..24 h`), simultaneous socket/line limit `lineLimitKw` (`1.0..15.0 kW`, zero panel wiring/gauge advice), washer runtime `washerHours` (`0..4 h`), station recharge hours, and boiler heat-up `boilerLiters` (`0 | 30 | 50 | 80 | 100 L`, `boilerKw`, `deltaTempC` default `45 °C`, `heaterEff = 0.92`):
     - Water heating duration: `boilerHeatHours = (boilerLiters * 1.163 * deltaTempC / 1000) / (boilerKw * heaterEff)`.
     - Reports `totalSequentialHours`, `fitsSequentialInWindow = (totalSequentialHours <= onHours)`, `concurrentPeakKw` (when washer + boiler + station charger overlap), and `exceedsLineLimit = (concurrentPeakKw > lineLimitKw)`.
3. **Solid-Fuel Boiler Boil-Over & Burnout UPS (`src/core/energy/solidFuel.ts`):**
   - Pure thermodynamic time to `100 °C` boiling (`evaluateSolidFuelBoilerSafety`):
     - `minutesToBoiling = (jacketLiters * 4.184 * max(0, 100 - waterTempC)) / (max(1, residualHeatKw) * 60)` (e.g., `50 L`, `70 -> 100 °C`, `15 kW` -> `6.97 min`, `10 kW` -> `10.46 min`).
     - `recommendedBurnoutUpsWh = (pumpWatts * burnoutHours) / max(0.2, dod * soh * acEff * kT(chemistry, tempC))` with mandatory boiler manual / certified installer disclaimer.
4. **Summer `LiFePO4` Storage Warning & High-Rise Utilities (`src/core/resources/index.ts`):**
   - `calculateBatteryStoragePlan` accepts optional `ambientTempC`: sets `highTempDegradationWarn = (ambientTempC > 30)` and keeps `3`-month BMS balancing calendar `.ics` interval (`needsBmsCalibrationMemo`).
   - High-rise boiler emergency technical drain (`0 / 50 / 80 / 100 L` inside `ResourcesTab`) gated by mandatory 2-step confirmation (cold supply valve closed + breaker off before draining) and induction `< 20 kHz` pulsed draw advisory.

---

## 6. `#preset=` Hash Deep-Link Catalog (Zero Server-Log Leakage)

All blog-to-calculator CTAs use hash fragments (`/#preset=<id>`), NEVER query parameters (`?preset=`). On mount, the App Shell reads `window.location.hash`, validates `<id>` against the strict allowlist below, applies the preset to state, and immediately invokes `history.replaceState(null, '', window.location.pathname)`.

| Preset ID | Target Tab | Applied Parameters |
|---|---|---|
| `xpon-12v-dc` | `energy` | 512 Wh LiFePO4 (`DoD 0.90, SoH 0.95`), 12 W xPON load, AC vs DC comparison highlighted |
| `cable-pd-check` | `energy` (Cable Wizard) | 12 V / 1.5 A router, USB-C PD source, triggers multimeter + 12V PDO check |
| `tariff-night-recharge` | `tariffs` (Synergy A+B) | 1024 Wh LiFePO4 (25,000 UAH, 3000 cycles), compares arbitrage vs blackout night recharge |
| `room-cooling` | `resources` | Winter room cooling estimator (`panel_uninsulated`, `19 °C` indoor, `-12 °C` outdoor) |
| `solar-erb` | `energy` | Enables seasonal portable solar estimator (`200 W`, winter, partly cloudy) |
| `family-60plus-care` | `energy` | Family 60+ care baseline (`uiMode: 'simple'`, `fontScale: 'lg'`, 512 Wh LiFePO4, 15 W DC router + 45 W light/phone, 2 adults KMU 261 water) |
| `osbb-share` | `resources` | Opens lazy OSBB Hub -> Apartment Share calculator (`грн/м²`) |
| `osbb-gen` | `resources` | Opens lazy OSBB Hub -> Generator 1h operating cost report |
| `boiler-ups` | `energy` | Opens inverter startup peak & boiler UPS check (pure sine, `150 W` boiler load, `1000 W` inverter) |
| `power-return-5m` | `energy` | Scrolls/opens the 5-minute post-outage power-return checklist & countdown card |
| `hydroaccumulator` | `resources` | Opens the borehole hydroaccumulator (`100 L`, `1.35 / 1.5 / 3.0 bar`) reserve estimator |
| `e10-storage` | `resources` | Opens E10 fuel rotation & spring generator conservation section |
| `solid-fuel-ups` | `energy` | Opens solid-fuel boiler boil-over estimator (`60 W` pump, `1024 Wh` LiFePO4) |
| `tco-compare` | `tariffs` | Scrolls to Section 4 5-source `1 kWh` TCO Comparator |
| `house-credit-673` | `tariffs` | Scrolls to Section 4 CMU No. 673/1407 Household Energy Credit evaluator |
| `boiler-window` | `resources` | Opens apartment electric boiler technical reserve drain (`water` sub-tab) |
| `window-schedule` | `energy` | Opens Light-Window task & branch kW limit planner (`onHours: 3`) |
| `septic-backup` | `energy` | Adds septic aerator (`80 W`) & sewage pump (`750 W ×4`) presets to inverter check (`2048 Wh`, `2000/4000 W`) |
| `station-vs-inverter` | `tariffs` | Selects stationary `5120 Wh` `48 V` battery bundle in Synergy A+B (`6000` cycles, `38,500 UAH`) |
| `fda-fridge` | `resources` | Preloads FDA `4 / 24 / 48 h` fridge/freezer timer (`3 h` elapsed, half-full freezer) |
| `water-kmu-261` | `resources` | Applies CMU No. 261 statutory norms (`2.5 / 5.0 / 7.5 / 21.0 L/day`, full emergency view) |
| `lifepo4-winter` | `energy` | Sets `LiFePO4` at `-5 °C` (`hasSelfHeating: false`) to demonstrate cold-charge lockout |
| `svitlodim-2026` | `resources` | Opens lazy OSBB Hub (SvitloDIM / 2027 financing context) |
| `voltage-relay-return` | `energy` | Scrolls to the 5-minute power-return surge checklist & timer |
| `summer-akb-storage` | `resources` | Sets `LiFePO4` `50% SoC` at `+32 °C` and scrolls to Battery Storage & BMS section |
| `cooking-wh-budget` | `resources` | Enables all-electric apartment (`electricStoveOnly: true`), `1024 Wh` (`400 W`), scrolls to pulsed `< 20 kHz` & Wh note |
| `high-floor-water` | `resources` | Opens full CMU No. 261 emergency water view (`2.5 / 5.0 / 7.5 / 21.0 L/day`) |
| `no-gas-prep` | `resources` | Enables all-electric safety mode (`household_min` water + flame-free cooking safety card) |
| `tariff-post-apr2027` | `tariffs` | Models post-`30.04.2027` rate scenario (`160 / 140 kWh`, `5.50 UAH/kWh` slider preview) |
| `summer-heat-blackout` | `resources` | Applies `+32 °C` (`×2` water multiplier + `1 h` summer fridge limit + `12 V DC` baseline) |

### 6.1 UI Ergonomics & Outbound Link Contract (`v4.0`)
- All external outbound links (`https://...`) MUST include `rel="noopener noreferrer nofollow"` (`nofollow` enforced by `scripts/postbuild-csp-and-budget.mjs` `[EXT-LINK-NOFOLLOW]` and `scripts/lint-guides.mjs`) so zero SEO link equity is transferred externally while preserving structured `JSON-LD` `citation` attribution.
- All clickable controls (`a[href]`, `button:not(:disabled)`, `[role="button"]`, `[role="tab"]`, `summary`, `label[for]`, `select:not(:disabled)`, checkboxes, radios, range sliders) MUST declare `cursor: pointer` and meet `>= 48×48 px` touch target sizing where interactive (`>= 4.5:1` text contrast, `>= 3.0:1` UI boundary contrast).

---

## 7. Golden Test Suite Contract (Mandatory TDD Targets)

All 15 golden contracts MUST pass verbatim in `tests/unit/` (Vitest):

| ID | Module | Input Summary | Mandatory Expected Output |
|---|---|---|---|
| **A1** | Energy | Powerbank `20000 mAh @ 3.7V`, `eff=0.82`, `soh=0.90`, `T=20°C` | `nominalWh = 74.00`, `realisticWh = 54.61` |
| **A2** | Energy | LiFePO4 `512 Wh` (`DoD=0.90, SoH=0.95, T=20°C`), `12W` xPON; AC (`idle=15W, acEff=0.85`), DC (`dcEff=0.93`) | `usableWh = 437.76`; AC: `realistic = 15.03 h`, `conservative = 12.50 h`; DC: `realistic = 33.93 h` (`+125.7%`) |
| **A3** | Energy | Inverter `600W / 1200W` + boiler `150W ×1.5`, pump `80W ×3.0`, fridge `120W ×5.0` | `continuousW = 350`, `worstCaseSurgeW = 830`, `continuousOk = true`, `surgeOk = true` |
| **A4** | Energy | `4h off / 2h on`: (a) LiFePO4 `1024Wh` (`usable=875.52, draw=200W, acChg=600W, eff=0.88`); (b) AGM `1200Wh` (`usable=570, draw=120W, dcChg=240W`) | (a) `erbPct = 100`, `recoveryRatio = 1.216`, `survivableOutages = null`; (b) `erbPct = 65.0`, `survivableOutages = 1` |
| **A5** | Energy | LiFePO4 at `-5 °C`, `hasSelfHeating = false` | `chargeBlocked = true`, `erbPct = 0` |
| **A6** | Energy | (a) USB-A `5V/2.1A` boost (`eff=0.85`, target `12V`, load `1.5A`); (b) PD without 12V PDO + PPS 11V + multiPort + `5.5×2.5` vs `5.5×2.1` + reverse polarity | (a) `maxOutputW = 8.925`, `maxOutputA = 0.744`, `INCOMPATIBLE` (`USB_A_BOOST_OVERCURRENT`); (b) all 4 error/warning codes: `PD_NO_12V_PDO`, `MULTIPORT_REBOOT_RISK`, `BARREL_PLUG_MISMATCH`, `REVERSE_POLARITY_DANGER` |
| **B1** | Tariffs | `isTariffExpired('2027-04-30')`, `isTariffExpired('2027-05-01')` | `false`, `true` |
| **B2** | Tariffs | `2500 kWh` winter with electric heating (`kmu_exact`): 1-zone; 2-zone (`1500/1000`); 3-zone (`500/1000/1000`) | 1-zone `7440.00`, 2-zone `5952.00`, 3-zone `6398.40` UAH |
| **B3** | Tariffs | Break-even `N = 5P`: `(100/100/500)` base; `(100/100/501)` base | `(100/100/500)`: both `1944.00`; `(100/100/501)`: 2-zone `1946.16` vs 3-zone `1945.73` (exact diff `0.432` UAH) |
| **B4** | Tariffs | `300 kWh` (`40%` night): saving; DTEK `3999`; veteran discount `1200`; `0 UAH` cost; `0` saving | `259.20 UAH/mo`; `15.43 mo`; `10.80 mo`; `0`; `null` |
| **B5** | Tariffs | Station `25000 UAH`, `1024 Wh`, `3000` cycles, `DoD 0.90`, `avgSoH 0.90`, `chgEff 0.88`, `invEff 0.86` | `roundTripEff = 0.7568`, `degradation = 11.68 UAH/kWh`, `arbGain = 1.47`, `arbNet = -10.22`, `nightSaving = +2.45` |
| **C1** | Resources | Start `2026-11-25`: LiFePO4 (`55%`, `2.5%/mo`); AGM (`100%`, `5%/mo`) | LiFePO4: `3 mo`, `47.5%`, `2027-02-25`; AGM: `3 mo`, `85.0%` |
| **C2** | Resources | KMU No. 261 (`2` adults + `1` child): normal & `>= 30 °C`; tap water age `26 h` | Normal: `10.0 L` drinking, `95.5 L` total; Heat `>= 30 °C`: `15.0 L` & `100.5 L` (adult drinking ×2 only); `tapWaterExpired24h = true`, excluded from `safeDrinkingStockL` |
| **C3** | Resources | Bottleneck (`12.5 h` electricity, `33.9 h` xPON, `3.0 d` water) | `bottleneck = 'electricity'`, `limitingHours = 12.5` |
| **C4** | Resources | `.ics` export with Cyrillic text, commas, semicolons, long description | Strict `\r\n`, `UID:energokompas-{stableKey}@local`, escaped `\,` and `\;`, every folded line `<= 75` UTF-8 bytes without splitting multibyte UTF-8 characters |
