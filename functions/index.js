const { onSchedule } = require('firebase-functions/v2/scheduler');
const { onDocumentCreated, onDocumentDeleted } = require('firebase-functions/v2/firestore');
const { getFirestore, FieldValue } = require('firebase-admin/firestore');
const { getMessaging } = require('firebase-admin/messaging');
const { initializeApp } = require('firebase-admin/app');
const { Coordinates, PrayerTimes, CalculationMethod } = require('adhan');
const { METHOD_NAMES, resolvePrayerMethod } = require('./shared/prayer-methods.cjs');
initializeApp();
const db = getFirestore();
const PRAYERS = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
const PRAYER_LABELS = { fajr: 'الفجر', dhuhr: 'الظهر', asr: 'العصر', maghrib: 'المغرب', isha: 'العشاء' };
function params(method, timezone) { const methodId = resolvePrayerMethod(method, timezone); return CalculationMethod[METHOD_NAMES[methodId]](); }
function localParts(date, timezone) { const parts = new Intl.DateTimeFormat('en-CA', { timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(date); return Object.fromEntries(parts.map((p) => [p.type, p.value])); }
function prayerTimes(location, user, now) { const p = localParts(now, user.timezone || 'Africa/Cairo'); const date = new Date(`${p.year}-${p.month}-${p.day}T12:00:00`); const times = new PrayerTimes(new Coordinates(location.latitude, location.longitude), date, params(user.prayerMethod, user.timezone)); return { fajr: times.fajr, dhuhr: times.dhuhr, asr: times.asr, maghrib: times.maghrib, isha: times.isha }; }
exports.dispatchPrayerNotifications = onSchedule(
  { schedule: '* * * * *', timeZone: 'UTC', region: 'us-central1' },
  async () => {
    const now = new Date();
    const snapshot = await db.collection('users')
      .where('notifications.enabled', '==', true)
      .get();

    for (const userDoc of snapshot.docs) {
      try {
        const user = userDoc.data();
        const location = user.prayerLocation;
        if (!location || !user.timezone) continue;
        if (
          !Number.isFinite(location.latitude) ||
          location.latitude < -90 || location.latitude > 90 ||
          !Number.isFinite(location.longitude) ||
          location.longitude < -180 || location.longitude > 180
        ) continue;

        // Validate the persisted timezone before using it in Intl/Adhan.
        new Intl.DateTimeFormat('en', { timeZone: user.timezone });
        const parts = localParts(now, user.timezone);
        const times = prayerTimes(location, user, now);
        const due = PRAYERS.filter((prayer) =>
          user.notifications?.[prayer]?.enabled !== false &&
          Math.abs(times[prayer].getTime() - now.getTime()) <= 60000
        );
        if (!due.length) continue;

        const tokenSnapshot = await userDoc.ref.collection('fcmTokens').get();
        const tokens = tokenSnapshot.docs
          .map((tokenDoc) => ({ ref: tokenDoc.ref, token: tokenDoc.data().token }))
          .filter((item) => item.token);
        if (!tokens.length) continue;

        for (const prayer of due) {
          const localDate = `${parts.year}-${parts.month}-${parts.day}`;
          const logRef = db.collection('notificationLog')
            .doc(`${userDoc.id}_${prayer}_${localDate}`);
          try {
            await db.runTransaction((tx) => tx.create(logRef, {
              uid: userDoc.id,
              prayer,
              localDate,
              createdAt: FieldValue.serverTimestamp(),
            }));
          } catch {
            // A prior invocation already claimed this prayer for the local date.
            continue;
          }

          try {
            const result = await getMessaging().sendEachForMulticast({
              tokens: tokens.map((item) => item.token),
              notification: {
                title: `حان الآن وقت صلاة ${PRAYER_LABELS[prayer] || prayer}`,
                body: 'تقبّل الله طاعتكم',
              },
              data: { url: '/', prayer },
            });
            result.responses.forEach((response, index) => {
              if (
                !response.success &&
                ['messaging/registration-token-not-registered', 'messaging/invalid-registration-token']
                  .includes(response.error?.code)
              ) {
                tokens[index].ref.delete().catch(() => {});
              }
            });
            // Permit a retry on the next scheduler pass if delivery failed everywhere.
            if (result.successCount === 0) await logRef.delete();
          } catch (sendError) {
            // Do not permanently suppress the prayer after a transient FCM outage.
            await logRef.delete().catch(() => {});
            console.error('Prayer notification delivery failed:', sendError?.code || 'unknown');
          }
        }
      } catch (userError) {
        // One malformed profile must not prevent notifications for other users.
        console.error('Skipping invalid prayer notification profile:', userError?.code || 'invalid-settings');
      }
    }
  },
);

const DAILY_REMINDERS = [
  { key: 'morningAdhkar', fallback: '06:30', title: 'أذكار الصباح', body: 'ابدأ يومك بذكر الله وأذكار الصباح.' },
  { key: 'eveningAdhkar', fallback: '17:00', title: 'أذكار المساء', body: 'حافظ على وردك من أذكار المساء.' },
  { key: 'dailyWird', fallback: '21:00', title: 'الورد اليومي للقرآن', body: 'لا تنسَ نصيبك من قراءة كتاب الله اليوم.' },
];

exports.dispatchDailyReminders = onSchedule(
  { schedule: '* * * * *', timeZone: 'UTC', region: 'us-central1' },
  async () => {
    const now = new Date();
    const users = await db.collection('users')
      .where('notifications.enabled', '==', true)
      .get();
    for (const userDoc of users.docs) {
      const user = userDoc.data();
      const timezone = user.timezone || 'Africa/Cairo';
      let parts;
      try {
        parts = localParts(now, timezone);
      } catch {
        continue;
      }
      const due = DAILY_REMINDERS.filter((reminder) => {
        const setting = user.notifications?.[reminder.key];
        return setting?.enabled !== false &&
          (setting?.time || reminder.fallback) === `${parts.hour}:${parts.minute}`;
      });
      if (!due.length) continue;

      const tokenSnapshot = await userDoc.ref.collection('fcmTokens').get();
      const tokens = tokenSnapshot.docs
        .map((tokenDoc) => ({ ref: tokenDoc.ref, token: tokenDoc.data().token }))
        .filter((item) => item.token);
      if (!tokens.length) continue;

      for (const reminder of due) {
        const setting = user.notifications?.[reminder.key];
        const localDate = `${parts.year}-${parts.month}-${parts.day}`;
        const logRef = db.collection('notificationLog')
          .doc(`${userDoc.id}_${reminder.key}_${localDate}`);
        try {
          await db.runTransaction((tx) => tx.create(logRef, {
            uid: userDoc.id,
            type: reminder.key,
            localDate,
            createdAt: FieldValue.serverTimestamp(),
          }));
        } catch {
          continue;
        }

        try {
          const result = await getMessaging().sendEachForMulticast({
            tokens: tokens.map((item) => item.token),
            notification: {
              title: setting?.title || reminder.title,
              body: setting?.body || reminder.body,
            },
            data: { url: '/', type: reminder.key },
          });
          result.responses.forEach((response, index) => {
            if (
              !response.success &&
              ['messaging/registration-token-not-registered', 'messaging/invalid-registration-token']
                .includes(response.error?.code)
            ) {
              tokens[index].ref.delete().catch(() => {});
            }
          });
          if (result.successCount === 0) await logRef.delete();
        } catch (sendError) {
          await logRef.delete().catch(() => {});
          console.error('Daily reminder delivery failed:', sendError?.code || 'unknown');
        }
      }
    }
  },
);

exports.notifyAdminNote = onDocumentCreated('notes/{noteId}', async (event) => {
  const note = event.data?.data();
  if (!note?.toUid || !note.text) return;
  const userSnapshot = await db.collection('users').doc(note.toUid).get();
  if (!userSnapshot.exists || userSnapshot.data()?.isDisabled) return;
  const tokenSnapshot = await userSnapshot.ref.collection('fcmTokens').get();
  const tokens = tokenSnapshot.docs
    .map((tokenDoc) => ({ ref: tokenDoc.ref, token: tokenDoc.data().token }))
    .filter((item) => item.token);
  if (!tokens.length) return;

  const result = await getMessaging().sendEachForMulticast({
    tokens: tokens.map((item) => item.token),
    data: {
      type: 'admin-note',
      noteId: event.params.noteId,
      title: `رسالة جديدة من ${note.fromName || 'إدارة مُتابع'}`,
      body: String(note.text).slice(0, 180),
      url: '/',
    },
    webpush: { headers: { TTL: '86400' } },
  });
  result.responses.forEach((response, index) => {
    if (
      !response.success &&
      ['messaging/registration-token-not-registered', 'messaging/invalid-registration-token']
        .includes(response.error?.code)
    ) {
      tokens[index].ref.delete().catch(() => {});
    }
  });
});

exports.cancelAdminNoteNotification = onDocumentDeleted('notes/{noteId}', async (event) => {
  const note = event.data?.data();
  if (!note?.toUid) return;
  const tokenSnapshot = await db.collection('users').doc(note.toUid).collection('fcmTokens').get();
  const tokens = tokenSnapshot.docs
    .map((tokenDoc) => ({ ref: tokenDoc.ref, token: tokenDoc.data().token }))
    .filter((item) => item.token);
  if (!tokens.length) return;
  await getMessaging().sendEachForMulticast({
    tokens: tokens.map((item) => item.token),
    data: { type: 'cancel-admin-note', noteId: event.params.noteId },
    webpush: { headers: { TTL: '60' } },
  });
});
