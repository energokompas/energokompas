import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { getProgramExpiryStatus } from '../../core/config/programs.js';
import type { OsbbDict } from '../../core/i18n/osbb/types.js';
import { encodeSnapshotHash } from '../../core/state/index.js';
import {
  calcOsbbGenCost,
  calcOsbbShare,
  estimateOsbbBackupNeeds,
  formatGenChatText,
  formatPostOutageMemoText,
  formatShareChatText,
  validateOsbbGeneratorSite,
  type OsbbFuelInputMode,
  type OsbbGrantDeliveryMode,
  type OsbbGrantMode,
  type OsbbMaintMode,
  type OsbbReserveMode,
  type OsbbShareMode,
} from '../../core/v2/index.js';
import { AlertBanner } from '../app/AlertBanner.js';
import { shareOrCopyText } from '../app/inAppWebView.js';
import { NumericInput } from '../app/NumericInput.js';
import { triggerScopedPrint, type PrintBlockedReason } from '../app/printTarget.js';
import { useApp } from '../app/stateContext.js';

export type OsbbHubSubTab = 'planner' | 'share' | 'gen';

async function loadOsbbDict(locale: 'uk' | 'ru' | 'en'): Promise<OsbbDict> {
  if (locale === 'ru') return (await import('../../core/i18n/osbb/ru.js')).osbbRu;
  if (locale === 'en') return (await import('../../core/i18n/osbb/en.js')).osbbEn;
  return (await import('../../core/i18n/osbb/uk.js')).osbbUk;
}

function fmtUahFromKop(kop: number, decimals = 0): string {
  if (decimals === 0) return String(Math.round(kop / 100));
  const whole = Math.floor(kop / 100);
  const frac = String(Math.abs(kop % 100)).padStart(2, '0');
  return `${whole}.${frac}`;
}

