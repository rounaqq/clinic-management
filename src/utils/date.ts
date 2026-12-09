/**
 * Date formatting helpers for the CareNest clinic (India).
 * All user-facing dates use the DD/MM/YYYY convention.
 */

/**
 * Formats a value as DD/MM/YYYY. ISO date-only strings (YYYY-MM-DD) are
 * converted directly without timezone conversion to avoid day-shift.
 */
export function formatDateDdMmYyyy(value: string | Date | null | undefined): string {
  if (value === null || value === undefined || value === '') {
    return '—';
  }

  if (typeof value === 'string') {
    const isoMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec(value.trim());
    if (isoMatch) {
      return `${isoMatch[3]}/${isoMatch[2]}/${isoMatch[1]}`;
    }
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) {
      return value;
    }
    return toDdMmYyyy(parsed);
  }

  return toDdMmYyyy(value);
}

/**
 * Formats a value as DD/MM/YYYY, HH:MM AM/PM (IST-friendly 12-hour clock).
 */
export function formatDateTimeDdMmYyyy(value: string | Date | null | undefined): string {
  if (value === null || value === undefined || value === '') {
    return '—';
  }

  const date = typeof value === 'string' ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) {
    return typeof value === 'string' ? value : '—';
  }

  const time = date.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
  return `${toDdMmYyyy(date)} ${time}`;
}

function toDdMmYyyy(date: Date): string {
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();
  return `${day}/${month}/${year}`;
}
