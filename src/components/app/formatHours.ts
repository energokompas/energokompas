export function formatHumanHours(hours: number, hUnit: string, mUnit: string): string {
  if (hours <= 0) return `0 ${mUnit}`;
  if (hours < 1) return `${Math.max(1, Math.round(hours * 60))} ${mUnit}`;
  const stepMin = hours < 10 ? 5 : 10;
  const roundedMin = Math.round((hours * 60) / stepMin) * stepMin;
  const hrs = Math.floor(roundedMin / 60);
  const mins = roundedMin % 60;
  return mins === 0 ? `${hrs} ${hUnit}` : `${hrs} ${hUnit} ${mins} ${mUnit}`;
}

export function formatHumanRange(
  cons: number | null,
  real: number | null,
  hUnit: string,
  mUnit: string,
): string {
  if (cons === null || real === null) return '-';
  const a = formatHumanHours(cons, hUnit, mUnit);
  const b = formatHumanHours(real, hUnit, mUnit);
  return a === b ? a : `${a} - ${b}`;
}
