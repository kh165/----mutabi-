# Build Status — تم البناء بنجاح

## آخر إصلاح (2026-11-26)

البناء كان يفشل بسبب أكواد ميتة/تالفة ألحقتها جلسات سابقة في نهاية بعض الملفات:

1. src/pages/QuranListeningPage.jsx — كان فيه مكوّن QuranDisplay ملحق بعد نهاية الملف مع JSX غير صالح.
   تم حذف الكود الميت (السطور 159-171). المكوّن الحقيقي QuranListeningPage (تصدير سليم) هو المستخدم في AppRoutes.

2. src/components/quran/constants.js — كان فيه export const RECITERS مكرر (تعريف ثانٍ تالف).
   تم حذف التعريف التالف والمحافظة على التعريف الصحيح (husary/alafasy/abdulbasit/minshawi/maher/sudais/shaatree).

3. src/pages/Today.jsx — كان فيه مكوّن TodayScreen ميت ملحق بعد نهاية الملف (غير مستخدم). تم حذفه.

4. src/components/quran/AyahText.jsx — الملف كان تالفاً (ترميز مكسور + JSX ناقص). تم استرجاع النسخة السليمة من git HEAD.

5. ملفات خردة في الجذر كانت تكسر tsc: fix.js و write.js — تم حذفهم.
   ومكوّن ميت src/components/reciters/RecitersList.jsx (يشير لصور غير موجودة) — تم حذفه.

6. .env.local — تمت إضافة VITE_ROOT_ADMIN_EMAIL (موجود في .env.example لكنه كان ناقص محلياً، وهو لازم لصلاحيات الأدمن).

## حالة التحقق الحالية

- npm run build: ينجح (2174 modules, PWA service worker يتولد)
- npm run dev: يشتغل على http://localhost:3000
- npm run typecheck: بدون أخطاء
- npm run lint: بدون أخطاء
- npm test: 5/5 tests pass

## ملاحظات للتنظيف لاحقاً (غير مؤثرة على البناء)

- ملفات خردة في الجذر من جلسات قديمة: CHECK-LINE.js, CHECK-NOTIFICATIONS.js, LAUNCH-SERVER.js, TRY-BUILD-NOW.js, VERIFY-CODE.js, VERIFY-FIX.js, fix_prayer.py
- نسخ خردة: src/lib/prayerTimes.js.checked/.fixed/.orig
- تحذير حجم بعض الـ chunks أكبر من 500kB (offlineSync, useItemProgress) — يحتاج code-splitting لاحقاً
