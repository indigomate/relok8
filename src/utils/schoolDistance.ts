const MAX_SCHOOL_COMMUTE_MINUTES = 240;

/**
 * Reads the first commute duration only when the value starts with a duration.
 * This also safely repairs legacy values that contain repeated translation text.
 */
export function schoolDistanceMinutes(value: unknown): number | null {
  if (typeof value === 'number') {
    return Number.isInteger(value) && value >= 1 && value <= MAX_SCHOOL_COMMUTE_MINUTES
      ? value
      : null;
  }
  if (typeof value !== 'string') return null;
  const match = value.trim().match(/^(\d{1,3})(?:\s*(?:min(?:ute)?s?))?\b/i);
  if (!match) return null;
  const minutes = Number(match[1]);
  return Number.isInteger(minutes) && minutes >= 1 && minutes <= MAX_SCHOOL_COMMUTE_MINUTES
    ? minutes
    : null;
}

export function normalizeSchoolDistance(value: unknown): string {
  const minutes = schoolDistanceMinutes(value);
  if (minutes === null) return '';
  return `${minutes} ${minutes === 1 ? 'minute' : 'minutes'} from school`;
}

export function formatSchoolDistance(value: unknown, locale: string = 'en'): string {
  const minutes = schoolDistanceMinutes(value);
  if (minutes === null) return '';
  return locale === 'pl'
    ? `${minutes} min do szkoły`
    : `${minutes} ${minutes === 1 ? 'minute' : 'minutes'} from school`;
}
