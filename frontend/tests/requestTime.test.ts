import { sentAt, thisWeek } from '../src/features/sell/requestTime';

describe('requestTime', () => {
  it('turns a Postgres time into one every browser reads', () => {
    expect(sentAt('2026-12-17 20:17:45.911653+00')).toBe('2026-12-17T20:17:45.911653+00:00');
    expect(Number.isNaN(Date.parse(sentAt('2026-12-17 20:17:45+00')))).toBe(false);
  });

  it('counts the requests of the last 7 days', () => {
    const now = Date.parse('2026-12-17T12:00:00Z');
    const times = [
      '2026-12-17 08:00:00+00',
      '2026-12-11 13:00:00+00',
      '2026-12-10 11:00:00+00',
      '2026-11-01 08:00:00+00',
    ];
    expect(thisWeek(times, now)).toBe(2);
    expect(thisWeek([], now)).toBe(0);
  });
});
