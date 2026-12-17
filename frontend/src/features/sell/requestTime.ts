// The API sends times as Postgres writes them ("2026-12-17 20:17:45.9+00"). Make that a time every
// browser reads, and count the requests made in the last week.

export function sentAt(iso: string): string {
  return iso.replace(' ', 'T').replace(/([+-]\d\d)$/, '$1:00');
}

export function thisWeek(times: string[], now: number = Date.now()): number {
  const since = now - 7 * 86_400_000;
  return times.filter((t) => Date.parse(sentAt(t)) >= since).length;
}
