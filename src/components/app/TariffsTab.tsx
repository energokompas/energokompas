import { useEffect, useState } from 'react';
import { getProgramExpiryStatus, isProgramExpired } from '../../core/config/programs.js';
import { getCachedTariffsDict, loadTariffsDict } from '../../core/i18n/tariffs/index.js';
import type { TariffsDict } from '../../core/i18n/types.js';
import {
  METER_COST_PRESETS,
  calculateMeterPayback,
  calculateStationTariffSynergy,
  calculateTariffBills,
  estimateMonthlyNightSharePct,
  isTariffExpired,
} from '../../core/tariffs/index.js';
import {
  calculateTcoComparison,
  evaluateEnergyCredit673,
  type CreditCompensationTierPct,
  type CreditRatePct,
} from '../../core/tariffs/tco.js';
import type { HeatingThresholdMode, TariffRoundingMode } from '../../core/tariffs/types.js';
import { AlertBanner } from './AlertBanner.js';
import { FormulaDetails } from './FormulaDetails.js';
import { ModeTabs } from './ModeTabs.js';
import { NumericInput } from './NumericInput.js';
import { useApp } from './stateContext.js';

export function TariffsTab() {
  const { state, dispatch, dict: appDict, todayIso, lastPresetId } = useApp();
  const [tDict, setTDict] = useState<TariffsDict | null>(() => getCachedTariffsDict(appDict.locale));
  const [synergyWhPreview, setSynergyWhPreview] = useState<number | null>(null);
  const [nightCalcOpen, setNightCalcOpen] = useState(false);
  const [ncBoiler, setNcBoiler] = useState(true);
  const [ncLaundry, setNcLaundry] = useState(3);
  const [ncDish, setNcDish] = useState(2);
  const [ncStation, setNcStation] = useState(8);
  const [tcoInvPrice, setTcoInvPrice] = useState(55_000);
  const [tcoInvCapWh, setTcoInvCapWh] = useState(5120);
  const [tcoInvCycles, setTcoInvCycles] = useState(5000);
  const [tcoFuelPrice, setTcoFuelPrice] = useState(58);
  const [tcoGenBurn, setTcoGenBurn] = useState(1.1);
  const [tcoGenMaint, setTcoGenMaint] = useState(15);
  const [tcoGenLoadKw, setTcoGenLoadKw] = useState(1.5);
  const [tcoGenToBattKw, setTcoGenToBattKw] = useState(1.2);
  const [crPrincipal, setCrPrincipal] = useState(400_000);
  const [crTermMo, setCrTermMo] = useState(60);
  const [crRate, setCrRate] = useState<CreditRatePct>(0);
  const [crAreaM2, setCrAreaM2] = useState(180);
  const [crNoGreen, setCrNoGreen] = useState(true);
  const [crTier, setCrTier] = useState<CreditCompensationTierPct>(25);

  useEffect(() => {
    let cancelled = false;
    void loadTariffsDict(appDict.locale).then((d) => {
      if (!cancelled) setTDict(d);
    });
    return () => {
      cancelled = true;
    };
  }, [appDict.locale]);

  useEffect(() => {
    if (!tDict) return;
    if (lastPresetId === 'tco-compare' || lastPresetId === 'house-credit-673') {
      window.setTimeout(() => {
        document.getElementById('tco-heading')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    } else if (lastPresetId === 'station-vs-inverter') {
      window.setTimeout(() => {
        document.getElementById('synergy-heading')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    } else if (lastPresetId === 'tariff-post-apr2027') {
      window.setTimeout(() => {
        document.getElementById('tf-scenario-rate')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 60);
    }
  }, [lastPresetId, tDict]);

  const t = state.tariffs;
  const e = state.energy;
  const whUnit = appDict.whUnit;

  const expired = isTariffExpired(todayIso);
  const veteranExpired = isProgramExpired('dtek_veteran_discount', todayIso);
  const veteranStatus = getProgramExpiryStatus('dtek_veteran_discount', todayIso, 21);
  const isSimple = state.uiMode === 'simple';
  const effectiveHeatingMode: HeatingThresholdMode = isSimple ? 'marginal' : t.heatingThresholdMode;
  const bills = calculateTariffBills({
    peakKwh: t.peakKwh,
    halfPeakKwh: t.halfPeakKwh,
    nightKwh: t.nightKwh,
    hasElectricHeating: t.hasElectricHeating,
    isHeatingSeason: t.isHeatingSeason,
    roundingMode: t.roundingMode,
    heatingThresholdMode: effectiveHeatingMode,
    customRates: t.customRates,
    scenarioBaseRateUah: t.scenarioRateUah ?? undefined,
  });

  const matchedPreset = METER_COST_PRESETS.find((p) => p.costUah === t.meterCostUah);
  const vetMaxUah = t.meterCostUah <= 0 ? 0 : t.meterCostUah;
  const effectiveVetUah = Math.min(t.veteranDiscountUah, vetMaxUah);

  const payback = calculateMeterPayback({
    monthlySavingUah: bills.twoZoneSavingVsSingleUah,
    meterCostUah: t.meterCostUah,
    veteranDiscountUah: effectiveVetUah,
  });

  const synergy = calculateStationTariffSynergy({
    stationPriceUah: t.synergy.stationPriceUah,
    capacityWh: synergyWhPreview ?? e.capacityWh,
    ratedCycles: t.synergy.ratedCycles,
    dod: e.dod,
    avgSoh: t.synergy.avgSoh,
    chargeEff: e.chargeEff,
    inverterEff: e.acEff,
    dayRateUah: bills.appliedRates.baseDay2,
    nightRateUah: bills.appliedRates.baseNight2,
  });

  const tco = calculateTcoComparison({
    gridRateUahPerKwh: bills.appliedRates.baseSingle,
    nightRateUahPerKwh: bills.appliedRates.baseNight2,
    stationPriceUah: t.synergy.stationPriceUah,
    stationCapacityWh: synergyWhPreview ?? e.capacityWh,
    stationCycles: t.synergy.ratedCycles,
    stationDod: e.dod,
    stationSoh: t.synergy.avgSoh,
    stationChargeEff: e.chargeEff,
    stationInvEff: e.acEff,
    inverterSetPriceUah: tcoInvPrice,
    inverterSetCapacityWh: tcoInvCapWh,
    inverterSetCycles: tcoInvCycles,
    fuelPriceUahPerL: tcoFuelPrice,
    genLitersPerHour: tcoGenBurn,
    genMaintUahPerHour: tcoGenMaint,
    genDirectLoadKw: tcoGenLoadKw,
    genToStationKw: tcoGenToBattKw,
  });

  const credit673 = evaluateEnergyCredit673({
    principalUah: crPrincipal,
    termMonths: crTermMo,
    annualRatePct: crRate,
    houseAreaM2: crAreaM2,
    noGreenTariff: crNoGreen,
    compensationTierPct: crTier,
  });

  if (!tDict) {
    return (
      <div className="surface-card min-h-[120px] p-6 text-sm text-muted" role="status" aria-live="polite">
        {appDict.loadingSectionLabel}
      </div>
    );
  }
  const dict = { ...appDict, ...tDict };

  const presetLabel = (id: string): string => {
    switch (id) {
      case 'osr_invest_program':
        return dict.presetInvestProgram;
      case 'parameterization':
        return dict.presetParam;
      case 'dtek_1ph':
        return dict.presetDtek1ph;
      case 'dtek_3ph':
        return dict.presetDtek3ph;
      case 'yasno_1ph':
        return dict.presetYasno1ph;
      case 'yasno_3ph_expert':
        return dict.presetYasno3phExpert;
      case 'yasno_1ph_gsm':
        return dict.presetYasno1phGsm;
      default:
        return dict.presetYasno3ph;
    }
  };

  const paybackSummaryText =
    payback.paybackMonths === null
      ? dict.paybackNever
      : payback.paybackMonths === 0
        ? dict.paybackImmediate
        : `${payback.paybackMonths.toFixed(1)} ${dict.paybackMonthsUnit}`;

  const applyTotalWithShare = (rawTotal: number, sharePct: 25 | 40 | 55) => {
    const total = Math.max(0, Math.min(150000, Math.round(rawTotal)));
    const nightKwh = Math.round((total * sharePct) / 100);
    const peakRatio = sharePct === 55 ? 0.2 : 0.3;
    const peakKwh = Math.min(total - nightKwh, Math.round(total * peakRatio));
    const halfPeakKwh = Math.max(0, total - nightKwh - peakKwh);
    dispatch({ type: 'PATCH_TARIFFS', patch: { peakKwh, halfPeakKwh, nightKwh } });
  };

  return (
    <div className="space-y-6">
      <header className="space-y-1.5">
        <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
          {dict.tariffsTitle}
        </h1>
        <p className="text-base leading-relaxed text-muted">{dict.tariffsIntro}</p>
        <p className="text-xs text-muted">{dict.tariffResolutionNote}</p>
      </header>

      {expired && (
        <AlertBanner tier="danger" badge={dict.alertBadgeDanger}>
          <span className="font-bold">{dict.tariffExpiredAlert}</span>
        </AlertBanner>
      )}

      {/* 2-Column Desktop Split: Step 1 left, Sticky Hero Summary right */}
      <div className="grid gap-6 lg:grid-cols-[1.22fr_0.98fr] lg:items-start">
        <div className="order-1 lg:sticky lg:top-[84px] lg:order-2">
          {/* Executive Hero Summary Dashboard: Instant Plain-Language Answer */}
          <section className="hero-dashboard space-y-4" aria-labelledby="tariffs-hero-heading">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2
                id="tariffs-hero-heading"
                className="text-sm font-bold uppercase tracking-wider text-muted"
              >
                {dict.summaryHeroTitle}
              </h2>
              <span className="status-pill-neutral tabular-nums">
                {dict.monthlyTotalBadge}: {bills.totalKwh} {dict.kwhUnit}
              </span>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="metric-hero flex flex-col justify-between gap-1.5">
                <div className="text-xs font-semibold text-muted">{dict.singleZoneLabel}</div>
                <div className="text-2xl font-extrabold tabular-nums">
                  {bills.singleZoneUah.toFixed(2)} {dict.uahUnit}
                </div>
              </div>

              <div className="metric-hero-accent flex flex-col justify-between gap-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[var(--accent-primary)]">
                    {dict.twoZoneLabel}
                  </span>
                  {bills.twoZoneSavingVsSingleUah > 0 && (
                    <span className="status-pill-ok shrink-0 tabular-nums">
                      −{bills.twoZoneSavingVsSingleUah.toFixed(0)} {dict.uahUnit}
                    </span>
                  )}
                </div>
                <div className="text-2xl font-extrabold text-[var(--accent-primary)] tabular-nums">
                  {bills.twoZoneUah.toFixed(2)} {dict.uahUnit}
                </div>
              </div>

              <div className="metric-hero flex flex-col justify-between gap-1.5 sm:col-span-2">
                <div className="text-xs font-semibold text-muted">{dict.paybackResultLabel}</div>
                <div className="text-2xl font-extrabold tabular-nums">{paybackSummaryText}</div>
              </div>
            </div>
          </section>
        </div>

        <div className="order-2 lg:order-1">
          {/* 1. Consumption & Meter Parameters */}
          <section className="surface-card space-y-5 p-5 sm:p-6" aria-labelledby="tariff-calc-heading">
        <div className="flex items-center gap-3">
          <span className="step-badge" aria-hidden="true">
            1
          </span>
          <h2 id="tariff-calc-heading" className="text-lg font-bold sm:text-xl">
            {dict.tariffsInputTitle}
          </h2>
        </div>

        <ModeTabs<'simple' | 'zones'>
          label={dict.billInputModeLabel}
          caption={dict.billInputModeLabel}
          value={t.billInputMode}
          onChange={(billInputMode) => dispatch({ type: 'PATCH_TARIFFS', patch: { billInputMode } })}
          options={[
            { value: 'simple', label: dict.billModeSimple },
            { value: 'zones', label: dict.billModeZones },
          ]}
        />

        {t.billInputMode === 'simple' ? (
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-[190px_1fr] sm:items-end">
              <div>
                <label htmlFor="tf-total" className="mb-1 block text-sm font-semibold">
                  {dict.totalBillKwhLabel}
                </label>
                <NumericInput
                  id="tf-total"
                  min={0}
                  max={150000}
                  step={10}
                  value={bills.totalKwh}
                  onChange={(val) => applyTotalWithShare(val, t.nightSharePct)}
                  className="field-input h-12"
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                {([150, 300, 600] as const).map((presetTotal) => (
                  <button
                    key={presetTotal}
                    type="button"
                    onClick={() => applyTotalWithShare(presetTotal, t.nightSharePct)}
                    className={
                      bills.totalKwh === presetTotal
                        ? 'btn-chip btn-chip-active px-2 text-xs sm:whitespace-nowrap'
                        : 'btn-chip px-2 text-xs sm:whitespace-nowrap'
                    }
                  >
                    {presetTotal} {dict.kwhUnit}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <input
                type="range"
                min={50}
                max={2500}
                step={10}
                value={Math.min(2500, Math.max(50, bills.totalKwh))}
                aria-label={`${dict.totalBillKwhLabel} slider`}
                onChange={(ev) => applyTotalWithShare(Number(ev.target.value), t.nightSharePct)}
                className="ek-slider"
              />
              <div className="flex justify-between text-[11px] text-muted tabular-nums">
                <span>50</span>
                <span>2500 {dict.kwhUnit}</span>
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-semibold text-muted">{dict.nightShareLabel}</div>
              <div className="grid gap-2 sm:grid-cols-3">
                {(
                  [
                    [25, dict.nightShareLow],
                    [40, dict.nightShareMed],
                    [55, dict.nightShareHigh],
                  ] as const
                ).map(([pct, label]) => (
                  <button
                    key={pct}
                    type="button"
                    onClick={() => {
                      dispatch({ type: 'PATCH_TARIFFS', patch: { nightSharePct: pct } });
                      applyTotalWithShare(bills.totalKwh, pct);
                    }}
                    className={
                      t.nightSharePct === pct
                        ? 'btn-chip btn-chip-active px-3 text-xs'
                        : 'btn-chip px-3 text-xs'
                    }
                  >
                    {label}
                  </button>
                ))}
              </div>
              <p className="text-xs text-muted tabular-nums">
                {dict.dayNightSplitSummary} <strong>{t.peakKwh + t.halfPeakKwh}</strong>{' '}
                {dict.kwhUnit} · {dict.nightSplitSummary} <strong>{t.nightKwh}</strong>{' '}
                {dict.kwhUnit}
              </p>

              <details
                className="surface-elevated overflow-hidden rounded-xl border border-[var(--border-hairline)] p-3"
                open={nightCalcOpen}
                onToggle={(ev) => setNightCalcOpen(ev.currentTarget.open)}
              >
                <summary className="cursor-pointer text-xs font-bold text-[var(--accent-link)]">
                  {dict.nightCalcToggleLabel}
                </summary>
                <div className="mt-3 space-y-2.5">
                  <label className="tap-target inline-flex cursor-pointer items-center gap-2 text-xs font-semibold">
                    <input
                      type="checkbox"
                      checked={ncBoiler}
                      onChange={(ev) => setNcBoiler(ev.target.checked)}
                      className="h-4 w-4"
                    />
                    <span>{dict.nightCalcBoilerLabel}</span>
                  </label>
                  <div className="grid gap-2 sm:grid-cols-3">
                    <div>
                      <label htmlFor="nc-laun" className="mb-1 block text-xs text-muted">
                        {dict.nightCalcLaundryLabel}
                      </label>
                      <NumericInput
                        id="nc-laun"
                        min={0}
                        max={28}
                        value={ncLaundry}
                        onChange={(v) => setNcLaundry(Math.round(v))}
                      />
                    </div>
                    <div>
                      <label htmlFor="nc-dish" className="mb-1 block text-xs text-muted">
                        {dict.nightCalcDishLabel}
                      </label>
                      <NumericInput
                        id="nc-dish"
                        min={0}
                        max={28}
                        value={ncDish}
                        onChange={(v) => setNcDish(Math.round(v))}
                      />
                    </div>
                    <div>
                      <label htmlFor="nc-stat" className="mb-1 block text-xs text-muted">
                        {dict.nightCalcStationLabel}
                      </label>
                      <NumericInput
                        id="nc-stat"
                        min={0}
                        max={60}
                        value={ncStation}
                        onChange={(v) => setNcStation(Math.round(v))}
                      />
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const est = estimateMonthlyNightSharePct({
                        baseMonthlyKwh: Math.max(50, bills.totalKwh),
                        hasBoiler: ncBoiler,
                        laundryPerWeek: ncLaundry,
                        dishwasherPerWeek: ncDish,
                        nightStationChargesPerMonth: ncStation,
                      });
                      const snapShare =
                        est.nightSharePct >= 48 ? 55 : est.nightSharePct >= 32 ? 40 : 25;
                      const halfPeak = Math.round(est.dayKwh / 2);
                      const peak = Math.max(0, Math.round(est.dayKwh) - halfPeak);
                      dispatch({
                        type: 'PATCH_TARIFFS',
                        patch: {
                          nightSharePct: snapShare,
                          peakKwh: peak,
                          halfPeakKwh: halfPeak,
                          nightKwh: Math.round(est.nightKwh),
                        },
                      });
                    }}
                    className="btn-secondary text-xs"
                  >
                    {dict.nightCalcApplyBtn}
                  </button>
                </div>
              </details>
            </div>
          </div>
        ) : (
          <div className="grid items-end gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="tf-peak" className="mb-1 block text-xs font-semibold text-muted">
                {dict.peakKwhLabel}
              </label>
              <NumericInput
                id="tf-peak"
                min={0}
                max={50000}
                value={t.peakKwh}
                onChange={(peakKwh) => dispatch({ type: 'PATCH_TARIFFS', patch: { peakKwh } })}
              />
            </div>
            <div>
              <label htmlFor="tf-hpeak" className="mb-1 block text-xs font-semibold text-muted">
                {dict.halfPeakKwhLabel}
              </label>
              <NumericInput
                id="tf-hpeak"
                min={0}
                max={50000}
                value={t.halfPeakKwh}
                onChange={(halfPeakKwh) =>
                  dispatch({ type: 'PATCH_TARIFFS', patch: { halfPeakKwh } })
                }
              />
            </div>
            <div>
              <label htmlFor="tf-night" className="mb-1 block text-xs font-semibold text-muted">
                {dict.nightKwhLabel}
              </label>
              <NumericInput
                id="tf-night"
                min={0}
                max={50000}
                value={t.nightKwh}
                onChange={(nightKwh) => dispatch({ type: 'PATCH_TARIFFS', patch: { nightKwh } })}
              />
            </div>
          </div>
        )}

        <div className="flex flex-wrap gap-x-5 gap-y-2">
          <label className="tap-target inline-flex cursor-pointer items-center gap-2.5 text-sm font-medium">
            <input
              type="checkbox"
              checked={t.isHeatingSeason}
              onChange={(ev) =>
                dispatch({
                  type: 'PATCH_TARIFFS',
                  patch: { isHeatingSeason: ev.target.checked },
                })
              }
              className="h-5 w-5"
            />
            <span>{dict.heatingSeasonLabel}</span>
          </label>

          <label
            className={
              t.isHeatingSeason
                ? 'tap-target inline-flex cursor-pointer items-center gap-2.5 text-sm font-medium'
                : 'tap-target inline-flex cursor-not-allowed items-center gap-2.5 text-sm font-medium opacity-55'
            }
          >
            <input
              type="checkbox"
              disabled={!t.isHeatingSeason}
              checked={t.isHeatingSeason && t.hasElectricHeating}
              onChange={(ev) =>
                dispatch({
                  type: 'PATCH_TARIFFS',
                  patch: { hasElectricHeating: ev.target.checked },
                })
              }
              className="h-5 w-5"
            />
            <span>{dict.electricHeatingLabel}</span>
          </label>
          {t.hasElectricHeating && (
            <div className="w-full space-y-2 border-t border-[var(--border-hairline)] pt-2">
              <AlertBanner
                tier="info"
                badge={dict.alertBadgeInfo}
                detailsLabel={dict.legalDetailsToggle}
                detailsContent={dict.heatingDocsNote}
              >
                <div className="space-y-1">
                  <p>{dict.electricHeatingNote}</p>
                  <p className="text-xs font-semibold">{dict.heating3PtTitle}</p>
                  <p className="text-xs">{dict.heating3PtItems}</p>
                </div>
              </AlertBanner>
              {!isSimple && bills.totalKwh > 2000 && (
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      dispatch({
                        type: 'PATCH_TARIFFS',
                        patch: { heatingThresholdMode: 'marginal' },
                      })
                    }
                    className={
                      t.heatingThresholdMode === 'marginal'
                        ? 'btn-chip btn-chip-active px-2.5 text-xs'
                        : 'btn-chip px-2.5 text-xs'
                    }
                  >
                    {dict.heatingModeMarginalBtn}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      dispatch({ type: 'PATCH_TARIFFS', patch: { heatingThresholdMode: 'cliff' } })
                    }
                    className={
                      t.heatingThresholdMode === 'cliff'
                        ? 'btn-chip btn-chip-active px-2.5 text-xs'
                        : 'btn-chip px-2.5 text-xs'
                    }
                  >
                    {dict.heatingModeCliffBtn}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="surface-elevated space-y-2 border-t border-[var(--border-hairline)] p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="tf-scenario-rate" className="text-xs font-bold">
              {dict.tariffScenarioLabel}
            </label>
            {t.scenarioRateUah !== null && t.scenarioRateUah !== undefined && (
              <button
                type="button"
                onClick={() => dispatch({ type: 'PATCH_TARIFFS', patch: { scenarioRateUah: null } })}
                className="btn-secondary px-2.5 text-xs"
              >
                {dict.tariffScenarioResetBtn}
              </button>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <input
              id="tf-scenario-rate"
              type="range"
              min={2.0}
              max={12.0}
              step={0.1}
              value={t.scenarioRateUah ?? 4.32}
              onChange={(ev) =>
                dispatch({
                  type: 'PATCH_TARIFFS',
                  patch: { scenarioRateUah: Number(ev.target.value) },
                })
              }
              className="ek-slider min-w-[180px] flex-1"
            />
            <span className="text-sm font-extrabold tabular-nums">
              {(t.scenarioRateUah ?? 4.32).toFixed(2)} {dict.uahPerKwhUnit}
            </span>
          </div>
          <p className="text-[11px] text-muted">{dict.tariffScenarioHint}</p>
        </div>

        <div className="border-t border-[var(--border-hairline)] pt-4">
          <ModeTabs<TariffRoundingMode>
            label={dict.tariffsTitle}
            caption={dict.tariffResolutionNote}
            value={t.roundingMode}
            onChange={(roundingMode) => dispatch({ type: 'PATCH_TARIFFS', patch: { roundingMode } })}
            options={[
              { value: 'kmu_exact', label: dict.roundingKmuExact },
              { value: 'supplier_rounded', label: dict.roundingSupplier },
              { value: 'custom', label: dict.roundingCustom },
            ]}
            isModified={t.roundingMode !== 'kmu_exact'}
            modifiedBadgeLabel={dict.customDeviationBadge}
            resetLabel={dict.resetDefaults}
            onReset={() => dispatch({ type: 'RESET_TARIFF_RATES' })}
          />
        </div>

        {t.roundingMode === 'custom' && (
          <div className="grid items-end gap-3 border-t border-[var(--border-hairline)] pt-4 sm:grid-cols-4">
            <div>
              <label htmlFor="cr-base" className="mb-1 block text-xs font-semibold text-muted">
                {dict.customRateBase} ({dict.uahPerKwhUnit})
              </label>
              <NumericInput
                id="cr-base"
                step={0.01}
                min={0}
                max={100}
                value={t.customRates.baseSingle}
                onChange={(v) =>
                  dispatch({
                    type: 'PATCH_CUSTOM_RATES',
                    patch: { baseSingle: v, baseDay2: v, baseHalfPeak3: v },
                  })
                }
              />
            </div>
            <div>
              <label htmlFor="cr-n2" className="mb-1 block text-xs font-semibold text-muted">
                {dict.customRateNight2} ({dict.uahPerKwhUnit})
              </label>
              <NumericInput
                id="cr-n2"
                step={0.01}
                min={0}
                max={100}
                value={t.customRates.baseNight2}
                onChange={(baseNight2) =>
                  dispatch({ type: 'PATCH_CUSTOM_RATES', patch: { baseNight2 } })
                }
              />
            </div>
            <div>
              <label htmlFor="cr-p3" className="mb-1 block text-xs font-semibold text-muted">
                {dict.customRatePeak3} ({dict.uahPerKwhUnit})
              </label>
              <NumericInput
                id="cr-p3"
                step={0.01}
                min={0}
                max={100}
                value={t.customRates.basePeak3}
                onChange={(basePeak3) =>
                  dispatch({ type: 'PATCH_CUSTOM_RATES', patch: { basePeak3 } })
                }
              />
            </div>
            <div>
              <label htmlFor="cr-n3" className="mb-1 block text-xs font-semibold text-muted">
                {dict.customRateNight3} ({dict.uahPerKwhUnit})
              </label>
              <NumericInput
                id="cr-n3"
                step={0.001}
                min={0}
                max={100}
                value={t.customRates.baseNight3}
                onChange={(baseNight3) =>
                  dispatch({ type: 'PATCH_CUSTOM_RATES', patch: { baseNight3 } })
                }
              />
            </div>
            {t.isHeatingSeason && t.hasElectricHeating && (
              <div className="sm:col-span-2">
                <label htmlFor="cr-pref" className="mb-1 block text-xs font-semibold text-muted">
                  {dict.customRateHeating} ({dict.uahPerKwhUnit})
                </label>
                <NumericInput
                  id="cr-pref"
                  step={0.01}
                  min={0}
                  max={100}
                  value={t.customRates.prefSingle}
                  onChange={(v) =>
                    dispatch({
                      type: 'PATCH_CUSTOM_RATES',
                      patch: {
                        prefSingle: v,
                        prefDay2: v,
                        prefHalfPeak3: v,
                        prefNight2: Number((v * 0.5).toFixed(3)),
                        prefPeak3: Number((v * 1.5).toFixed(3)),
                        prefNight3: Number((v * 0.4).toFixed(3)),
                      },
                    })
                  }
                />
              </div>
            )}
          </div>
        )}

        <div className="grid gap-3 sm:grid-cols-3">
          <div className="metric-hero">
            <div className="text-xs text-muted">{dict.singleZoneLabel}</div>
            <div className="text-2xl font-extrabold tabular-nums">
              {bills.singleZoneUah.toFixed(2)} {dict.uahUnit}
            </div>
          </div>
          <div className="metric-hero-accent">
            <div className="text-xs font-semibold text-[var(--accent-primary)]">
              {dict.twoZoneLabel}
            </div>
            <div className="text-2xl font-extrabold text-[var(--accent-primary)] tabular-nums">
              {bills.twoZoneUah.toFixed(2)} {dict.uahUnit}
            </div>
            <div className="text-xs font-bold text-[var(--ok-text)] tabular-nums">
              {dict.monthlySavingLabel}: {bills.twoZoneSavingVsSingleUah.toFixed(2)} {dict.uahUnit}
            </div>
          </div>
          <div className="metric-hero">
            <div className="text-xs text-muted">{dict.threeZoneLabel}</div>
            <div className="text-2xl font-extrabold tabular-nums">
              {bills.threeZoneUah.toFixed(2)} {dict.uahUnit}
            </div>
          </div>
        </div>

        <div
          className={
            bills.isThreeZoneCheaperActual ? 'alert-ok text-sm' : 'surface-elevated p-3.5 text-sm'
          }
        >
          <div className="font-bold">{dict.threeVsTwoRuleLabel}</div>
          <p className="mt-1 tabular-nums">
            {bills.isThreeZoneCheaperActual ? dict.threeVsTwoCheaper : dict.threeVsTwoNotCheaper} (
            {t.nightKwh} / {bills.breakEvenNightKwh} {dict.kwhUnit}).
          </p>
          <p className="mt-1 text-xs text-muted">{dict.threeZonePeakHint}</p>
        </div>

        <FormulaDetails summary={dict.formulaToggleLabel}>
          <p className="tabular-nums">
            <code>
              N &gt; 5×P ({t.nightKwh} vs {bills.breakEvenNightKwh} {dict.kwhUnit}); ≤2000:{' '}
              {(bills.prefRatio * 100).toFixed(1)}%
            </code>
          </p>
          <p className="tabular-nums">
            1z: {bills.appliedRates.baseSingle} · 2z: {bills.appliedRates.baseDay2}/
            {bills.appliedRates.baseNight2} · 3z: {bills.appliedRates.basePeak3}/
            {bills.appliedRates.baseHalfPeak3}/{bills.appliedRates.baseNight3} {dict.uahPerKwhUnit}.
          </p>
        </FormulaDetails>
      </section>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
        {/* 2. 2-Zone Meter Payback */}
        <section className="surface-card space-y-5 p-5 sm:p-6" aria-labelledby="payback-heading">
        <div className="flex items-center gap-3">
          <span className="step-badge" aria-hidden="true">
            2
          </span>
          <h2 id="payback-heading" className="text-lg font-bold sm:text-xl">
            {dict.paybackTitle}
          </h2>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {METER_COST_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() =>
                dispatch({
                  type: 'PATCH_TARIFFS',
                  patch: {
                    meterCostUah: p.costUah,
                    veteranDiscountUah: p.supportsVeteranDiscount
                      ? Math.min(t.veteranDiscountUah, p.maxVeteranDiscountUah)
                      : 0,
                  },
                })
              }
              className={
                t.meterCostUah === p.costUah
                  ? 'btn-chip btn-chip-active px-2.5 text-xs sm:text-sm'
                  : 'btn-chip px-2.5 text-xs sm:text-sm'
              }
            >
              {presetLabel(p.id)}
            </button>
          ))}
        </div>

        <div className="grid items-start gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="pb-cost" className="mb-1 block text-xs font-semibold text-muted">
              {dict.meterCostLabel}
            </label>
            <NumericInput
              id="pb-cost"
              min={0}
              max={100000}
              value={t.meterCostUah}
              onChange={(meterCostUah) =>
                dispatch({ type: 'PATCH_TARIFFS', patch: { meterCostUah } })
              }
            />
          </div>
          <div>
            <label htmlFor="pb-vet" className="mb-1 block text-xs font-semibold text-muted">
              {dict.veteranDiscountLabel}
              {vetMaxUah > 0 && matchedPreset?.supportsVeteranDiscount
                ? ` (≤ ${vetMaxUah} ${dict.uahUnit})`
                : ''}
            </label>
            {vetMaxUah === 0 ? (
              <input
                id="pb-vet"
                type="number"
                inputMode="decimal"
                disabled
                value={0}
                className="field-input cursor-not-allowed opacity-55"
              />
            ) : (
              <NumericInput
                id="pb-vet"
                min={0}
                max={vetMaxUah}
                value={effectiveVetUah}
                onChange={(veteranDiscountUah) =>
                  dispatch({
                    type: 'PATCH_TARIFFS',
                    patch: { veteranDiscountUah: Math.min(veteranDiscountUah, vetMaxUah) },
                  })
                }
              />
            )}
            {veteranExpired ? (
              <p className="mt-1 mb-0 text-[11px] text-muted">
                {dict.veteranExpiredNote}
              </p>
            ) : (
              veteranStatus === 'expiring_soon' &&
              (matchedPreset?.supportsVeteranDiscount || effectiveVetUah > 0) && (
                <p className="mt-1 mb-0 text-[11px] text-[var(--warn-title)]">
                  {dict.programExpiringSoonNote}
                </p>
              )
            )}
          </div>
        </div>

        <div className="surface-elevated flex flex-wrap items-baseline justify-between gap-2 p-3.5">
          <span className="text-sm font-semibold text-muted">{dict.paybackResultLabel}: </span>
          <span className="text-xl font-extrabold text-[var(--accent-primary)] tabular-nums">
            {payback.paybackMonths === null
              ? dict.paybackNever
              : payback.paybackMonths === 0
                ? dict.paybackImmediate
                : `${payback.paybackMonths.toFixed(2)} ${dict.paybackMonthsUnit}`}
          </span>
        </div>

        <FormulaDetails summary={dict.formulaToggleLabel}>
          <p className="tabular-nums">
            <code>(cost − discount) / saving</code> = {payback.effectiveCostUah.toFixed(2)} /{' '}
            {payback.monthlySavingUah.toFixed(2)} {dict.uahUnit}.
          </p>
        </FormulaDetails>
      </section>

      {/* 3. Synergy A+B: Arbitrage vs Night Recharge */}
      <section className="surface-card space-y-5 p-5 sm:p-6" aria-labelledby="synergy-heading">
        <div className="flex items-start gap-3">
          <span className="step-badge" aria-hidden="true">
            3
          </span>
          <div className="space-y-1.5">
            <h2 id="synergy-heading" className="text-lg font-bold sm:text-xl">
              {dict.synergyTitle}
            </h2>
            <p className="text-sm leading-relaxed text-muted">{dict.synergyTakeaway}</p>
          </div>
        </div>

        <div className="surface-elevated flex flex-wrap items-center justify-between gap-2 p-3 text-xs sm:text-sm">
          <span className="tabular-nums">
            <span className="text-muted">{dict.linkedStationLabel}: </span>
            <strong>
              {synergyWhPreview ? 'LiFePO4' : e.chemistry} · {synergyWhPreview ?? e.capacityWh}{' '}
              {whUnit}
            </strong>
            {synergyWhPreview !== null && (
              <span className="ml-2 text-xs text-muted">({dict.synergyPreviewBadge})</span>
            )}
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setSynergyWhPreview(1024);
                dispatch({
                  type: 'PATCH_SYNERGY',
                  patch: { stationPriceUah: 25000, ratedCycles: 3000 },
                });
              }}
              className={
                synergyWhPreview === 1024 && t.synergy.stationPriceUah === 25000
                  ? 'btn-chip btn-chip-active px-2.5 text-xs'
                  : 'btn-chip px-2.5 text-xs'
              }
            >
              {dict.synergyProfilePortableBtn}
            </button>
            <button
              type="button"
              onClick={() => {
                setSynergyWhPreview(5120);
                dispatch({
                  type: 'PATCH_SYNERGY',
                  patch: { stationPriceUah: 38500, ratedCycles: 6000 },
                });
              }}
              className={
                synergyWhPreview === 5120 && t.synergy.stationPriceUah === 38500
                  ? 'btn-chip btn-chip-active px-2.5 text-xs'
                  : 'btn-chip px-2.5 text-xs'
              }
            >
              {dict.synergyProfileStationaryBtn}
            </button>
            {synergyWhPreview !== null && (
              <button
                type="button"
                onClick={() => setSynergyWhPreview(null)}
                className="btn-secondary px-2.5 py-1.5 text-xs"
              >
                {dict.resetDefaults}
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                dispatch({ type: 'SET_TAB', tab: 'energy' });
                window.requestAnimationFrame(() => {
                  document.getElementById('station-heading')?.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start',
                  });
                });
              }}
              className="btn-secondary px-3 py-1.5 text-xs"
            >
              {dict.editInEnergyBtn}
            </button>
          </div>
        </div>

        <div className="grid items-end gap-3 sm:grid-cols-3">
          <div>
            <label htmlFor="syn-price" className="mb-1 block text-xs font-semibold text-muted">
              {dict.stationPriceLabel}
            </label>
            <NumericInput
              id="syn-price"
              min={500}
              max={1000000}
              step={500}
              value={t.synergy.stationPriceUah}
              onChange={(stationPriceUah) =>
                dispatch({ type: 'PATCH_SYNERGY', patch: { stationPriceUah } })
              }
            />
          </div>
          <div>
            <label htmlFor="syn-cyc" className="mb-1 block text-xs font-semibold text-muted">
              {dict.ratedCyclesLabel}
            </label>
            <NumericInput
              id="syn-cyc"
              min={100}
              max={20000}
              step={100}
              value={t.synergy.ratedCycles}
              onChange={(ratedCycles) =>
                dispatch({ type: 'PATCH_SYNERGY', patch: { ratedCycles } })
              }
            />
          </div>
          <div>
            <label htmlFor="syn-soh" className="mb-1 block text-xs font-semibold text-muted">
              {dict.avgSohLabel}
            </label>
            <NumericInput
              id="syn-soh"
              min={0.5}
              max={1}
              step={0.01}
              value={t.synergy.avgSoh}
              onChange={(avgSoh) => dispatch({ type: 'PATCH_SYNERGY', patch: { avgSoh } })}
            />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="surface-elevated flex flex-col justify-between p-3.5">
            <div className="text-xs text-muted">{dict.roundTripEffLabel}</div>
            <div className="mt-1 text-lg font-extrabold tabular-nums">
              {(synergy.roundTripEff * 100).toFixed(2)}%
            </div>
          </div>
          <div className="surface-elevated flex flex-col justify-between p-3.5">
            <div className="text-xs text-muted">{dict.degradationCostLabel}</div>
            <div className="mt-1 text-lg font-extrabold tabular-nums">
              {synergy.degradationUahPerKwh.toFixed(2)} {dict.uahPerKwhUnit}
            </div>
          </div>
          <div
            className={
              synergy.arbitrageNetUahPerKwh < 0
                ? 'alert-danger flex flex-col justify-between'
                : 'alert-ok flex flex-col justify-between'
            }
          >
            <div className="text-xs font-semibold">{dict.arbitrageNetLabel}</div>
            <div className="mt-1 text-lg font-extrabold tabular-nums">
              {synergy.arbitrageNetUahPerKwh >= 0 ? '+' : ''}
              {synergy.arbitrageNetUahPerKwh.toFixed(2)} {dict.uahPerKwhUnit}
            </div>
          </div>
          <div className="alert-ok flex flex-col justify-between">
            <div className="text-xs font-semibold">{dict.nightRechargeSavingLabel}</div>
            <div className="mt-1 text-lg font-extrabold tabular-nums">
              +{synergy.nightRechargeSavingUahPerKwh.toFixed(2)} {dict.uahPerKwhUnit}
            </div>
          </div>
        </div>

        <FormulaDetails summary={dict.formulaToggleLabel}>
          <p>
            <code>η_RT = chgEff × invEff</code>;{' '}
            <code>C_deg = price / (kWh × cycles × DoD × avgSoH × invEff)</code>
          </p>
          <p className="tabular-nums">
            {dict.arbitrageGrossLabel}: {synergy.arbitrageGrossGainUahPerKwh.toFixed(2)}{' '}
            {dict.uahPerKwhUnit} · {dict.nightRechargeSavingLabel}: +
            {synergy.nightRechargeSavingUahPerKwh.toFixed(2)} {dict.uahPerKwhUnit}.
          </p>
        </FormulaDetails>
      </section>

      {/* 4 (v5.5): TCO 1 kWh Comparison & CMU No. 673 / 1407 Household Energy Credit */}
      <section className="surface-card space-y-5 p-5 sm:p-6" aria-labelledby="tco-heading">
        <div className="flex items-start gap-3">
          <span className="step-badge" aria-hidden="true">
            4
          </span>
          <div className="space-y-1">
            <h2 id="tco-heading" className="text-lg font-bold sm:text-xl">
              {dict.tcoTitle}
            </h2>
            <p className="text-sm leading-relaxed text-muted">{dict.tcoSubtitle}</p>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label htmlFor="tco-inv-p" className="mb-1 block text-xs font-semibold text-muted">
              {dict.tcoInvPriceLabel}
            </label>
            <NumericInput
              id="tco-inv-p"
              min={1000}
              max={1000000}
              step={1000}
              value={tcoInvPrice}
              onChange={setTcoInvPrice}
            />
          </div>
          <div>
            <label htmlFor="tco-inv-wh" className="mb-1 block text-xs font-semibold text-muted">
              {dict.tcoInvCapLabel}
            </label>
            <NumericInput
              id="tco-inv-wh"
              min={500}
              max={50000}
              step={100}
              value={tcoInvCapWh}
              onChange={setTcoInvCapWh}
            />
          </div>
          <div>
            <label htmlFor="tco-inv-cyc" className="mb-1 block text-xs font-semibold text-muted">
              {dict.tcoInvCyclesLabel}
            </label>
            <NumericInput
              id="tco-inv-cyc"
              min={200}
              max={15000}
              step={100}
              value={tcoInvCycles}
              onChange={setTcoInvCycles}
            />
          </div>
          <div>
            <label htmlFor="tco-fuel" className="mb-1 block text-xs font-semibold text-muted">
              {dict.tcoFuelPriceLabel}
            </label>
            <NumericInput
              id="tco-fuel"
              min={10}
              max={300}
              step={1}
              value={tcoFuelPrice}
              onChange={setTcoFuelPrice}
            />
          </div>
          <div>
            <label htmlFor="tco-burn" className="mb-1 block text-xs font-semibold text-muted">
              {dict.tcoGenBurnLabel}
            </label>
            <NumericInput
              id="tco-burn"
              min={0.2}
              max={15}
              step={0.1}
              value={tcoGenBurn}
              onChange={setTcoGenBurn}
            />
          </div>
          <div>
            <label htmlFor="tco-maint" className="mb-1 block text-xs font-semibold text-muted">
              {dict.tcoGenMaintLabel}
            </label>
            <NumericInput
              id="tco-maint"
              min={0}
              max={500}
              step={1}
              value={tcoGenMaint}
              onChange={setTcoGenMaint}
            />
          </div>
          <div>
            <label htmlFor="tco-gload" className="mb-1 block text-xs font-semibold text-muted">
              {dict.tcoGenLoadKwLabel}
            </label>
            <NumericInput
              id="tco-gload"
              min={0.2}
              max={20}
              step={0.1}
              value={tcoGenLoadKw}
              onChange={setTcoGenLoadKw}
            />
          </div>
          <div>
            <label htmlFor="tco-gbatt" className="mb-1 block text-xs font-semibold text-muted">
              {dict.tcoGenToBattKwLabel}
            </label>
            <NumericInput
              id="tco-gbatt"
              min={0.2}
              max={10}
              step={0.1}
              value={tcoGenToBattKw}
              onChange={setTcoGenToBattKw}
            />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <div className="surface-elevated p-3.5">
            <div className="text-xs text-muted">{dict.tcoGridDayResult}</div>
            <div className="mt-1 text-lg font-extrabold tabular-nums">
              {tco.gridDayUahPerKwh.toFixed(2)} {dict.uahPerKwhUnit}
            </div>
            <div className="text-xs text-muted tabular-nums">
              {dict.tcoGridNightResult}: {tco.gridNightUahPerKwh.toFixed(2)} {dict.uahPerKwhUnit}
            </div>
          </div>
          <div className="metric-hero">
            <div className="text-xs text-muted">{dict.tcoStationResult}</div>
            <div className="mt-1 text-lg font-extrabold tabular-nums">
              {tco.stationUahPerKwh.toFixed(2)} {dict.uahPerKwhUnit}
            </div>
            <div className="text-xs text-muted tabular-nums">
              {dict.tcoInverterResult}: {tco.inverterSetUahPerKwh.toFixed(2)} {dict.uahPerKwhUnit}
            </div>
          </div>
          <div className="metric-hero-accent">
            <div className="text-xs font-semibold text-[var(--accent-primary)]">
              {dict.tcoGenDirectResult}
            </div>
            <div className="mt-1 text-lg font-extrabold text-[var(--accent-primary)] tabular-nums">
              {tco.generatorDirectUahPerKwh.toFixed(2)} {dict.uahPerKwhUnit}
            </div>
            <div className="text-xs text-muted tabular-nums">
              {dict.tcoHybridResult}: {tco.hybridGenStationUahPerKwh.toFixed(2)} {dict.uahPerKwhUnit}
            </div>
          </div>
        </div>

        <p className="text-xs leading-relaxed text-muted">{dict.tcoDisclaimer}</p>

        {/* CMU No. 673 / 1407 Household Credit Helper */}
        <div className="space-y-4 border-t border-[var(--border-subtle)] pt-4">
          <div className="space-y-1">
            <h3 className="text-base font-bold">{dict.credit673Title}</h3>
            <p className="text-xs leading-relaxed text-muted">{dict.credit673Subtitle}</p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label htmlFor="cr-prin" className="mb-1 block text-xs font-semibold text-muted">
                {dict.creditPrincipalLabel}
              </label>
              <NumericInput
                id="cr-prin"
                min={10000}
                max={1000000}
                step={10000}
                value={crPrincipal}
                onChange={setCrPrincipal}
              />
            </div>
            <div>
              <label htmlFor="cr-term" className="mb-1 block text-xs font-semibold text-muted">
                {dict.creditTermLabel}
              </label>
              <NumericInput
                id="cr-term"
                min={1}
                max={120}
                step={6}
                value={crTermMo}
                onChange={setCrTermMo}
              />
            </div>
            <div>
              <label htmlFor="cr-rate" className="mb-1 block text-xs font-semibold text-muted">
                {dict.creditRateLabel}
              </label>
              <select
                id="cr-rate"
                value={crRate}
                onChange={(ev) => setCrRate(Number(ev.target.value) as CreditRatePct)}
                className="field-input h-12 py-0"
              >
                <option value={0}>0%</option>
                <option value={5}>5%</option>
                <option value={7}>7%</option>
              </select>
            </div>
            <div>
              <label htmlFor="cr-area" className="mb-1 block text-xs font-semibold text-muted">
                {dict.creditAreaLabel}
              </label>
              <NumericInput
                id="cr-area"
                min={10}
                max={1000}
                step={5}
                value={crAreaM2}
                onChange={setCrAreaM2}
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="cr-tier" className="mb-1 block text-xs font-semibold text-muted">
                {dict.creditTierLabel}
              </label>
              <select
                id="cr-tier"
                value={crTier}
                onChange={(ev) =>
                  setCrTier(Number(ev.target.value) as CreditCompensationTierPct)
                }
                className="field-input h-12 py-0"
              >
                <option value={0}>{dict.creditTierNone}</option>
                <option value={20}>{dict.creditTierGen}</option>
                <option value={25}>{dict.creditTierSolar}</option>
                <option value={30}>{dict.creditTierHybrid}</option>
              </select>
            </div>
            <label className="tap-target flex cursor-pointer items-center gap-2 text-xs font-semibold sm:pt-5">
              <input
                type="checkbox"
                checked={crNoGreen}
                onChange={(ev) => setCrNoGreen(ev.target.checked)}
                className="h-5 w-5"
              />
              <span>{dict.creditNoGreenLabel}</span>
            </label>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="surface-elevated p-3">
              <div className="text-xs text-muted">{dict.creditGrantResult}</div>
              <div className="mt-1 text-base font-extrabold tabular-nums">
                {credit673.compensationGrantUah.toLocaleString('uk-UA')} {dict.uahUnit}
              </div>
            </div>
            <div className="surface-elevated p-3">
              <div className="text-xs text-muted">{dict.creditNetResult}</div>
              <div className="mt-1 text-base font-extrabold tabular-nums">
                {credit673.netPrincipalUah.toLocaleString('uk-UA')} {dict.uahUnit}
              </div>
            </div>
            <div className="metric-hero-accent p-3">
              <div className="text-xs font-semibold text-[var(--accent-primary)]">
                {dict.creditMonthlyResult}
              </div>
              <div className="mt-1 text-lg font-extrabold text-[var(--accent-primary)] tabular-nums">
                {credit673.monthlyPaymentUah.toFixed(0)} {dict.uahUnit}
              </div>
            </div>
            <div className="surface-elevated p-3">
              <div className="text-xs text-muted">{dict.creditTotalResult}</div>
              <div className="mt-1 text-base font-extrabold tabular-nums">
                {credit673.totalPaidUah.toFixed(0)} {dict.uahUnit}
              </div>
            </div>
          </div>

          <div
            className={
              credit673.eligible
                ? 'alert-ok text-xs font-semibold'
                : 'alert-warn space-y-1 text-xs font-semibold'
            }
            role="status"
          >
            {credit673.eligible ? (
              <p>{dict.creditEligibleOk}</p>
            ) : (
              <ul className="list-disc space-y-1 pl-4">
                {credit673.issues.includes('AREA_OVER_300_M2') && <li>{dict.creditWarnArea}</li>}
                {credit673.issues.includes('GREEN_TARIFF_CONFLICT') && <li>{dict.creditWarnGreen}</li>}
                {credit673.issues.includes('PRINCIPAL_OVER_480K') && (
                  <li>{dict.creditWarnPrincipal}</li>
                )}
              </ul>
            )}
          </div>
        </div>
      </section>
      </div>
    </div>
  );
}
