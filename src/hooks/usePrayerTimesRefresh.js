import { useEffect, useRef } from 'react';
import {
  applyPrayerTimes,
  fetchPrayerTimes,
  getLocalDateKey,
  getCalculationMethod,
} from '../lib/prayerTimes.js';
import { NOTIFICATION_DEFAULT_SETTINGS } from '../lib/notifications.js';

/** Refreshes the user's prayer times once per local date and location. */
export function usePrayerTimesRefresh({ user, userDoc, updateUserDoc }) {
  const refreshingPrayerTimesRef = useRef(null);
  const updateUserDocRef = useRef(updateUserDoc);
  const latitude = userDoc?.prayerLocation?.latitude;
  const longitude = userDoc?.prayerLocation?.longitude;
  const prayerMethod = userDoc?.prayerMethod;
  const timezone = userDoc?.timezone;
  const prayerTimesDate = userDoc?.notifications?.prayerTimesDate;
  const notificationSettings = userDoc?.notifications || NOTIFICATION_DEFAULT_SETTINGS;

  useEffect(() => {
    updateUserDocRef.current = updateUserDoc;
  }, [updateUserDoc]);

  useEffect(() => {
    if (!user?.uid || latitude == null || longitude == null) return undefined;

    let cancelled = false;
    const refreshPrayerTimes = async () => {
      const dateKey = getLocalDateKey();
      const refreshKey = `${dateKey}:${latitude}:${longitude}`;
      if (prayerTimesDate === dateKey || refreshingPrayerTimesRef.current === refreshKey) {
        return;
      }

      refreshingPrayerTimesRef.current = refreshKey;
      try {
        const method = prayerMethod && prayerMethod !== 'auto'
          ? Number(prayerMethod)
          : getCalculationMethod(timezone);
        const prayerTimes = await fetchPrayerTimes(
          latitude,
          longitude,
          new Date(),
          method,
          timezone,
        );
        if (cancelled) return;

        const notifications = applyPrayerTimes(
          notificationSettings,
          prayerTimes,
          dateKey,
        );
        await updateUserDocRef.current({ notifications });
      } catch (error) {
        if (!cancelled) {
          refreshingPrayerTimesRef.current = null;
          console.error('Failed to refresh daily prayer times:', error);
        }
      }
    };

    void refreshPrayerTimes();
    const interval = window.setInterval(refreshPrayerTimes, 60 * 1000);

    return () => {
      cancelled = true;
      window.clearInterval(interval);
      if (refreshingPrayerTimesRef.current === `${getLocalDateKey()}:${latitude}:${longitude}`) {
        refreshingPrayerTimesRef.current = null;
      }
    };
  }, [
    user?.uid,
    latitude,
    longitude,
    prayerMethod,
    timezone,
    prayerTimesDate,
    notificationSettings,
  ]);
}
