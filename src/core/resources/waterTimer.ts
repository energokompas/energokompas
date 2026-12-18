/**
 * Pure deterministic 24-hour poured-water barrier timer (v3.1).
 * Aligned with DSanPiN 2.2.4-171-10 §3.12 (<= 24 h for poured/unsealed tap drinking water).
 * Zero system clock / DOM / side-effect imports inside src/core/.
 */

import type { TapWaterTimerInput, TapWaterTimerResult, TapWaterTimerStatus } from './types.js';

const MS_PER_HOUR = 3_600_000;
const WARN_THRESHOLD_HOURS = 20;
const MAX_SAFE_HOURS = 24;

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function evaluateTapWaterTimer(input: TapWaterTimerInput): TapWaterTimerResult {
  const { filledAtMs, nowMs } = input;
  if (filledAtMs === null || !Number.isFinite(filledAtMs) || filledAtMs <= 0) {
    return {
      active: false,
      elapsedHours: 0,
      remainingHours: MAX_SAFE_HOURS,
      status: 'idle',
    };
  }

  const safeNow = Number.isFinite(nowMs) ? nowMs : filledAtMs;
  const elapsedMs = Math.max(0, safeNow - filledAtMs);
  const elapsedHours = round2(elapsedMs / MS_PER_HOUR);
  const remainingHours = round2(Math.max(0, MAX_SAFE_HOURS - elapsedHours));

  let status: TapWaterTimerStatus = 'fresh';
  if (elapsedHours >= MAX_SAFE_HOURS) {
    status = 'expired_24h';
  } else if (elapsedHours >= WARN_THRESHOLD_HOURS) {
    status = 'warn_20h';
  }

  return {
    active: true,
    elapsedHours,
    remainingHours,
    status,
  };
}
