import { useEffect, useState } from 'react';
import type { ResourcesDict } from '../../core/i18n/types.js';
import { estimateRoomCoolingHours, type BuildingEnvelopeType } from '../../core/v2/index.js';
import { AlertBanner } from './AlertBanner.js';
import { NumericInput } from './NumericInput.js';
import { useApp } from './stateContext.js';

export function ResourcesRoomCoolingSection({
  resDict,
  forceOpen = false,
}: {
  readonly resDict: ResourcesDict;
  readonly forceOpen?: boolean;
}) {
  const { state, dispatch, dict: appDict } = useApp();
  const dict = { ...appDict, ...resDict };
  const [open, setOpen] = useState(forceOpen);

  useEffect(() => {
    if (forceOpen) setOpen(true);
  }, [forceOpen]);

  const roomCooling = estimateRoomCoolingHours({
    buildingType: state.v2.roomBuildingType,
    indoorTempC: state.v2.roomIndoorTempC,
    outdoorTempC: state.v2.roomOutdoorTempC,
    peopleCount: state.v2.roomPeopleCount,
    cornerRoom: state.v2.roomCorner,
  });

  const tIn = state.v2.roomIndoorTempC;
  const tAsymp = roomCooling.asymptoticTempC;
  const minT = Math.min(tAsymp, 0) - 2;
  const maxT = Math.max(tIn, 22);
  const span = Math.max(1, maxT - minT);
  const toY = (t: number) => 86 - ((t - minT) / span) * 74;
  const hrs = [0, 6, 12, 18, 24, 30, 36, 42, 48];
  const ptMin: Array<readonly [number, number]> = hrs.map((h, i) => [
    36 + i * 33.5,
    toY(tAsymp + (tIn - tAsymp) * Math.exp(-h / roomCooling.tauMinHours)),
  ]);
  const ptMax: Array<readonly [number, number]> = hrs.map((h, i) => [
    36 + i * 33.5,
    toY(tAsymp + (tIn - tAsymp) * Math.exp(-h / roomCooling.tauMaxHours)),
  ]);
  const poly = [...ptMax, ...ptMin.slice().reverse()]
    .map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`)
    .join(' ');
  const y0 = toY(0);
  const y5 = toY(5);
  const tableHrs = [0, 12, 24, 36, 48];
  const descSummary = roomCooling.hoursTo5C
    ? `${dict.roomTimeTo5CLabel}: ${roomCooling.hoursTo5C.minHours.toFixed(0)}-${roomCooling.hoursTo5C.maxHours.toFixed(0)} ${dict.bottleneckUnitHours}. ${dict.roomRangeNote} ${roomCooling.asymptoticTempC.toFixed(1)} °C`
    : `${dict.roomNoFreezeLabel}. ${dict.roomRangeNote} ${roomCooling.asymptoticTempC.toFixed(1)} °C`;

  return (
    <details
      id="room-cooling-section"
      className="surface-card overflow-hidden"
      open={open}
      onToggle={(ev) => setOpen(ev.currentTarget.open)}
    >
      <summary className="accordion-summary">
        <div className="min-w-0 flex-1 space-y-0.5">
          <div className="font-bold leading-snug">{dict.roomCoolingTitle}</div>
          <div className="text-xs leading-snug text-muted">{dict.roomCoolingSubtitle}</div>
        </div>
        <span className="accordion-chevron" aria-hidden="true">
          ▾
        </span>
      </summary>
      <div className="space-y-4 border-t border-[var(--border-hairline)] p-5 sm:p-6">
        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label htmlFor="room-building" className="mb-1 block text-xs font-semibold text-muted">
              {dict.roomBuildingLabel}
            </label>
            <select
              id="room-building"
              value={state.v2.roomBuildingType}
              onChange={(ev) =>
                dispatch({
                  type: 'PATCH_V2',
                  patch: { roomBuildingType: ev.target.value as BuildingEnvelopeType },
                })
              }
              className="input-base"
            >
              <option value="panel_uninsulated">{dict.roomBuildingPanel}</option>
              <option value="brick_standard">{dict.roomBuildingBrick}</option>
              <option value="modern_insulated">{dict.roomBuildingModern}</option>
            </select>
          </div>
          <div>
            <label htmlFor="room-indoor" className="mb-1 block text-xs font-semibold text-muted">
              {dict.roomIndoorTempLabel}
            </label>
            <NumericInput
              id="room-indoor"
              min={0}
              max={35}
              step={1}
              value={state.v2.roomIndoorTempC}
              onChange={(roomIndoorTempC) =>
                dispatch({ type: 'PATCH_V2', patch: { roomIndoorTempC } })
              }
            />
          </div>
          <div>
            <label htmlFor="room-outdoor" className="mb-1 block text-xs font-semibold text-muted">
              {dict.roomOutdoorTempLabel}
            </label>
            <NumericInput
              id="room-outdoor"
              min={-35}
              max={25}
              step={1}
              steppers
              value={state.v2.roomOutdoorTempC}
              onChange={(roomOutdoorTempC) =>
                dispatch({ type: 'PATCH_V2', patch: { roomOutdoorTempC } })
              }
            />
          </div>
        </div>

        <div className="grid items-center gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="room-people" className="mb-1 block text-xs font-semibold text-muted">
              {dict.roomPeopleLabel}
            </label>
            <NumericInput
              id="room-people"
              min={0}
              max={10}
              step={1}
              steppers
              value={state.v2.roomPeopleCount}
              onChange={(roomPeopleCount) =>
                dispatch({ type: 'PATCH_V2', patch: { roomPeopleCount } })
              }
            />
          </div>
          <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2.5 text-sm">
            <input
              type="checkbox"
              checked={state.v2.roomCorner}
              onChange={(ev) =>
                dispatch({ type: 'PATCH_V2', patch: { roomCorner: ev.target.checked } })
              }
              className="h-5 w-5 rounded border-[var(--border-subtle)] accent-[var(--accent-primary)]"
            />
            <span>{dict.roomCornerLabel}</span>
          </label>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="metric-hero">
            <div className="text-xs text-muted">{dict.roomTimeTo5CLabel}</div>
            <div className="text-lg font-extrabold tabular-nums">
              {roomCooling.hoursTo5C
                ? `${roomCooling.hoursTo5C.minHours.toFixed(1)}-${roomCooling.hoursTo5C.maxHours.toFixed(1)} ${dict.bottleneckUnitHours}`
                : dict.roomNoFreezeLabel}
            </div>
          </div>
          <div className={roomCooling.hoursTo0C ? 'alert-warn' : 'metric-hero'}>
            <div className="text-xs text-muted">{dict.roomTimeTo0CLabel}</div>
            <div className="text-lg font-extrabold tabular-nums">
              {roomCooling.hoursTo0C
                ? `${roomCooling.hoursTo0C.minHours.toFixed(1)}-${roomCooling.hoursTo0C.maxHours.toFixed(1)} ${dict.bottleneckUnitHours}`
                : dict.roomNoFreezeLabel}
            </div>
          </div>
        </div>
        <p className="text-xs text-muted tabular-nums">
          {dict.roomRangeNote} {roomCooling.asymptoticTempC.toFixed(1)} °C.
        </p>

        <div className="surface-elevated space-y-2 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-muted">{dict.roomChartTitle}</span>
            <div className="flex flex-wrap items-center gap-3 text-[11px] text-muted">
              <span className="inline-flex items-center gap-1">
                <span className="inline-block h-0.5 w-3 bg-[var(--accent-primary)]" />
                {dict.roomChartWarmLabel}
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="inline-block h-0.5 w-3 border-t-2 border-dashed border-[var(--warn-title)]" />
                {dict.roomChartColdLabel}
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="inline-block h-0.5 w-3 border-t border-dotted border-[var(--text-muted)]" />
                +5 °C
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="inline-block h-0.5 w-3 border-t border-dashed border-[var(--danger-text)]" />
                0 °C
              </span>
            </div>
          </div>
          <svg
            viewBox="0 0 320 112"
            className="h-auto w-full"
            role="img"
            aria-labelledby="room-svg-title room-svg-desc"
          >
            <title id="room-svg-title">{dict.roomChartTitle}</title>
            <desc id="room-svg-desc">{descSummary}</desc>
            <line x1="36" y1="12" x2="36" y2="86" stroke="var(--border-subtle)" strokeWidth="1" />
            <line x1="36" y1="86" x2="304" y2="86" stroke="var(--border-subtle)" strokeWidth="1" />
            {y5 >= 12 && y5 <= 86 && (
              <>
                <line
                  x1="36"
                  y1={y5.toFixed(1)}
                  x2="304"
                  y2={y5.toFixed(1)}
                  stroke="var(--text-muted)"
                  strokeDasharray="1.5 3"
                  strokeWidth="1"
                />
                <text x="4" y={Math.min(82, Math.max(22, y5 + 3)).toFixed(1)} fontSize="8.5" fill="var(--text-muted)">
                  +5°
                </text>
              </>
            )}
            <line
              x1="36"
              y1={y0.toFixed(1)}
              x2="304"
              y2={y0.toFixed(1)}
              stroke="var(--danger-text)"
              strokeDasharray="3 3"
              strokeWidth="1"
            />
            <text x="4" y="16" fontSize="9" fill="var(--text-muted)">
              {Math.round(maxT)}°
            </text>
            <text x="4" y={Math.min(86, Math.max(24, y0 + 3)).toFixed(1)} fontSize="9" fill="var(--danger-text)">
              0°
            </text>
            <text x="4" y="90" fontSize="9" fill="var(--text-muted)">
              {Math.round(minT)}°
            </text>
            {tableHrs.map((h) => {
              const x = 36 + (h / 48) * 268;
              return (
                <text key={h} x={x} y="102" fontSize="9" textAnchor="middle" fill="var(--text-muted)">
                  {h} {dict.bottleneckUnitHours}
                </text>
              );
            })}
            <polygon points={poly} fill="var(--accent-primary)" fillOpacity="0.2" />
            <polyline
              fill="none"
              stroke="var(--accent-primary)"
              strokeWidth="2"
              points={ptMax.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ')}
            />
            <polyline
              fill="none"
              stroke="var(--warn-title)"
              strokeWidth="1.75"
              strokeDasharray="5 3"
              points={ptMin.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ')}
            />
          </svg>
          <details className="text-xs text-muted">
            <summary className="cursor-pointer font-semibold underline underline-offset-2">
              {dict.chartPointsToggle}
            </summary>
            <div className="mt-1.5 grid grid-cols-3 gap-1.5 text-center tabular-nums sm:grid-cols-5">
              {tableHrs.map((h) => {
                const tSlow = tAsymp + (tIn - tAsymp) * Math.exp(-h / roomCooling.tauMaxHours);
                const tFast = tAsymp + (tIn - tAsymp) * Math.exp(-h / roomCooling.tauMinHours);
                return (
                  <div key={h} className="rounded border border-[var(--border-hairline)] p-1">
                    <div className="font-bold">
                      {h} {dict.bottleneckUnitHours}
                    </div>
                    <div>
                      {tFast.toFixed(0)}…{tSlow.toFixed(0)}°C
                    </div>
                  </div>
                );
              })}
            </div>
          </details>
          <AlertBanner
            tier="info"
            badge={appDict.alertBadgeInfo}
            title={dict.roomHeatingChecklistTitle}
          >
            <p className="text-xs leading-relaxed">{dict.roomHeatingChecklistBody}</p>
          </AlertBanner>
        </div>
      </div>
    </details>
  );
}
