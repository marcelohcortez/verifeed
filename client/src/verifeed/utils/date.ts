/**
 * Formats an ISO date string or Date object strictly as dd/mm/yyyy
 */
export function formatDateDDMMYYYY(input: string | Date | null | undefined): string {
  if (!input) return '—';
  const d = typeof input === 'string' ? new Date(input) : input;
  if (Number.isNaN(d.getTime())) return '—';
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();
  return `${day}/${month}/${year}`;
}

/**
 * Formats an ISO date string or Date object as dd/mm/yyyy HH:mm
 */
export function formatDateTimeDDMMYYYY(input: string | Date | null | undefined): string {
  if (!input) return 'Never';
  const d = typeof input === 'string' ? new Date(input) : input;
  if (Number.isNaN(d.getTime())) return 'Never';
  const datePart = formatDateDDMMYYYY(d);
  const hours = String(d.getHours()).padStart(2, '0');
  const minutes = String(d.getMinutes()).padStart(2, '0');
  return `${datePart} ${hours}:${minutes}`;
}