export default function OsbbToolsHub({
  initialSubTab = 'share',
}: {
  readonly initialSubTab?: OsbbHubSubTab;
}) {
  const { state, dispatch, dict: appDict, todayIso, lastPresetId } = useApp();
  const [osbbDict, setOsbbDict] = useState<OsbbDict | null>(null);
  const isSimple = state.uiMode === 'simple';
  const svitlodimStatus = getProgramExpiryStatus('svitlodim_2026_deadline', todayIso, 14);

  const [subTab, setSubTab] = useState<OsbbHubSubTab>(initialSubTab);
  const [printSlot, setPrintSlot] = useState<HTMLElement | null>(null);
  const [copiedId, setCopiedId] = useState<'share' | 'gen' | 'post5' | null>(null);
  const [fallbackPreview, setFallbackPreview] = useState<string | null>(null);
  const [transferredNote, setTransferredNote] = useState(false);
  const [printBlockedReason, setPrintBlockedReason] = useState<PrintBlockedReason | null>(null);

  useEffect(() => {
    let cancelled = false;
    void loadOsbbDict(appDict.locale).then((d) => {
      if (!cancelled) setOsbbDict(d);
    });
    return () => {
      cancelled = true;
    };
  }, [appDict.locale]);

  useEffect(() => {
    setPrintSlot(document.getElementById('ek-print-root'));
  }, []);

  useEffect(() => {
    if (lastPresetId === 'osbb-share') setSubTab('share');
    else if (lastPresetId === 'osbb-gen') setSubTab('gen');
  }, [lastPresetId]);

  const shareState = state.v2.osbbShare ?? {
    mode: 'area' as const,
    equipUah: 600_000,
    ancillaryUah: 60_000,
    grantMode: 'fixed' as const,
    grantValue: 200_000,
    reserveMode: 'additive' as const,
    reservePct: 10,
    residentialAreaM2: 5840,
    commercialAreaM2: 0,
    commercialCoeff: 1,
    unitsCount: 100,
    roundToWholeUah: false,
    customFlatM2: 60,
  };

  const genState = state.v2.osbbGen ?? {
    engineHours: 120,
    fuelInputMode: 'total_liters' as const,
    totalLiters: 696,
    litersPerHour: 5.8,
    fuelPriceUahPerL: 95,
    maintMode: 'actual' as const,
    actualMaintUah: 7500,
    serviceCostUah: 10_000,
    serviceIntervalH: 250,
    deliveryUah: 2500,
    includeCapex: false,
    genPriceUah: 500_000,
    genLifespanH: 10_000,
    mode: 'area' as const,
    effectiveAreaM2: 5840,
    unitsCount: 100,
  };

  const patchShare = (patch: Partial<typeof shareState>) => {
    dispatch({
      type: 'PATCH_V2',
      patch: { osbbShare: { ...shareState, ...patch } },
    });
  };

  const patchGen = (patch: Partial<typeof genState>) => {
    dispatch({
      type: 'PATCH_V2',
      patch: { osbbGen: { ...genState, ...patch } },
    });
  };

  const plannerState = state.v2.osbbPlanner;

  const patchPlanner = (patch: Partial<typeof plannerState>) => {
    dispatch({
      type: 'PATCH_V2',
      patch: { osbbPlanner: { ...plannerState, ...patch } },
    });
  };

  const plannerRes = estimateOsbbBackupNeeds({
    heatingPumpW: plannerState.heatW,
    waterPumpW: plannerState.waterW,
    waterPumpDutyPct: plannerState.dutyPct,
    stairwellLedW: plannerState.ledW,
    commsW: plannerState.commsW,
    outageHoursPerDay: plannerState.hours,
  });

  const siteState = state.v2.osbbSite ?? {
    groupTotalLiters: 60,
    spacingBetweenGensM: 1.5,
    distanceToWindowsDoorsM: 12,
    distanceToGarageStoreM: 8,
    garageFuelL: 30,
    garageOilKg: 5,
    dayDbA: 38,
    nightDbA: 28,
  };

  const patchSite = (patch: Partial<typeof siteState>) => {
    dispatch({
      type: 'PATCH_V2',
      patch: { osbbSite: { ...siteState, ...patch } },
    });
  };

  const shareRes = calcOsbbShare(shareState);
  const genRes = calcOsbbGenCost(genState);
  const siteCheck = validateOsbbGeneratorSite(siteState);

  if (!osbbDict) return null;

  const copyChat = async (kind: 'share' | 'gen' | 'post5', text: string) => {
    setFallbackPreview(null);
    const res = await shareOrCopyText({
      title: osbbDict.hubTitle,
      text,
    });
    if (res === 'copied' || res === 'shared') {
      setCopiedId(kind);
      return;
    }
    setFallbackPreview(text);
  };

  return (
    <div className="space-y-4">
      <div
        className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap [&>*:nth-child(3)]:col-span-2 sm:[&>*:nth-child(3)]:col-span-1"
        role="tablist"
        aria-label={osbbDict.hubTitle}
      >
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'share'}
          onClick={() => setSubTab('share')}
          className={subTab === 'share' ? 'btn-chip btn-chip-active px-3 text-xs' : 'btn-chip px-3 text-xs'}
        >
          {osbbDict.tabShare}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'gen'}
          onClick={() => setSubTab('gen')}
          className={subTab === 'gen' ? 'btn-chip btn-chip-active px-3 text-xs' : 'btn-chip px-3 text-xs'}
        >
          {osbbDict.tabGen}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'planner'}
          onClick={() => setSubTab('planner')}
          className={subTab === 'planner' ? 'btn-chip btn-chip-active px-3 text-xs' : 'btn-chip px-3 text-xs'}
        >
          {osbbDict.tabPlanner}
        </button>
      </div>

      {/* Subtab 1: OSBB Apartment Share Calculator */}
      {subTab === 'share' && (
        <div className="space-y-4">
          <h3 className="text-base font-bold">{osbbDict.shareTitle}</h3>

          <div className="flex flex-wrap gap-2">
            {(['area', 'equal'] as const).map((m: OsbbShareMode) => (
              <button
                key={m}
                type="button"
                onClick={() => patchShare({ mode: m })}
                className={
                  shareState.mode === m ? 'btn-chip btn-chip-active px-3 text-xs' : 'btn-chip px-3 text-xs'
                }
              >
                {m === 'area' ? osbbDict.shareModeArea : osbbDict.shareModeEqual}
              </button>
            ))}
          </div>

          {shareState.mode === 'equal' && (
            <div className="alert-warn text-xs leading-relaxed" role="note">
              {osbbDict.shareEqualWarn}
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="osbb-equip" className="mb-1 block text-xs font-semibold text-muted">
                {osbbDict.equipUahLabel}
              </label>
              <NumericInput
                id="osbb-equip"
                min={0}
                max={100_000_000}
                step={5000}
                value={shareState.equipUah}
                onChange={(equipUah) => patchShare({ equipUah })}
              />
            </div>
            <div>
              <label htmlFor="osbb-anc" className="mb-1 block text-xs font-semibold text-muted">
                {osbbDict.ancillaryUahLabel}
              </label>
              <NumericInput
                id="osbb-anc"
                min={0}
                max={100_000_000}
                step={1000}
                value={shareState.ancillaryUah}
                onChange={(ancillaryUah) => patchShare({ ancillaryUah })}
              />
            </div>
          </div>

          <div className="surface-elevated space-y-2 p-3">
            <div className="text-xs font-bold">{osbbDict.grantLabel}</div>
            <AlertBanner
              tier={svitlodimStatus === 'expired' ? 'warn' : 'info'}
              badge={svitlodimStatus === 'expired' ? appDict.alertBadgeWarn : appDict.alertBadgeInfo}
              title={osbbDict.svitlodimTitle}
            >
              <div className="space-y-1">
                {svitlodimStatus === 'expired' && (
                  <p className="font-semibold">{appDict.programExpiredBanner}</p>
                )}
                {svitlodimStatus === 'expiring_soon' && (
                  <p className="font-semibold">{appDict.programExpiringSoonNote}</p>
                )}
                <p>{osbbDict.svitlodimBudgetNotice}</p>
              </div>
            </AlertBanner>
            <AlertBanner
              tier="info"
              badge={appDict.alertBadgeInfo}
              title={osbbDict.greenDimChecklistTitle}
            >
              <p>{osbbDict.greenDimChecklistBody}</p>
            </AlertBanner>
            <div className="flex flex-wrap gap-1.5">
              {osbbDict.grantPresets.map((p) => {
                const active = shareState.grantMode === p.mode && shareState.grantValue === p.value;
                return (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => patchShare({ grantMode: p.mode, grantValue: p.value })}
                    className={
                      active ? 'btn-chip btn-chip-active px-2.5 text-xs' : 'btn-chip px-2.5 text-xs'
                    }
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>
            <div className="grid gap-2 pt-1 sm:grid-cols-2">
              <div className="flex flex-wrap gap-2">
                {(['fixed', 'percent'] as const).map((gm: OsbbGrantMode) => (
                  <button
                    key={gm}
                    type="button"
                    onClick={() => patchShare({ grantMode: gm })}
                    className={
                      shareState.grantMode === gm
                        ? 'btn-chip btn-chip-active px-2.5 text-xs'
                        : 'btn-chip px-2.5 text-xs'
                    }
                  >
                    {gm === 'fixed' ? osbbDict.grantFixedLabel : osbbDict.grantPercentLabel}
                  </button>
                ))}
              </div>
              <NumericInput
                id="osbb-grant-val"
                min={0}
                max={shareState.grantMode === 'percent' ? 100 : 100_000_000}
                step={shareState.grantMode === 'percent' ? 5 : 5000}
                value={shareState.grantValue}
                onChange={(grantValue) => patchShare({ grantValue })}
              />
            </div>
            <div className="space-y-1 pt-1">
              <div className="text-[11px] font-semibold text-muted">{osbbDict.grantDeliveryLabel}</div>
              <div className="flex flex-wrap gap-1.5">
                {(['upfront', 'post_credit_compensation'] as const).map((dm: OsbbGrantDeliveryMode) => (
                  <button
                    key={dm}
                    type="button"
                    onClick={() => patchShare({ grantDeliveryMode: dm })}
                    className={
                      (shareState.grantDeliveryMode ?? 'upfront') === dm
                        ? 'btn-chip btn-chip-active px-2.5 text-xs'
                        : 'btn-chip px-2.5 text-xs'
                    }
                  >
                    {dm === 'upfront' ? osbbDict.grantDeliveryUpfront : osbbDict.grantDeliveryPostComp}
                  </button>
                ))}
              </div>
            </div>
            <p className="text-[11px] text-muted">{osbbDict.ancillaryNote}</p>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <div className="mb-1 text-xs font-semibold text-muted">{osbbDict.reserveLabel}</div>
              <div className="flex flex-wrap gap-1.5">
                {(['additive', 'grossup'] as const).map((rm: OsbbReserveMode) => (
                  <button
                    key={rm}
                    type="button"
                    onClick={() => patchShare({ reserveMode: rm })}
                    className={
                      shareState.reserveMode === rm
                        ? 'btn-chip btn-chip-active px-2.5 text-xs'
                        : 'btn-chip px-2.5 text-xs'
                    }
                  >
                    {rm === 'additive' ? osbbDict.reserveAdditive : osbbDict.reserveGrossup}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label htmlFor="osbb-res-pct" className="mb-1 block text-xs font-semibold text-muted">
                {osbbDict.reservePctLabel}
              </label>
              <NumericInput
                id="osbb-res-pct"
                min={0}
                max={50}
                step={1}
                value={shareState.reservePct}
                onChange={(reservePct) => patchShare({ reservePct })}
              />
            </div>
            <div>
              <label htmlFor="osbb-custom-m2" className="mb-1 block text-xs font-semibold text-muted">
                {osbbDict.customFlatLabel}
              </label>
              <NumericInput
                id="osbb-custom-m2"
                min={1}
                max={2000}
                step={1}
                value={shareState.customFlatM2}
                onChange={(customFlatM2) => patchShare({ customFlatM2 })}
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {shareState.mode === 'area' ? (
              <div>
                <label htmlFor="osbb-area" className="mb-1 block text-xs font-semibold text-muted">
                  {osbbDict.areaLabel}
                </label>
                <NumericInput
                  id="osbb-area"
                  min={0}
                  max={1_000_000}
                  step={10}
                  value={shareState.residentialAreaM2}
                  onChange={(residentialAreaM2) => patchShare({ residentialAreaM2 })}
                />
                <p className="mt-1 mb-0 text-[11px] text-muted">{osbbDict.areaHint}</p>
              </div>
            ) : (
              <div>
                <label htmlFor="osbb-units" className="mb-1 block text-xs font-semibold text-muted">
                  {osbbDict.unitsLabel}
                </label>
                <NumericInput
                  id="osbb-units"
                  min={0}
                  max={10_000}
                  step={1}
                  value={shareState.unitsCount}
                  onChange={(unitsCount) => patchShare({ unitsCount: Math.floor(unitsCount) })}
                />
              </div>
            )}

            <div className="flex items-end">
              <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 text-xs font-semibold">
                <input
                  type="checkbox"
                  checked={shareState.roundToWholeUah}
                  onChange={(ev) => patchShare({ roundToWholeUah: ev.target.checked })}
                  className="h-5 w-5"
                />
                <span>{osbbDict.roundWholeLabel}</span>
              </label>
            </div>
          </div>

          {shareState.mode === 'area' && (
            <details className="surface-elevated p-3">
              <summary className="cursor-pointer text-xs font-bold">
                {osbbDict.commercialToggle}
              </summary>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="osbb-com-m2" className="mb-1 block text-xs text-muted">
                    {osbbDict.commercialAreaLabel}
                  </label>
                  <NumericInput
                    id="osbb-com-m2"
                    min={0}
                    max={1_000_000}
                    step={10}
                    value={shareState.commercialAreaM2}
                    onChange={(commercialAreaM2) => patchShare({ commercialAreaM2 })}
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="osbb-com-k" className="block text-xs text-muted">
                    {osbbDict.commercialCoeffLabel}
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {[1, 1.5, 2, 0].map((k) => (
                      <button
                        key={k}
                        type="button"
                        onClick={() => patchShare({ commercialCoeff: k })}
                        className={
                          shareState.commercialCoeff === k
                            ? 'btn-chip btn-chip-active px-2.5 text-xs'
                            : 'btn-chip px-2.5 text-xs'
                        }
                      >
                        {k}×
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </details>
          )}

          {!shareRes.valid ? (
            <div className="alert-danger text-sm font-semibold" role="alert">
              {shareRes.error === 'INVALID_UNITS' ? osbbDict.invalidUnits : osbbDict.invalidArea}
            </div>
          ) : (
            <div className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="metric-hero">
                  <div className="text-xs text-muted">{osbbDict.targetTotalLabel}</div>
                  <div className="text-lg font-extrabold tabular-nums">
                    {fmtUahFromKop(shareRes.targetKop)} {osbbDict.uahUnit}
                  </div>
                </div>
                <div className="metric-hero-accent">
                  <div className="text-xs font-semibold text-[var(--accent-primary)]">
                    {shareRes.mode === 'area' ? osbbDict.ratePerM2Label : osbbDict.perUnitLabel}
                  </div>
                  <div className="text-lg font-extrabold text-[var(--accent-primary)] tabular-nums">
                    {shareRes.mode === 'area'
                      ? `${fmtUahFromKop(shareRes.rateResKop, 2)} ${osbbDict.uahUnit}/${osbbDict.m2Unit}`
                      : `${fmtUahFromKop(shareRes.perUnitKop)} ${osbbDict.uahUnit}`}
                  </div>
                  {shareRes.mode === 'area' && shareState.commercialAreaM2 > 0 && (
                    <div className="text-[11px] text-muted tabular-nums">
                      {osbbDict.rateComLabel}: {fmtUahFromKop(shareRes.rateComKop, 2)} {osbbDict.uahUnit}/{osbbDict.m2Unit}
                    </div>
                  )}
                </div>
                <div className="metric-hero text-xs tabular-nums space-y-0.5">
                  <div>{osbbDict.flat1k}: <strong>≈{fmtUahFromKop(shareRes.share36Kop)} {osbbDict.uahUnit}</strong></div>
                  <div>{osbbDict.flat2k}: <strong>≈{fmtUahFromKop(shareRes.share54Kop)} {osbbDict.uahUnit}</strong></div>
                  <div>{osbbDict.flat3k}: <strong>≈{fmtUahFromKop(shareRes.share72Kop)} {osbbDict.uahUnit}</strong></div>
                  <div>{osbbDict.flatCustom} ({shareState.customFlatM2} {osbbDict.m2Unit}): <strong>≈{fmtUahFromKop(shareRes.shareCustomKop)} {osbbDict.uahUnit}</strong></div>
                </div>
              </div>

              <div className="text-xs text-muted tabular-nums">
                {osbbDict.surplusNotePrefix} +{fmtUahFromKop(shareRes.surplusKop, 2)} {osbbDict.uahUnit}
              </div>

              {shareRes.grossUpHighRisk && (
                <AlertBanner tier="warn" badge={appDict.alertBadgeWarn} role="status">
                  {osbbDict.grossUpHighRiskWarn}
                </AlertBanner>
              )}

              {shareRes.grantDeliveryMode === 'post_credit_compensation' && shareRes.grantKop > 0 && (
                <div className="alert-warn space-y-1 text-xs tabular-nums" role="status">
                  <div>
                    <strong>{osbbDict.upfrontBridgeLabel}:</strong>{' '}
                    {fmtUahFromKop(shareRes.upfrontTargetKop)} {osbbDict.uahUnit} (
                    {shareRes.mode === 'area'
                      ? `${fmtUahFromKop(shareRes.upfrontRateResKop, 2)} ${osbbDict.uahUnit}/${osbbDict.m2Unit}`
                      : `${fmtUahFromKop(shareRes.upfrontPerUnitKop)} ${osbbDict.uahUnit}`}
                    )
                  </div>
                  <div>
                    <strong>{osbbDict.netAfterGrantLabel}:</strong>{' '}
                    {fmtUahFromKop(shareRes.targetKop)} {osbbDict.uahUnit} (
                    {shareRes.mode === 'area'
                      ? `${fmtUahFromKop(shareRes.rateResKop, 2)} ${osbbDict.uahUnit}/${osbbDict.m2Unit}`
                      : `${fmtUahFromKop(shareRes.perUnitKop)} ${osbbDict.uahUnit}`}
                    )
                  </div>
                </div>
              )}

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => void copyChat('share', formatShareChatText(shareState, shareRes, appDict.locale))}
                  className="btn-primary text-xs sm:text-sm"
                  aria-live="polite"
                >
                  {copiedId === 'share' ? osbbDict.copiedChatBtn : osbbDict.copyChatBtn}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    triggerScopedPrint('osbb-share', (reason) => setPrintBlockedReason(reason))
                  }
                  className="btn-secondary text-xs sm:text-sm"
                >
                  {osbbDict.printA4Btn}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    void copyChat('post5', formatPostOutageMemoText(appDict.locale))
                  }
                  className="btn-secondary text-xs sm:text-sm"
                  aria-live="polite"
                >
                  {copiedId === 'post5' ? osbbDict.copiedChatBtn : osbbDict.postOutageCopyBtn}
                </button>
              </div>
            </div>
          )}

          {printBlockedReason && (
            <AlertBanner tier="warn" badge={appDict.alertBadgeWarn}>
              <div className="space-y-2">
                <p>
                  {printBlockedReason === 'webview'
                    ? appDict.webViewPrintBlockedHint
                    : appDict.iosPrintBlockedHint}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    const url = `${window.location.origin}/${appDict.locale}/${encodeSnapshotHash(state)}`;
                    void navigator.clipboard?.writeText(url);
                  }}
                  className="btn-secondary text-xs"
                >
                  {appDict.copySnapshotSafariBtn}
                </button>
              </div>
            </AlertBanner>
          )}

          <AlertBanner
            tier="info"
            badge={appDict.alertBadgeInfo}
            detailsLabel={appDict.legalDetailsToggle}
            detailsContent={
              <ul className="list-disc space-y-1 pl-4">
                <li>{osbbDict.legalDisclaimer}</li>
                <li>{osbbDict.firstFloorRule}</li>
                <li>{osbbDict.sc914Note}</li>
              </ul>
            }
          >
            {osbbDict.legalOneLiner}
          </AlertBanner>
        </div>
      )}

      {/* Subtab 2: OSBB Generator 1h Operating Cost Report */}
      {subTab === 'gen' && (
        <div className="space-y-4">
          <h3 className="text-base font-bold">{osbbDict.genTitle}</h3>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="osbb-gen-hrs" className="mb-1 block text-xs font-semibold text-muted">
                {osbbDict.genHoursLabel}
              </label>
              <NumericInput
                id="osbb-gen-hrs"
                min={0}
                max={100_000}
                step={5}
                value={genState.engineHours}
                onChange={(engineHours) => patchGen({ engineHours })}
              />
            </div>
            <div>
              <label htmlFor="osbb-gen-price-l" className="mb-1 block text-xs font-semibold text-muted">
                {osbbDict.genFuelPriceLabel}
              </label>
              <NumericInput
                id="osbb-gen-price-l"
                min={0}
                max={500}
                step={1}
                value={genState.fuelPriceUahPerL}
                onChange={(fuelPriceUahPerL) => patchGen({ fuelPriceUahPerL })}
              />
            </div>
            <div>
              <label htmlFor="osbb-gen-deliv" className="mb-1 block text-xs font-semibold text-muted">
                {osbbDict.genDeliveryLabel}
              </label>
              <NumericInput
                id="osbb-gen-deliv"
                min={0}
                max={1_000_000}
                step={100}
                value={genState.deliveryUah}
                onChange={(deliveryUah) => patchGen({ deliveryUah })}
              />
            </div>
          </div>

          <div className="surface-elevated space-y-2 p-3">
            <div className="flex flex-wrap gap-2">
              {(['total_liters', 'liters_per_hour'] as const).map((fm: OsbbFuelInputMode) => (
                <button
                  key={fm}
                  type="button"
                  onClick={() => patchGen({ fuelInputMode: fm })}
                  className={
                    genState.fuelInputMode === fm
                      ? 'btn-chip btn-chip-active px-2.5 text-xs'
                      : 'btn-chip px-2.5 text-xs'
                  }
                >
                  {fm === 'total_liters' ? osbbDict.genFuelModeTotal : osbbDict.genFuelModeRate}
                </button>
              ))}
            </div>
            {genState.fuelInputMode === 'total_liters' ? (
              <div>
                <label htmlFor="osbb-gen-totl" className="mb-1 block text-xs text-muted">
                  {osbbDict.genTotalLitersLabel}
                </label>
                <NumericInput
                  id="osbb-gen-totl"
                  min={0}
                  max={100_000}
                  step={10}
                  value={genState.totalLiters}
                  onChange={(totalLiters) => patchGen({ totalLiters })}
                />
              </div>
            ) : (
              <div>
                <label htmlFor="osbb-gen-lph" className="mb-1 block text-xs text-muted">
                  {osbbDict.genRateLphLabel}
                </label>
                <NumericInput
                  id="osbb-gen-lph"
                  min={0}
                  max={500}
                  step={0.2}
                  value={genState.litersPerHour}
                  onChange={(litersPerHour) => patchGen({ litersPerHour })}
                />
              </div>
            )}
          </div>

          <div className="surface-elevated space-y-2 p-3">
            <div className="flex flex-wrap gap-2">
              {(['actual', 'accrual'] as const).map((mm: OsbbMaintMode) => (
                <button
                  key={mm}
                  type="button"
                  onClick={() => patchGen({ maintMode: mm })}
                  className={
                    genState.maintMode === mm
                      ? 'btn-chip btn-chip-active px-2.5 text-xs'
                      : 'btn-chip px-2.5 text-xs'
                  }
                >
                  {mm === 'actual' ? osbbDict.genMaintModeActual : osbbDict.genMaintModeAccrual}
                </button>
              ))}
            </div>
            {genState.maintMode === 'actual' ? (
              <div>
                <label htmlFor="osbb-gen-mact" className="mb-1 block text-xs text-muted">
                  {osbbDict.genActualMaintLabel}
                </label>
                <NumericInput
                  id="osbb-gen-mact"
                  min={0}
                  max={1_000_000}
                  step={100}
                  value={genState.actualMaintUah}
                  onChange={(actualMaintUah) => patchGen({ actualMaintUah })}
                />
              </div>
            ) : (
              <div className="grid gap-2 sm:grid-cols-2">
                <div>
                  <label htmlFor="osbb-gen-scost" className="mb-1 block text-xs text-muted">
                    {osbbDict.genServiceCostLabel}
                  </label>
                  <NumericInput
                    id="osbb-gen-scost"
                    min={0}
                    max={1_000_000}
                    step={500}
                    value={genState.serviceCostUah}
                    onChange={(serviceCostUah) => patchGen({ serviceCostUah })}
                  />
                </div>
                <div>
                  <label htmlFor="osbb-gen-sint" className="mb-1 block text-xs text-muted">
                    {osbbDict.genServiceIntervalLabel}
                  </label>
                  <NumericInput
                    id="osbb-gen-sint"
                    min={1}
                    max={10_000}
                    step={50}
                    value={genState.serviceIntervalH}
                    onChange={(serviceIntervalH) => patchGen({ serviceIntervalH })}
                  />
                </div>
              </div>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="osbb-gen-area" className="mb-1 block text-xs font-semibold text-muted">
                {osbbDict.areaLabel}
              </label>
              <NumericInput
                id="osbb-gen-area"
                min={0}
                max={1_000_000}
                step={10}
                value={genState.effectiveAreaM2}
                onChange={(effectiveAreaM2) => patchGen({ effectiveAreaM2 })}
              />
            </div>
            <div className="space-y-2">
              <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 text-xs font-semibold">
                <input
                  type="checkbox"
                  checked={genState.includeCapex}
                  onChange={(ev) => patchGen({ includeCapex: ev.target.checked })}
                  className="h-5 w-5"
                />
                <span>{isSimple ? osbbDict.genCapexSimpleToggle : osbbDict.genCapexToggle}</span>
              </label>
              {genState.includeCapex && (
                <div className="space-y-2">
                  <div className="alert-warn text-xs">{osbbDict.genCapexWarn}</div>
                  <div className="grid gap-2 sm:grid-cols-2">
                    <div>
                      <label htmlFor="osbb-cap-p" className="mb-1 block text-xs text-muted">
                        {osbbDict.genPriceLabel}
                      </label>
                      <NumericInput
                        id="osbb-cap-p"
                        min={0}
                        max={50_000_000}
                        step={10_000}
                        value={genState.genPriceUah}
                        onChange={(genPriceUah) => patchGen({ genPriceUah })}
                      />
                    </div>
                    <div>
                      <label htmlFor="osbb-cap-l" className="mb-1 block text-xs text-muted">
                        {osbbDict.genLifespanLabel}
                      </label>
                      <NumericInput
                        id="osbb-cap-l"
                        min={100}
                        max={100_000}
                        step={500}
                        value={genState.genLifespanH}
                        onChange={(genLifespanH) => patchGen({ genLifespanH })}
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {!genRes.valid ? (
            <div className="alert-danger text-sm font-semibold" role="alert">
              {osbbDict.invalidHours}
            </div>
          ) : (
            <div className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="metric-hero-accent">
                  <div className="text-xs font-semibold text-[var(--accent-primary)]">
                    {osbbDict.genCostPerHourLabel}
                  </div>
                  <div className="text-lg font-extrabold text-[var(--accent-primary)] tabular-nums">
                    {fmtUahFromKop(genRes.opexCostPerHourKop, 2)} {osbbDict.uahUnit}/{osbbDict.hoursUnit}
                  </div>
                </div>
                <div className="metric-hero">
                  <div className="text-xs text-muted">
                    {isSimple ? osbbDict.genOpexSimpleLabel : osbbDict.genOpexTotalLabel}
                  </div>
                  <div className="text-lg font-extrabold tabular-nums">
                    {fmtUahFromKop(genRes.opexTotalKop)} {osbbDict.uahUnit}
                  </div>
                  {genRes.capexKop > 0 && (
                    <div className="text-[11px] text-muted tabular-nums">
                      {osbbDict.genCapexTotalLabel}: {fmtUahFromKop(genRes.capexKop)} {osbbDict.uahUnit}
                    </div>
                  )}
                </div>
                <div className="metric-hero text-xs tabular-nums space-y-0.5">
                  <div>
                    {osbbDict.ratePerM2Label}:{' '}
                    <strong>
                      {fmtUahFromKop(genRes.ratePerM2Kop, 2)} {osbbDict.uahUnit}/{osbbDict.m2Unit}
                    </strong>
                  </div>
                  <div>{osbbDict.flat1k}: <strong>≈{fmtUahFromKop(genRes.share36Kop)} {osbbDict.uahUnit}</strong></div>
                  <div>{osbbDict.flat2k}: <strong>≈{fmtUahFromKop(genRes.share54Kop)} {osbbDict.uahUnit}</strong></div>
                  <div>{osbbDict.flat3k}: <strong>≈{fmtUahFromKop(genRes.share72Kop)} {osbbDict.uahUnit}</strong></div>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => void copyChat('gen', formatGenChatText(genState, genRes, appDict.locale))}
                  className="btn-primary text-xs sm:text-sm"
                  aria-live="polite"
                >
                  {copiedId === 'gen' ? osbbDict.copiedChatBtn : osbbDict.copyChatBtn}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    triggerScopedPrint('osbb-gen', (reason) => setPrintBlockedReason(reason))
                  }
                  className="btn-secondary text-xs sm:text-sm"
                >
                  {osbbDict.printA4Btn}
                </button>
              </div>

              {/* v3.2: OSBB Generator Site Validator (MIA 67 / 1417 & MOH 463 Noise) */}
              <details id="osbb-site-validator" className="surface-elevated overflow-hidden rounded-xl border border-[var(--border-hairline)] p-3">
                <summary className="cursor-pointer text-xs font-bold text-[var(--accent-link)]">
                  {osbbDict.genSiteTitle}
                </summary>
                <div className="mt-3 space-y-3">
                  <div className="grid gap-2 sm:grid-cols-4">
                    <div>
                      <label htmlFor="site-grp" className="mb-1 block text-xs text-muted">{osbbDict.genSiteGroupLLabel}</label>
                      <NumericInput id="site-grp" min={0} max={500} step={5} value={siteState.groupTotalLiters} onChange={(groupTotalLiters) => patchSite({ groupTotalLiters })} />
                    </div>
                    <div>
                      <label htmlFor="site-spc" className="mb-1 block text-xs text-muted">{osbbDict.genSiteSpacingLabel}</label>
                      <NumericInput id="site-spc" min={0} max={20} step={0.1} value={siteState.spacingBetweenGensM} onChange={(spacingBetweenGensM) => patchSite({ spacingBetweenGensM })} />
                    </div>
                    <div>
                      <label htmlFor="site-win" className="mb-1 block text-xs text-muted">{osbbDict.genSiteWinDistLabel}</label>
                      <NumericInput id="site-win" min={0} max={50} step={0.5} value={siteState.distanceToWindowsDoorsM} onChange={(distanceToWindowsDoorsM) => patchSite({ distanceToWindowsDoorsM })} />
                    </div>
                    <div>
                      <label htmlFor="site-gar" className="mb-1 block text-xs text-muted">{osbbDict.genSiteGarDistLabel}</label>
                      <NumericInput id="site-gar" min={0} max={50} step={0.5} value={siteState.distanceToGarageStoreM} onChange={(distanceToGarageStoreM) => patchSite({ distanceToGarageStoreM })} />
                    </div>
                    <div>
                      <label htmlFor="site-gfl" className="mb-1 block text-xs text-muted">{osbbDict.genSiteGarFuelLabel}</label>
                      <NumericInput id="site-gfl" min={0} max={500} step={5} value={siteState.garageFuelL} onChange={(garageFuelL) => patchSite({ garageFuelL })} />
                    </div>
                    <div>
                      <label htmlFor="site-oil" className="mb-1 block text-xs text-muted">{osbbDict.genSiteGarOilLabel}</label>
                      <NumericInput id="site-oil" min={0} max={100} step={1} value={siteState.garageOilKg} onChange={(garageOilKg) => patchSite({ garageOilKg })} />
                    </div>
                    <div>
                      <label htmlFor="site-ddb" className="mb-1 block text-xs text-muted">{osbbDict.genSiteDayDbLabel}</label>
                      <NumericInput id="site-ddb" min={20} max={110} step={1} value={siteState.dayDbA} onChange={(dayDbA) => patchSite({ dayDbA })} />
                    </div>
                    <div>
                      <label htmlFor="site-ndb" className="mb-1 block text-xs text-muted">{osbbDict.genSiteNightDbLabel}</label>
                      <NumericInput id="site-ndb" min={20} max={110} step={1} value={siteState.nightDbA} onChange={(nightDbA) => patchSite({ nightDbA })} />
                    </div>
                  </div>
                  <div className={siteCheck.overallOk ? 'alert-ok text-xs font-semibold' : 'alert-danger text-xs font-semibold'} role="status">
                    {siteCheck.overallOk ? osbbDict.genSiteOkBanner : osbbDict.genSiteWarnBanner}
                  </div>
                  <p className="text-[11px] leading-relaxed text-muted">{osbbDict.genSiteNormsNote}</p>
                </div>
              </details>
            </div>
          )}

          {printBlockedReason && (
            <AlertBanner tier="warn" badge={appDict.alertBadgeWarn}>
              <div className="space-y-2">
                <p>
                  {printBlockedReason === 'webview'
                    ? appDict.webViewPrintBlockedHint
                    : appDict.iosPrintBlockedHint}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    const url = `${window.location.origin}/${appDict.locale}/${encodeSnapshotHash(state)}`;
                    void navigator.clipboard?.writeText(url);
                  }}
                  className="btn-secondary text-xs"
                >
                  {appDict.copySnapshotSafariBtn}
                </button>
              </div>
            </AlertBanner>
          )}

          <AlertBanner
            tier="info"
            badge={appDict.alertBadgeInfo}
            detailsLabel={appDict.legalDetailsToggle}
            detailsContent={
              <ul className="list-disc space-y-1 pl-4">
                <li>{osbbDict.legalDisclaimer}</li>
                <li>{osbbDict.firstFloorRule}</li>
                <li>{osbbDict.ipk4429Notice}</li>
              </ul>
            }
          >
            {osbbDict.legalOneLiner}
          </AlertBanner>
        </div>
      )}

      {/* Subtab 3: OSBB Rough Backup Planner (moved from EnergyTab) */}
      {subTab === 'planner' && (
        <div className="space-y-4">
          <p className="text-xs font-medium text-muted">{osbbDict.plannerSubtitle}</p>
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="osbb-heat" className="mb-1 block text-xs font-semibold text-muted">
                {osbbDict.heatPumpLabel}
              </label>
              <NumericInput
                id="osbb-heat"
                min={0}
                max={20000}
                step={50}
                value={plannerState.heatW}
                onChange={(heatW) => patchPlanner({ heatW })}
              />
            </div>
            <div>
              <label htmlFor="osbb-wat" className="mb-1 block text-xs font-semibold text-muted">
                {osbbDict.waterPumpLabel}
              </label>
              <NumericInput
                id="osbb-wat"
                min={0}
                max={20000}
                step={50}
                value={plannerState.waterW}
                onChange={(waterW) => patchPlanner({ waterW })}
              />
            </div>
            <div>
              <label htmlFor="osbb-duty" className="mb-1 block text-xs font-semibold text-muted">
                {osbbDict.dutyLabel}
              </label>
              <NumericInput
                id="osbb-duty"
                min={0}
                max={100}
                step={5}
                value={plannerState.dutyPct}
                onChange={(dutyPct) => patchPlanner({ dutyPct })}
              />
            </div>
            <div>
              <label htmlFor="osbb-led" className="mb-1 block text-xs font-semibold text-muted">
                {osbbDict.ledLabel}
              </label>
              <NumericInput
                id="osbb-led"
                min={0}
                max={5000}
                step={10}
                value={plannerState.ledW}
                onChange={(ledW) => patchPlanner({ ledW })}
              />
            </div>
            <div>
              <label htmlFor="osbb-comm" className="mb-1 block text-xs font-semibold text-muted">
                {osbbDict.commsLabel}
              </label>
              <NumericInput
                id="osbb-comm"
                min={0}
                max={2000}
                step={10}
                value={plannerState.commsW}
                onChange={(commsW) => patchPlanner({ commsW })}
              />
            </div>
            <div>
              <label htmlFor="osbb-hrs" className="mb-1 block text-xs font-semibold text-muted">
                {osbbDict.hoursLabel}
              </label>
              <NumericInput
                id="osbb-hrs"
                min={1}
                max={24}
                step={1}
                value={plannerState.hours}
                onChange={(hours) => patchPlanner({ hours })}
              />
            </div>
          </div>

          <div className="metric-hero text-sm font-bold tabular-nums">
            <div className="text-xs font-normal text-muted">{osbbDict.plannerResultLabel}</div>
            <div>
              {plannerRes.avgLoadW.toFixed(0)} {osbbDict.wattsUnit} ·{' '}
              {plannerRes.dailyEnergyKwh.toFixed(1)}{' '}
              {appDict.locale === 'uk' ? 'кВт·год' : appDict.locale === 'ru' ? 'кВт·ч' : 'kWh'} · ~
              {plannerRes.suggestedBatteryKwh.toFixed(1)}{' '}
              {appDict.locale === 'uk' ? 'кВт·год' : appDict.locale === 'ru' ? 'кВт·ч' : 'kWh'}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                patchGen({ engineHours: plannerState.hours * 10 });
                setTransferredNote(true);
                setSubTab('gen');
              }}
              className="btn-secondary text-xs"
            >
              {osbbDict.transferToGenBtn}
            </button>
            {transferredNote && <span className="text-xs text-muted">{osbbDict.transferDoneNote}</span>}
          </div>

          <p className="surface-elevated p-3 text-xs leading-relaxed text-muted">
            {osbbDict.plannerDisclaimer}
          </p>
        </div>
      )}

      {fallbackPreview && (
        <div className="surface-elevated space-y-2 p-3">
          <div className="text-xs font-bold">{osbbDict.copyFallbackHint}</div>
          <pre className="select-all whitespace-pre-wrap text-xs">{fallbackPreview}</pre>
        </div>
      )}

      {/* CSP-safe A4 Print Surfaces Portal (strict #000 on #FFF, 60+ typography) */}
      {printSlot &&
        createPortal(
          <>
            {shareRes.valid && (
              <div data-print-surface="osbb-share" className="osbb-print-sheet hidden">
                <div className="osbb-print-head">
                  <h2>{osbbDict.printHeader}</h2>
                  <p>{osbbDict.printBuildingDateLine}</p>
                </div>
                <div className="osbb-print-hero">
                  <div>
                    <span>{osbbDict.targetTotalLabel}</span>
                    <strong>{fmtUahFromKop(shareRes.targetKop)} {osbbDict.uahUnit}</strong>
                  </div>
                  <div>
                    <span>{shareRes.mode === 'area' ? osbbDict.ratePerM2Label : osbbDict.perUnitLabel}</span>
                    <strong>
                      {shareRes.mode === 'area'
                        ? `${fmtUahFromKop(shareRes.rateResKop, 2)} ${osbbDict.uahUnit}/${osbbDict.m2Unit}`
                        : `${fmtUahFromKop(shareRes.perUnitKop)} ${osbbDict.uahUnit}`}
                    </strong>
                  </div>
                  <div>
                    <span>{osbbDict.flat2k}</span>
                    <strong>~{fmtUahFromKop(shareRes.share54Kop)} {osbbDict.uahUnit}</strong>
                  </div>
                </div>
                <p className="osbb-print-formula">
                  <strong>{osbbDict.printFormulaLabel}:</strong>{' '}
                  {fmtUahFromKop(shareRes.targetKop)} ÷{' '}
                  {shareRes.mode === 'area' ? `${shareRes.totalAreaM2} ${osbbDict.m2Unit}` : `${shareState.unitsCount}`}{' '}
                  ={' '}
                  {shareRes.mode === 'area'
                    ? `${fmtUahFromKop(shareRes.rateResKop, 2)} ${osbbDict.uahUnit}/${osbbDict.m2Unit}`
                    : `${fmtUahFromKop(shareRes.perUnitKop)} ${osbbDict.uahUnit}`}
                </p>
                <table className="osbb-print-table">
                  <tbody>
                    <tr><td>{osbbDict.flat1k}</td><td>~{fmtUahFromKop(shareRes.share36Kop)} {osbbDict.uahUnit}</td></tr>
                    <tr><td>{osbbDict.flat2k}</td><td>~{fmtUahFromKop(shareRes.share54Kop)} {osbbDict.uahUnit}</td></tr>
                    <tr><td>{osbbDict.flat3k}</td><td>~{fmtUahFromKop(shareRes.share72Kop)} {osbbDict.uahUnit}</td></tr>
                    <tr><td>{osbbDict.flatCustom} ({shareState.customFlatM2} {osbbDict.m2Unit})</td><td>~{fmtUahFromKop(shareRes.shareCustomKop)} {osbbDict.uahUnit}</td></tr>
                  </tbody>
                </table>
                <ul className="osbb-print-memo">
                  <li>{osbbDict.firstFloorRule}</li>
                  <li>{osbbDict.ancillaryNote}</li>
                  <li>{osbbDict.surplusNotePrefix} +{fmtUahFromKop(shareRes.surplusKop, 2)} {osbbDict.uahUnit}</li>
                </ul>
                <div className="osbb-print-footer">{osbbDict.printAntifishingFooter}</div>
                <div className="flex items-center gap-3 pt-2">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="-2 -2 29 29"
                    width="64"
                    height="64"
                    role="img"
                    aria-label="QR: https://energokompas.org/uk/"
                  >
                    <rect x="-2" y="-2" width="29" height="29" fill="#fff" />
                    <path
                      fill="#000"
                      d="M0,0h7v1h-7zM9,0h1v1h-1zM14,0h1v1h-1zM16,0h1v1h-1zM18,0h7v1h-7zM0,1h1v1h-1zM6,1h1v1h-1zM8,1h2v1h-2zM11,1h2v1h-2zM15,1h2v1h-2zM18,1h1v1h-1zM24,1h1v1h-1zM0,2h1v1h-1zM2,2h3v1h-3zM6,2h1v1h-1zM9,2h3v1h-3zM15,2h2v1h-2zM18,2h1v1h-1zM20,2h3v1h-3zM24,2h1v1h-1zM0,3h1v1h-1zM2,3h3v1h-3zM6,3h1v1h-1zM8,3h2v1h-2zM11,3h4v1h-4zM18,3h1v1h-1zM20,3h3v1h-3zM24,3h1v1h-1zM0,4h1v1h-1zM2,4h3v1h-3zM6,4h1v1h-1zM10,4h1v1h-1zM12,4h1v1h-1zM16,4h1v1h-1zM18,4h1v1h-1zM20,4h3v1h-3zM24,4h1v1h-1zM0,5h1v1h-1zM6,5h1v1h-1zM8,5h1v1h-1zM10,5h1v1h-1zM15,5h2v1h-2zM18,5h1v1h-1zM24,5h1v1h-1zM0,6h7v1h-7zM8,6h1v1h-1zM10,6h1v1h-1zM12,6h1v1h-1zM14,6h1v1h-1zM16,6h1v1h-1zM18,6h7v1h-7zM11,7h1v1h-1zM14,7h1v1h-1zM16,7h1v1h-1zM0,8h5v1h-5zM6,8h9v1h-9zM17,8h1v1h-1zM19,8h1v1h-1zM21,8h1v1h-1zM23,8h1v1h-1zM0,9h1v1h-1zM3,9h3v1h-3zM8,9h2v1h-2zM11,9h2v1h-2zM14,9h1v1h-1zM16,9h1v1h-1zM19,9h1v1h-1zM23,9h1v1h-1zM0,10h3v1h-3zM5,10h3v1h-3zM9,10h1v1h-1zM13,10h1v1h-1zM15,10h3v1h-3zM19,10h1v1h-1zM21,10h1v1h-1zM23,10h2v1h-2zM0,11h1v1h-1zM2,11h1v1h-1zM5,11h1v1h-1zM8,11h5v1h-5zM14,11h1v1h-1zM19,11h1v1h-1zM24,11h1v1h-1zM2,12h2v1h-2zM6,12h4v1h-4zM11,12h3v1h-3zM17,12h2v1h-2zM20,12h1v1h-1zM22,12h3v1h-3zM0,13h2v1h-2zM5,13h1v1h-1zM8,13h1v1h-1zM10,13h2v1h-2zM13,13h1v1h-1zM16,13h1v1h-1zM19,13h1v1h-1zM21,13h1v1h-1zM23,13h1v1h-1zM0,14h1v1h-1zM3,14h1v1h-1zM6,14h1v1h-1zM9,14h2v1h-2zM13,14h9v1h-9zM23,14h2v1h-2zM0,15h1v1h-1zM2,15h1v1h-1zM4,15h2v1h-2zM7,15h1v1h-1zM16,15h5v1h-5zM24,15h1v1h-1zM0,16h1v1h-1zM2,16h1v1h-1zM6,16h3v1h-3zM13,16h2v1h-2zM16,16h5v1h-5zM22,16h1v1h-1zM8,17h2v1h-2zM11,17h1v1h-1zM13,17h1v1h-1zM15,17h2v1h-2zM20,17h2v1h-2zM0,18h7v1h-7zM8,18h3v1h-3zM13,18h2v1h-2zM16,18h1v1h-1zM18,18h1v1h-1zM20,18h1v1h-1zM22,18h3v1h-3zM0,19h1v1h-1zM6,19h1v1h-1zM9,19h1v1h-1zM11,19h1v1h-1zM14,19h1v1h-1zM16,19h1v1h-1zM20,19h2v1h-2zM24,19h1v1h-1zM0,20h1v1h-1zM2,20h3v1h-3zM6,20h1v1h-1zM8,20h1v1h-1zM10,20h11v1h-11zM22,20h2v1h-2zM0,21h1v1h-1zM2,21h3v1h-3zM6,21h1v1h-1zM8,21h1v1h-1zM10,21h3v1h-3zM14,21h1v1h-1zM16,21h3v1h-3zM20,21h5v1h-5zM0,22h1v1h-1zM2,22h3v1h-3zM6,22h1v1h-1zM8,22h1v1h-1zM13,22h1v1h-1zM17,22h1v1h-1zM21,22h2v1h-2zM24,22h1v1h-1zM0,23h1v1h-1zM6,23h1v1h-1zM8,23h4v1h-4zM15,23h2v1h-2zM18,23h4v1h-4zM24,23h1v1h-1zM0,24h7v1h-7zM8,24h1v1h-1zM12,24h3v1h-3zM19,24h6v1h-6z"
                    />
                  </svg>
                  <p className="text-xs">{appDict.fridgeQrCaption}</p>
                </div>
              </div>
            )}

            {genRes.valid && (
              <div data-print-surface="osbb-gen" className="osbb-print-sheet hidden">
                <div className="osbb-print-head">
                  <h2>{osbbDict.genTitle}</h2>
                  <p>{osbbDict.printBuildingDateLine}</p>
                </div>
                <div className="osbb-print-hero">
                  <div>
                    <span>{osbbDict.genCostPerHourLabel}</span>
                    <strong>{fmtUahFromKop(genRes.opexCostPerHourKop, 2)} {osbbDict.uahUnit}</strong>
                  </div>
                  <div>
                    <span>{osbbDict.genOpexTotalLabel}</span>
                    <strong>{fmtUahFromKop(genRes.opexTotalKop)} {osbbDict.uahUnit}</strong>
                  </div>
                  <div>
                    <span>{osbbDict.ratePerM2Label}</span>
                    <strong>{fmtUahFromKop(genRes.ratePerM2Kop, 2)} {osbbDict.uahUnit}/{osbbDict.m2Unit}</strong>
                  </div>
                </div>
                <p className="osbb-print-formula">
                  {osbbDict.genHoursLabel}: {genRes.engineHours} · {genRes.litersTotal.toFixed(0)} {osbbDict.litersUnit}
                </p>
                <table className="osbb-print-table">
                  <tbody>
                    <tr><td>{osbbDict.flat1k}</td><td>~{fmtUahFromKop(genRes.share36Kop)} {osbbDict.uahUnit}</td></tr>
                    <tr><td>{osbbDict.flat2k}</td><td>~{fmtUahFromKop(genRes.share54Kop)} {osbbDict.uahUnit}</td></tr>
                    <tr><td>{osbbDict.flat3k}</td><td>~{fmtUahFromKop(genRes.share72Kop)} {osbbDict.uahUnit}</td></tr>
                  </tbody>
                </table>
                <ul className="osbb-print-memo">
                  <li>{osbbDict.firstFloorRule}</li>
                  <li>{osbbDict.genCapexWarn}</li>
                </ul>
                <div className="osbb-print-footer">{osbbDict.printAntifishingFooter}</div>
                <div className="flex items-center gap-3 pt-2">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="-2 -2 29 29"
                    width="64"
                    height="64"
                    role="img"
                    aria-label="QR: https://energokompas.org/uk/"
                  >
                    <rect x="-2" y="-2" width="29" height="29" fill="#fff" />
                    <path
                      fill="#000"
                      d="M0,0h7v1h-7zM9,0h1v1h-1zM14,0h1v1h-1zM16,0h1v1h-1zM18,0h7v1h-7zM0,1h1v1h-1zM6,1h1v1h-1zM8,1h2v1h-2zM11,1h2v1h-2zM15,1h2v1h-2zM18,1h1v1h-1zM24,1h1v1h-1zM0,2h1v1h-1zM2,2h3v1h-3zM6,2h1v1h-1zM9,2h3v1h-3zM15,2h2v1h-2zM18,2h1v1h-1zM20,2h3v1h-3zM24,2h1v1h-1zM0,3h1v1h-1zM2,3h3v1h-3zM6,3h1v1h-1zM8,3h2v1h-2zM11,3h4v1h-4zM18,3h1v1h-1zM20,3h3v1h-3zM24,3h1v1h-1zM0,4h1v1h-1zM2,4h3v1h-3zM6,4h1v1h-1zM10,4h1v1h-1zM12,4h1v1h-1zM16,4h1v1h-1zM18,4h1v1h-1zM20,4h3v1h-3zM24,4h1v1h-1zM0,5h1v1h-1zM6,5h1v1h-1zM8,5h1v1h-1zM10,5h1v1h-1zM15,5h2v1h-2zM18,5h1v1h-1zM24,5h1v1h-1zM0,6h7v1h-7zM8,6h1v1h-1zM10,6h1v1h-1zM12,6h1v1h-1zM14,6h1v1h-1zM16,6h1v1h-1zM18,6h7v1h-7zM11,7h1v1h-1zM14,7h1v1h-1zM16,7h1v1h-1zM0,8h5v1h-5zM6,8h9v1h-9zM17,8h1v1h-1zM19,8h1v1h-1zM21,8h1v1h-1zM23,8h1v1h-1zM0,9h1v1h-1zM3,9h3v1h-3zM8,9h2v1h-2zM11,9h2v1h-2zM14,9h1v1h-1zM16,9h1v1h-1zM19,9h1v1h-1zM23,9h1v1h-1zM0,10h3v1h-3zM5,10h3v1h-3zM9,10h1v1h-1zM13,10h1v1h-1zM15,10h3v1h-3zM19,10h1v1h-1zM21,10h1v1h-1zM23,10h2v1h-2zM0,11h1v1h-1zM2,11h1v1h-1zM5,11h1v1h-1zM8,11h5v1h-5zM14,11h1v1h-1zM19,11h1v1h-1zM24,11h1v1h-1zM2,12h2v1h-2zM6,12h4v1h-4zM11,12h3v1h-3zM17,12h2v1h-2zM20,12h1v1h-1zM22,12h3v1h-3zM0,13h2v1h-2zM5,13h1v1h-1zM8,13h1v1h-1zM10,13h2v1h-2zM13,13h1v1h-1zM16,13h1v1h-1zM19,13h1v1h-1zM21,13h1v1h-1zM23,13h1v1h-1zM0,14h1v1h-1zM3,14h1v1h-1zM6,14h1v1h-1zM9,14h2v1h-2zM13,14h9v1h-9zM23,14h2v1h-2zM0,15h1v1h-1zM2,15h1v1h-1zM4,15h2v1h-2zM7,15h1v1h-1zM16,15h5v1h-5zM24,15h1v1h-1zM0,16h1v1h-1zM2,16h1v1h-1zM6,16h3v1h-3zM13,16h2v1h-2zM16,16h5v1h-5zM22,16h1v1h-1zM8,17h2v1h-2zM11,17h1v1h-1zM13,17h1v1h-1zM15,17h2v1h-2zM20,17h2v1h-2zM0,18h7v1h-7zM8,18h3v1h-3zM13,18h2v1h-2zM16,18h1v1h-1zM18,18h1v1h-1zM20,18h1v1h-1zM22,18h3v1h-3zM0,19h1v1h-1zM6,19h1v1h-1zM9,19h1v1h-1zM11,19h1v1h-1zM14,19h1v1h-1zM16,19h1v1h-1zM20,19h2v1h-2zM24,19h1v1h-1zM0,20h1v1h-1zM2,20h3v1h-3zM6,20h1v1h-1zM8,20h1v1h-1zM10,20h11v1h-11zM22,20h2v1h-2zM0,21h1v1h-1zM2,21h3v1h-3zM6,21h1v1h-1zM8,21h1v1h-1zM10,21h3v1h-3zM14,21h1v1h-1zM16,21h3v1h-3zM20,21h5v1h-5zM0,22h1v1h-1zM2,22h3v1h-3zM6,22h1v1h-1zM8,22h1v1h-1zM13,22h1v1h-1zM17,22h1v1h-1zM21,22h2v1h-2zM24,22h1v1h-1zM0,23h1v1h-1zM6,23h1v1h-1zM8,23h4v1h-4zM15,23h2v1h-2zM18,23h4v1h-4zM24,23h1v1h-1zM0,24h7v1h-7zM8,24h1v1h-1zM12,24h3v1h-3zM19,24h6v1h-6z"
                    />
                  </svg>
                  <p className="text-xs">{appDict.fridgeQrCaption}</p>
                </div>
              </div>
            )}
          </>,
          printSlot,
        )}
    </div>
  );
}
