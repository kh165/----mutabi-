import { describe, expect, it } from 'vitest';
import { getDateOffset } from '../../src/lib/dates.js';
import { calculateKhatma, calculateStreaks } from '../../src/lib/stats.js';
import { calculateUserPoints } from '../../src/lib/points.js';
import { TOTAL_PAGES } from '../../src/data/quran.js';

describe('date helpers and worship statistics', () => {
  it('offsets dates across month and year boundaries', () => {
    expect(getDateOffset('2024-03-01', -1)).toBe('2024-02-29');
    expect(getDateOffset('2025-01-01', -1)).toBe('2024-12-31');
  });

  it('keeps the current streak alive when the last activity was yesterday', () => {
    const result = calculateStreaks(
      [
        { date: '2025-05-08', completed: true, amount: 1 },
        { date: '2025-05-09', completed: true, amount: 1 },
      ],
      '2025-05-10',
    );

    expect(result.currentStreak).toBe(2);
    expect(result.longestStreak).toBe(2);
  });

  it('resets the current streak after a missed day but preserves the longest streak', () => {
    const result = calculateStreaks(
      [
        { date: '2025-05-06', completed: true, amount: 1 },
        { date: '2025-05-07', completed: true, amount: 1 },
        { date: '2025-05-09', completed: true, amount: 1 },
      ],
      '2025-05-10',
    );

    expect(result.currentStreak).toBe(1);
    expect(result.longestStreak).toBe(2);
  });

  it('calculates Khatma progress from inclusive page ranges', () => {
    const result = calculateKhatma(
      [{ activityId: 'reading', amount: 0, details: { fromPage: 1, toPage: 20 } }],
      [{ id: 'reading', type: 'read' }],
    );

    expect(result.totalPagesRead).toBe(20);
    expect(result.completedKhatmas).toBe(0);
    expect(result.currentPageInKhatma).toBe(20);
    expect(result.remainingPages).toBe(TOTAL_PAGES - 20);
  });

  it('awards prayer and active-streak points deterministically', () => {
    const result = calculateUserPoints(
      [
        {
          activityId: 'prayers',
          amount: 2,
          details: {
            prayers: {
              fajr: { status: 'prayed_jamaah' },
              dhuhr: { status: 'prayed_individual' },
              asr: { status: 'missed' },
            },
          },
        },
      ],
      [{ id: 'prayers', type: 'prayers', title: 'الصلوات الخمس' }],
      { currentStreak: 3 },
    );

    expect(result.prayersCount).toBe(2);
    expect(result.worshipPoints).toBe(40);
    expect(result.streakBonus).toBe(30);
    expect(result.totalPoints).toBe(70);
  });
});
