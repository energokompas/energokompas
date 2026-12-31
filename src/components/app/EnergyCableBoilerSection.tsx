import {
  evaluatePowerbankPdCompatibility,
  type calculatePowerbankWh,
  type checkCableCompatibility,
} from '../../core/energy/index.js';
import type {
  BarrelPlugType,
  CableIssueCode,
  CableSourceType,
  DcPolarity,
} from '../../core/energy/types.js';
import { FormulaDetails } from './FormulaDetails.js';
import { NumericInput } from './NumericInput.js';
import { SmartAccordion } from './SmartAccordion.js';
import { useApp } from './stateContext.js';

export function EnergyCableBoilerSection({
  pb,
  cable,
  openCableSeq,
}: {
  readonly pb: ReturnType<typeof calculatePowerbankWh>;
  readonly cable: ReturnType<typeof checkCableCompatibility>;
  readonly openCableSeq: number;
}) {
  const { state, dispatch, dict, lastPresetId } = useApp();
  const e = state.energy;
  const whUnit = dict.whUnit;

  const pdCheck = evaluatePowerbankPdCompatibility({
    powerbankMah: state.v2.pdMah,
    maxPortW: state.v2.pdMaxW,
    supports20vPd: state.v2.pd20v,
    supports12vPdo: state.v2.pd12v,
    targetLaptopW: state.v2.pdLaptopW,
    targetRouterW: state.v2.pdRouterW,
  });

  const cableIssueText = (code: CableIssueCode): string => {
    switch (code) {
      case 'USB_A_BOOST_OVERCURRENT':
        return dict.cableErrUsbAOvercurrent;
      case 'PD_NO_12V_PDO':
        return dict.cableErrPdNo12vPdo;
      case 'PD_INSUFFICIENT_POWER':
        return dict.cableErrPdPower;
      case 'MULTIPORT_REBOOT_RISK':
        return dict.cableWarnMultiport;
      case 'LOW_LOAD_AUTO_SHUTOFF':
        return dict.cableWarnLowLoad;
      case 'BARREL_PLUG_MISMATCH':
        return dict.cableErrPlugMismatch;
      case 'REVERSE_POLARITY_DANGER':
        return dict.cableErrReversePolarity;
    }
  };

  return (
    <>
      {/* Accordion 3: Unified Powerbank Wh + USB-C PD + Router Cable Master */}
      <SmartAccordion
        id="acc-cable"
        autoOpen={lastPresetId === 'cable-pd-check' || cable.status === 'INCOMPATIBLE'}
        forceOpenSeq={openCableSeq}
      >
        <summary className="accordion-summary accordion-summary-pill">
          <div className="flex min-w-0 items-start gap-3 sm:items-center">
            <span className="step-badge" aria-hidden="true">
              3
            </span>
            <div className="min-w-0 flex-1 space-y-0.5">
              <div className="font-bold leading-snug">{dict.powerbankUnifiedTitle}</div>
              <div className="text-xs leading-relaxed text-muted">
                {dict.powerbankUnifiedSubtitle}
              </div>
            </div>
          </div>
          <div className="col-start-1 pl-11 sm:col-auto sm:pl-0">
            <span
              className={
                cable.status === 'INCOMPATIBLE'
                  ? 'status-pill-danger tabular-nums'
                  : cable.status === 'WARNING'
                    ? 'status-pill-warn tabular-nums'
                    : 'status-pill-ok tabular-nums'
              }
            >
              {pb.conservativeWh.toFixed(0)} - {pb.realisticWh.toFixed(0)} {whUnit} ·{' '}
              {cable.status === 'INCOMPATIBLE'
                ? dict.statusIncompatible
                : cable.status === 'WARNING'
                  ? dict.statusWarning
                  : dict.statusOk}
            </span>
          </div>
          <span
            className="accordion-chevron col-start-2 row-start-1 row-span-2 sm:col-start-3 sm:row-span-1"
            aria-hidden="true"
          >
            ▾
          </span>
        </summary>

        <div className="accordion-body space-y-6">
          {/* Sub-block 1: mAh -> Wh */}
          <div className="space-y-3 border-b border-[var(--border-subtle)] pb-5">
            <h3 className="text-sm font-bold text-[var(--text-primary)]">
              {dict.powerbankStep1Label}
            </h3>
            <div className="grid items-end gap-3 sm:grid-cols-4">
              <div>
                <label htmlFor="pb-mah" className="mb-1 block text-xs font-semibold text-muted">
                  {dict.powerbankMahLabel}
                </label>
                <NumericInput
                  id="pb-mah"
                  min={1000}
                  max={100000}
                  step={500}
                  value={e.powerbankMah}
                  onChange={(powerbankMah) =>
                    dispatch({ type: 'PATCH_ENERGY', patch: { powerbankMah } })
                  }
                />
              </div>
              <div>
                <label htmlFor="pb-v" className="mb-1 block text-xs font-semibold text-muted">
                  {dict.powerbankCellVLabel}
                </label>
                <NumericInput
                  id="pb-v"
                  min={3.2}
                  max={3.85}
                  step={0.05}
                  value={e.powerbankCellV}
                  onChange={(powerbankCellV) =>
                    dispatch({ type: 'PATCH_ENERGY', patch: { powerbankCellV } })
                  }
                />
              </div>
              <div>
                <label htmlFor="pb-eff" className="mb-1 block text-xs font-semibold text-muted">
                  {dict.powerbankEffLabel}
                </label>
                <NumericInput
                  id="pb-eff"
                  min={0.65}
                  max={0.95}
                  step={0.01}
                  value={e.powerbankEff}
                  onChange={(powerbankEff) =>
                    dispatch({ type: 'PATCH_ENERGY', patch: { powerbankEff } })
                  }
                />
              </div>
              <div>
                <label htmlFor="pb-soh" className="mb-1 block text-xs font-semibold text-muted">
                  {dict.powerbankSohLabel}
                </label>
                <NumericInput
                  id="pb-soh"
                  min={0.5}
                  max={1}
                  step={0.01}
                  value={e.powerbankSoh}
                  onChange={(powerbankSoh) =>
                    dispatch({ type: 'PATCH_ENERGY', patch: { powerbankSoh } })
                  }
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="metric-hero">
                <div className="text-xs text-muted">{dict.powerbankNominalLabel}</div>
                <div className="text-xl font-extrabold tabular-nums">
                  {pb.nominalWh.toFixed(2)} {whUnit}
                </div>
              </div>
              <div className="metric-hero-accent">
                <div className="text-xs font-semibold text-[var(--accent-primary)]">
                  {dict.powerbankUsableLabel}
                </div>
                <div className="text-xl font-extrabold tabular-nums">
                  {pb.conservativeWh.toFixed(2)} - {pb.realisticWh.toFixed(2)} {whUnit}
                </div>
              </div>
            </div>

            <FormulaDetails summary={dict.formulaToggleLabel}>
              <p>
                <code>nominalWh = (mAh × V_cell) / 1000</code>;{' '}
                <code>realisticWh = nominalWh × eff × SoH × kT(NMC, {e.tempC}°C)</code>
              </p>
            </FormulaDetails>
          </div>

          {/* Sub-block 2: USB-C PD / QC */}
          <div className="space-y-3 border-b border-[var(--border-subtle)] pb-5">
            <h3 className="text-sm font-bold text-[var(--text-primary)]">
              {dict.powerbankStep2Label}
            </h3>
            <div className="grid gap-3 sm:grid-cols-4">
              <div>
                <label htmlFor="pd-mah" className="mb-1 block text-xs font-semibold text-muted">
                  {dict.pdMahLabel}
                </label>
                <NumericInput
                  id="pd-mah"
                  min={2000}
                  max={100000}
                  step={1000}
                  value={state.v2.pdMah}
                  onChange={(pdMah) => dispatch({ type: 'PATCH_V2', patch: { pdMah } })}
                />
              </div>
              <div>
                <label htmlFor="pd-maxw" className="mb-1 block text-xs font-semibold text-muted">
                  {dict.pdMaxWLabel}
                </label>
                <NumericInput
                  id="pd-maxw"
                  min={5}
                  max={240}
                  step={5}
                  value={state.v2.pdMaxW}
                  onChange={(pdMaxW) => dispatch({ type: 'PATCH_V2', patch: { pdMaxW } })}
                />
              </div>
              <div>
                <label htmlFor="pd-lapw" className="mb-1 block text-xs font-semibold text-muted">
                  {dict.pdLaptopWLabel}
                </label>
                <NumericInput
                  id="pd-lapw"
                  min={10}
                  max={140}
                  step={5}
                  value={state.v2.pdLaptopW}
                  onChange={(pdLaptopW) => dispatch({ type: 'PATCH_V2', patch: { pdLaptopW } })}
                />
              </div>
              <div>
                <label htmlFor="pd-rtw" className="mb-1 block text-xs font-semibold text-muted">
                  {dict.pdRouterWLabel}
                </label>
                <NumericInput
                  id="pd-rtw"
                  min={3}
                  max={36}
                  step={1}
                  value={state.v2.pdRouterW}
                  onChange={(pdRouterW) => dispatch({ type: 'PATCH_V2', patch: { pdRouterW } })}
                />
              </div>
            </div>
            <div className="flex flex-wrap gap-4">
              <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 text-xs font-semibold">
                <input
                  type="checkbox"
                  checked={state.v2.pd20v}
                  onChange={(ev) =>
                    dispatch({ type: 'PATCH_V2', patch: { pd20v: ev.target.checked } })
                  }
                  className="h-5 w-5"
                />
                <span>{dict.pd20vLabel}</span>
              </label>
              <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 text-xs font-semibold">
                <input
                  type="checkbox"
                  checked={state.v2.pd12v}
                  onChange={(ev) =>
                    dispatch({ type: 'PATCH_V2', patch: { pd12v: ev.target.checked } })
                  }
                  className="h-5 w-5"
                />
                <span>{dict.pd12vLabel}</span>
              </label>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className={pdCheck.laptopCompatible ? 'alert-ok text-xs' : 'alert-warn text-xs'}>
                <strong>{dict.pdLaptopWLabel}:</strong>{' '}
                {pdCheck.laptopCompatible ? dict.pdOkLabel : dict.pdNoLabel}
                {pdCheck.laptopRuntimeHours !== null
                  ? ` (~${pdCheck.laptopRuntimeHours.toFixed(1)} ${dict.bottleneckUnitHours})`
                  : ''}
              </div>
              <div className={pdCheck.routerCompatible ? 'alert-ok text-xs' : 'alert-warn text-xs'}>
                <strong>{dict.pdRouterWLabel}:</strong>{' '}
                {pdCheck.routerCompatible ? dict.pdOkLabel : dict.pdNoLabel}
                {pdCheck.routerRuntimeHours !== null
                  ? ` (~${pdCheck.routerRuntimeHours.toFixed(1)} ${dict.bottleneckUnitHours})`
                  : ''}
              </div>
            </div>
          </div>

          {/* Sub-block 3: 9/12 V Cable Compatibility */}
          <div className="space-y-4">
            <h3 className="text-sm font-bold text-[var(--text-primary)]">
              {dict.powerbankStep3Label}
            </h3>
            <div className="alert-warn text-sm font-semibold" role="note">
              {dict.cableMultimeterAlert}
            </div>

          <div className="grid items-end gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="cb-src" className="mb-1 block text-xs font-semibold text-muted">
                {dict.cableSourceLabel}
              </label>
              <select
                id="cb-src"
                value={e.cable.sourceType}
                onChange={(ev) =>
                  dispatch({
                    type: 'PATCH_CABLE',
                    patch: { sourceType: ev.target.value as CableSourceType },
                  })
                }
                className="field-input h-12 py-0"
              >
                <option value="usb_c_pd">{dict.cableSourceUsbCPd}</option>
                <option value="usb_a_boost">{dict.cableSourceUsbABoost}</option>
                <option value="dc_direct">{dict.cableSourceDcDirect}</option>
              </select>
            </div>
            <div>
              <label htmlFor="cb-v" className="mb-1 block text-xs font-semibold text-muted">
                {dict.cableTargetVLabel}
              </label>
              <select
                id="cb-v"
                value={e.cable.targetVoltageV}
                onChange={(ev) =>
                  dispatch({
                    type: 'PATCH_CABLE',
                    patch: { targetVoltageV: ev.target.value === '9' ? 9 : 12 },
                  })
                }
                className="field-input h-12 py-0"
              >
                <option value={9}>9 V</option>
                <option value={12}>12 V</option>
              </select>
            </div>
            <div>
              <label htmlFor="cb-reqa" className="mb-1 block text-xs font-semibold text-muted">
                {dict.cableRequiredALabel}
              </label>
              <NumericInput
                id="cb-reqa"
                min={0.1}
                max={10}
                step={0.1}
                value={e.cable.deviceRequiredA}
                onChange={(deviceRequiredA) =>
                  dispatch({ type: 'PATCH_CABLE', patch: { deviceRequiredA } })
                }
              />
            </div>
          </div>

          {e.cable.sourceType === 'usb_a_boost' && (
            <div className="grid items-end gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="cb-usba" className="mb-1 block text-xs font-semibold text-muted">
                  {dict.cableUsbAMaxALabel}
                </label>
                <NumericInput
                  id="cb-usba"
                  min={0.5}
                  max={5}
                  step={0.1}
                  value={e.cable.usbAMaxA}
                  onChange={(usbAMaxA) => dispatch({ type: 'PATCH_CABLE', patch: { usbAMaxA } })}
                />
              </div>
            </div>
          )}

          {e.cable.sourceType === 'usb_c_pd' && (
            <div className="space-y-2">
              <div className="grid items-end gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="cb-pdw" className="mb-1 block text-xs font-semibold text-muted">
                    {dict.cablePdMaxWLabel}
                  </label>
                  <NumericInput
                    id="cb-pdw"
                    min={5}
                    max={240}
                    step={5}
                    value={e.cable.pdMaxW}
                    onChange={(pdMaxW) => dispatch({ type: 'PATCH_CABLE', patch: { pdMaxW } })}
                  />
                </div>
                <label className="tap-target inline-flex cursor-pointer items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={e.cable.supports12vPdo}
                    onChange={(ev) =>
                      dispatch({
                        type: 'PATCH_CABLE',
                        patch: { supports12vPdo: ev.target.checked },
                      })
                    }
                    className="h-5 w-5"
                  />
                  <span>{dict.cableSupports12vPdoLabel}</span>
                </label>
              </div>
              <p className="text-xs text-muted">{dict.cablePps11vNote}</p>
            </div>
          )}

          <div className="grid items-end gap-3 sm:grid-cols-4">
            <div>
              <label htmlFor="cb-cplug" className="mb-1 block text-xs font-semibold text-muted">
                {dict.cablePlugLabel}
              </label>
              <select
                id="cb-cplug"
                value={e.cable.cablePlug}
                onChange={(ev) =>
                  dispatch({
                    type: 'PATCH_CABLE',
                    patch: { cablePlug: ev.target.value as BarrelPlugType },
                  })
                }
                className="field-input h-12 py-0"
              >
                <option value="5.5x2.1">5.5 × 2.1</option>
                <option value="5.5x2.5">5.5 × 2.5</option>
              </select>
            </div>
            <div>
              <label htmlFor="cb-dplug" className="mb-1 block text-xs font-semibold text-muted">
                {dict.devicePlugLabel}
              </label>
              <select
                id="cb-dplug"
                value={e.cable.devicePlug}
                onChange={(ev) =>
                  dispatch({
                    type: 'PATCH_CABLE',
                    patch: { devicePlug: ev.target.value as BarrelPlugType },
                  })
                }
                className="field-input h-12 py-0"
              >
                <option value="5.5x2.1">5.5 × 2.1</option>
                <option value="5.5x2.5">5.5 × 2.5</option>
              </select>
            </div>
            <div>
              <label htmlFor="cb-cpol" className="mb-1 block text-xs font-semibold text-muted">
                {dict.cablePolarityLabel}
              </label>
              <select
                id="cb-cpol"
                value={e.cable.cablePolarity}
                onChange={(ev) =>
                  dispatch({
                    type: 'PATCH_CABLE',
                    patch: { cablePolarity: ev.target.value as DcPolarity },
                  })
                }
                className="field-input h-12 py-0"
              >
                <option value="center_positive">{dict.polarityCenterPos}</option>
                <option value="center_negative">{dict.polarityCenterNeg}</option>
              </select>
            </div>
            <div>
              <label htmlFor="cb-dpol" className="mb-1 block text-xs font-semibold text-muted">
                {dict.devicePolarityLabel}
              </label>
              <select
                id="cb-dpol"
                value={e.cable.devicePolarity}
                onChange={(ev) =>
                  dispatch({
                    type: 'PATCH_CABLE',
                    patch: { devicePolarity: ev.target.value as DcPolarity },
                  })
                }
                className="field-input h-12 py-0"
              >
                <option value="center_positive">{dict.polarityCenterPos}</option>
                <option value="center_negative">{dict.polarityCenterNeg}</option>
              </select>
            </div>
          </div>

          <label className="tap-target inline-flex cursor-pointer items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={e.cable.isMultiPort}
              onChange={(ev) =>
                dispatch({ type: 'PATCH_CABLE', patch: { isMultiPort: ev.target.checked } })
              }
              className="h-5 w-5"
            />
            <span>{dict.cableMultiPortLabel}</span>
          </label>

          <div
            className={
              cable.status === 'INCOMPATIBLE'
                ? 'alert-danger space-y-2'
                : cable.status === 'WARNING'
                  ? 'alert-warn space-y-2'
                  : 'alert-ok space-y-2'
            }
          >
            <div className="flex flex-wrap items-center justify-between gap-2 font-bold">
              <span>
                {cable.status === 'INCOMPATIBLE'
                  ? dict.statusIncompatible
                  : cable.status === 'WARNING'
                    ? dict.statusWarning
                    : dict.statusCompatible}
              </span>
              {cable.maxOutputW !== null && cable.maxOutputA !== null && (
                <span className="text-sm tabular-nums">
                  {dict.cableMaxOutLabel}: {cable.maxOutputW.toFixed(2)} {dict.wattsUnit} /{' '}
                  {cable.maxOutputA.toFixed(3)} A
                </span>
              )}
            </div>
            {cable.issues.length > 0 && (
              <ul className="list-disc space-y-1 pl-5 text-sm">
                {cable.issues.map((iss) => (
                  <li key={iss.code}>{cableIssueText(iss.code)}</li>
                ))}
              </ul>
            )}
          </div>

          <FormulaDetails summary={dict.formulaToggleLabel}>
            <p>
              <code>USB-A Boost: P_max = V_in × I_in × eff; I_max = P_max / V_target</code>
            </p>
            <p className="tabular-nums">
              {e.cable.targetVoltageV} V × {e.cable.deviceRequiredA} A ={' '}
              {cable.requiredW.toFixed(2)} {dict.wattsUnit}.
            </p>
          </FormulaDetails>
          </div>
        </div>
      </SmartAccordion>
    </>
  );
}
