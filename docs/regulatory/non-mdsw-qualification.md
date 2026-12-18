# Non-MDSW & Non-Commercial Software Qualification

**Document Purpose:** Technical and regulatory qualification record for **«Домашній енергокомпас» (Home Energy Compass)** under **EU MDR (2017/745)**, **MDCG 2019-11 Rev. 1**, **EU PLD (2024/2853)**, and **EU CRA (2024/2847)**.

---

## 1. Intended Purpose (Educational Reference Simulator)
Home Energy Compass is a 100% client-side, offline-first educational reference calculator and static evergreen guide collection for household energy autonomy, electricity tariff estimation, water reserve planning, and food-storage time tracking during power outages.

- All calculations run deterministically in the user's browser using user-entered values.
- Outputs are explicitly framed as approximate reference ranges (`AS IS`) with open `<details>` formulas.
- The software stores zero telemetry, zero user profiles on servers, and makes zero external network requests.

## 2. Qualification Under EU MDR (2017/745) & MDCG 2019-11 Rev. 1
Under **MDCG 2019-11 Rev. 1** (Qualification and Classification of Software), all five sequential decision steps confirm **Non-MDSW** status:
1. **Step 1 (Is the product software?):** **Yes** — client-side code processes user inputs and produces deterministic calculations (proceed to Step 2).
2. **Step 2 (Is it an Annex XVI product or does it drive/influence a medical device?):** **No** — life-support and medical electrical equipment (CPAP/BiPAP, oxygen concentrators, ventilators, infusion pumps) are strictly excluded from all calculators, presets, and guides, enforced by CI lint rules in `scripts/lint-guides.mjs` (proceed to Step 3).
3. **Step 3 (Does the software perform actions on data beyond storage, archival, communication, simple search, or lossless compression?):** **Yes** — it performs mathematical modeling and elapsed-time interval counting (proceed to Step 4).
4. **Step 4 (Is the action for the benefit of individual patients?):** **No — Decisive Exit from MDR.** The simulator models generic household appliance/tariff/water/thermal parameters, never individual clinical or patient data.
5. **Step 5 (Does the intended purpose meet the medical device definition under EU MDR Art. 2(1) — diagnosis, prevention, monitoring, prediction, prognosis, or treatment of disease?):** **No — Secondary Control Exit.** The software has no medical purpose and never claims to prevent illness.
6. **Fridge Outage Timer Framing:**
   - The offline fridge timer is strictly a **reference stopwatch** comparing elapsed outage hours against public **FDA / USDA (`4 / 24 / 48 h`, or `1 h` when `> 32 °C`)** educational intervals.
   - It does **not** certify food safety, prevent foodborne illness, or replace an appliance thermometer (`<= +4 °C`) or the rule *"when in doubt, throw it out"*.
7. **Water & Winter Room Cooling Framing:**
   - Water norms (CMU No. 261 and `~50 mL/kg/day` pet hydration reference) estimate emergency container logistics only and are not medical or veterinary prescriptions.
   - Winter room cooling uses a simplified macroscopic Newton cooling envelope (`±15–20%` educational range) strictly for household thermal insulation awareness, never for hypothermia, frostbite, or medical prognosis.
8. **Modular Qualification Under MDCG 2019-11 Rev. 1 Section 7 (`OsbbToolsHub`, `v2.5+`):**
   - Under Section 7 (Modules) of **MDCG 2019-11 Rev. 1** (June 2025), the lazy-loaded HOA / OSBB financial and engineering calculator module (`src/components/osbb/OsbbToolsHub.tsx`, `src/core/v2/osbbShare.ts`, `src/core/v2/osbbGeneratorCost.ts`) processes strictly financial building-area cost shares (`UAH/m²`), generator fuel/maintenance operating expenses (`OPEX`), and stairwell/pump electrical wattage estimates.
   - It performs zero clinical, physiological, diagnostic, or patient-related functions, confirming **Non-MDSW** status both at the whole-application level and at the individual module level.

**Conclusion:** Home Energy Compass is **not** Medical Device Software (MDSW).

## 3. Non-Commercial FOSS Status (EU PLD 2024/2853 & EU CRA 2024/2847)
- Distributed under **Apache-2.0 (`AS IS`)** with no monetization, ads, affiliate links, paid tiers, or developer donations (see [GOVERNANCE.md](../../GOVERNANCE.md)).
- Developed and published outside the course of any commercial activity.
