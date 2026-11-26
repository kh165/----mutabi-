import { describe, expect, it } from 'vitest';
import { fetchPrayerTimes } from './prayerTimes.js';

describe('fetchPrayerTimes coordinate validation', () => {
  it.each([
    [91, 0],
    [-91, 0],
    [0, 181],
    [0, -181],
    [Number.NaN, 0],
    [0, Number.POSITIVE_INFINITY],
  ])('rejects invalid coordinates (%s, %s) before making a request', async (latitude, longitude) => {
    await expect(fetchPrayerTimes(latitude, longitude)).rejects.toThrow('إحداثيات الموقع غير صالحة');
  });
});
