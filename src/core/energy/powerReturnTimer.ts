/**
 * Pure deterministic evaluator for the 5-minute (300 s) post-outage surge
 * protection wait timer ("Світло дали — зачекайте 5 хвилин").
 */

export interface PowerReturnTimerInput {
  readonly startedAtMs: number | null;
  readonly nowMs: number;
  readonly durationSec?: number;
}

export interface PowerReturnTimerResult {
  readonly active: boolean;
  readonly remainingSec: number;
  readonly done: boolean;
}

export function evaluatePowerReturnTimer(
  input: PowerReturnTimerInput,
): PowerReturnTimerResult {
  const durationSec =
    typeof input.durationSec === 'number' && Number.isFinite(input.durationSec)
      ? Math.min(1800, Math.max(60, Math.round(input.durationSec)))
      : 300;

  if (
    input.startedAtMs === null ||
    !Number.isFinite(input.startedAtMs) ||
    !Number.isFinite(input.nowMs)
  ) {
    return {
      active: false,
      remainingSec: durationSec,
      done: false,
    };
  }

  const elapsedSec = Math.max(0, Math.floor((input.nowMs - input.startedAtMs) / 1000));
  const remainingSec = Math.max(0, durationSec - elapsedSec);
  return {
    active: true,
    remainingSec,
    done: remainingSec === 0,
  };
}
