export type ReadingTimeValue = number | string | null | undefined;

export function getReadingTimeMinutes(value: ReadingTimeValue): number {
  const match = typeof value === 'string'
    ? value.trim().match(/\d+(?:\.\d+)?/)
    : null;
  const minutes = typeof value === 'number' ? value : Number(match?.[0]);

  return Number.isFinite(minutes) && minutes > 0 ? Math.ceil(minutes) : 5;
}

export function formatReadingTime(value: ReadingTimeValue): string {
  const minutes = getReadingTimeMinutes(value);
  return `${minutes} min read`;
}
