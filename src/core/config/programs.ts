export type TimedProgramId =
  | 'kmu_483_tariff'
  | 'dtek_veteran_discount'
  | 'svitlodim_2026_deadline';

export type ProgramExpiryStatus = 'active' | 'expiring_soon' | 'expired';

export interface TimedProgramEntry {
  readonly id: TimedProgramId;
  readonly validUntilIso: string;
}

export const TIMED_PROGRAMS: Record<TimedProgramId, TimedProgramEntry> = {
  kmu_483_tariff: {
    id: 'kmu_483_tariff',
    validUntilIso: '2027-04-30',
  },
  dtek_veteran_discount: {
    id: 'dtek_veteran_discount',
    validUntilIso: '2026-12-31',
  },
  svitlodim_2026_deadline: {
    id: 'svitlodim_2026_deadline',
    validUntilIso: '2026-12-29',
  },
};

function parseIsoUtcMs(iso: string): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return null;
  return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

export function isProgramExpired(id: TimedProgramId, currentIsoDate: string): boolean {
  return currentIsoDate > TIMED_PROGRAMS[id].validUntilIso;
}

export function getProgramExpiryStatus(
  id: TimedProgramId,
  currentIsoDate: string,
  warnDays = 14,
): ProgramExpiryStatus {
  const validUntil = TIMED_PROGRAMS[id].validUntilIso;
  if (currentIsoDate > validUntil) return 'expired';
  const curMs = parseIsoUtcMs(currentIsoDate);
  const endMs = parseIsoUtcMs(validUntil);
  if (curMs === null || endMs === null) return 'active';
  const diffDays = Math.floor((endMs - curMs) / 86_400_000);
  return diffDays <= warnDays ? 'expiring_soon' : 'active';
}
