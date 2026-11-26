import { describe, expect, it } from 'vitest';
import { getDateOffset, getDayOfWeek, getPastDaysList, getTodayDateString } from './dates.js';

describe('date utilities', () => {
  it('returns a valid date key for the requested timezone', () => {
    const expected = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'UTC',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());

    expect(getTodayDateString('UTC')).toBe(expected);
  });

  it('offsets date keys across leap-day boundaries', () => {
    expect(getDateOffset('2024-03-01', -1)).toBe('2024-02-29');
    expect(getDateOffset('2024-02-28', 1)).toBe('2024-02-29');
  });

  it('returns a descending list beginning with the requested date', () => {
    const days = getPastDaysList('2024-03-01', 3);

    expect(days.map(({ date }) => date)).toEqual([
      '2024-03-01',
      '2024-02-29',
      '2024-02-28',
    ]);
    expect(days[0].isToday).toBe(true);
    expect(days[1].isToday).toBe(false);
  });

  it('uses Sunday-based weekday numbering', () => {
    expect(getDayOfWeek('2024-01-01')).toBe(1);
    expect(getDayOfWeek('2024-01-07')).toBe(0);
  });
});
