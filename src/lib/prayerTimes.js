import { CalculationMethod, Coordinates, PrayerTimes } from 'adhan';
import {
  METHOD_NAMES,
  ALADHAN_API_METHODS,
  resolvePrayerMethod,
} from '../../shared/prayer-methods.js';

// بعض أسماء الطرق في shared/prayer-methods.js تختلف عن أسمائها في مكتبة adhan
const ADHAN_METHOD_ALIASES = { ISNA: 'NorthAmerica' };

function getLocalCalculationParameters(method, timezone) {
  const methodName = METHOD_NAMES[resolvePrayerMethod(method, timezone)];
  const adhanName = ADHAN_METHOD_ALIASES[methodName] || methodName;
  // طرق غير موجودة في adhan ترجع للطريقة المصرية بدل ما ترمي خطأ
  const factory = CalculationMethod[adhanName] || CalculationMethod.Egyptian;
  return factory();
}

function formatClock(value, timezone) {
  try {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: timezone || undefined,
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    }).formatToParts(value);
    const hour = parts.find((part) => part.type === 'hour')?.value;
    const minute = parts.find((part) => part.type === 'minute')?.value;
    if (hour && minute) return `${hour}:${minute}`;
  } catch {
    // منطقة زمنية غير صالحة: نستخدم توقيت الجهاز
  }
  return (
    String(value.getHours()).padStart(2, '0') +
    ':' +
    String(value.getMinutes()).padStart(2, '0')
  );
}

function formatLocalPrayerTimes(latitude, longitude, date, method, timezone) {
  const coordinates = new Coordinates(latitude, longitude);
  const calculated = new PrayerTimes(
    coordinates,
    date,
    getLocalCalculationParameters(method, timezone),
  );
  return {
    fajr: formatClock(calculated.fajr, timezone),
    dhuhr: formatClock(calculated.dhuhr, timezone),
    asr: formatClock(calculated.asr, timezone),
    maghrib: formatClock(calculated.maghrib, timezone),
    isha: formatClock(calculated.isha, timezone),
  };
}

/** @param {string} timezone @returns {number} */
export function getCalculationMethod(timezone) {
  return resolvePrayerMethod('auto', timezone);
}

export function getLocalDateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return year + '-' + month + '-' + day;
}

/**
 * @param {number} latitude
 * @param {number} longitude
 * @param {Date} date
 * @param {string | number} method Prayer method ID or 'auto'.
 * @param {string} [timezone]
 * @returns {Promise<{fajr:string,dhuhr:string,asr:string,maghrib:string,isha:string}>}
 */
export async function fetchPrayerTimes(
  latitude,
  longitude,
  date = new Date(),
  method = 'auto',
  timezone,
) {
  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    latitude < -90 ||
    latitude > 90 ||
    longitude < -180 ||
    longitude > 180
  ) {
    throw new Error('إحداثيات الموقع غير صالحة');
  }

  const datePath =
    String(date.getDate()).padStart(2, '0') +
    '-' +
    String(date.getMonth() + 1).padStart(2, '0') +
    '-' +
    date.getFullYear();
  const url = new URL('https://api.aladhan.com/v1/timings/' + datePath);
  url.searchParams.set('latitude', String(latitude));
  url.searchParams.set('longitude', String(longitude));
  const resolvedMethod = resolvePrayerMethod(method, timezone);
  url.searchParams.set(
    'method',
    String(ALADHAN_API_METHODS[resolvedMethod] || resolvedMethod),
  );

  let response;
  try {
    response = await fetch(url);
  } catch (networkError) {
    console.warn('Prayer API unavailable; calculated prayer times locally.', networkError);
    return formatLocalPrayerTimes(latitude, longitude, date, resolvedMethod, timezone);
  }
  if (!response.ok) {
    console.warn('Prayer API returned an error; calculated prayer times locally.');
    return formatLocalPrayerTimes(latitude, longitude, date, resolvedMethod, timezone);
  }

  const result = await response.json();
  if (result.code !== 200 || !result.data?.timings) {
    throw new Error('استجابة خدمة المواقيت غير صالحة');
  }

  const readTime = (apiName, settingKey) => {
    const time = result.data.timings[apiName]?.split(' ')[0];
    if (!/^\d{2}:\d{2}$/.test(time || '')) {
      throw new Error('وقت ' + settingKey + ' غير صالح في استجابة الخدمة');
    }
    return time;
  };

  return {
    fajr: readTime('Fajr', 'fajr'),
    dhuhr: readTime('Dhuhr', 'dhuhr'),
    asr: readTime('Asr', 'asr'),
    maghrib: readTime('Maghrib', 'maghrib'),
    isha: readTime('Isha', 'isha'),
  };
}

export function requestCurrentPosition() {
  if (!navigator.geolocation) {
    return Promise.reject(new Error('المتصفح لا يدعم تحديد الموقع الجغرافي'));
  }

  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => resolve({ latitude: coords.latitude, longitude: coords.longitude }),
      (error) => {
        const message =
          error.code === error.PERMISSION_DENIED
            ? 'تم رفض إذن الموقع، فعّله من إعدادات المتصفح ثم حاول مرة أخرى'
            : error.code === error.POSITION_UNAVAILABLE
              ? 'تعذر تحديد موقعك الحالي'
              : 'انتهت مهلة تحديد الموقع، حاول مرة أخرى';
        reject(new Error(message));
      },
      { enableHighAccuracy: false, timeout: 15000, maximumAge: 60 * 60 * 1000 },
    );
  });
}

export function applyPrayerTimes(notifications, prayerTimes, dateKey) {
  const updated = { ...notifications };
  for (const [key, time] of Object.entries(prayerTimes)) {
    updated[key] = { ...updated[key], time };
  }
  updated.prayerTimesDate = dateKey;
  return updated;
}