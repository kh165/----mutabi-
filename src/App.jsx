import { useState, useEffect, useMemo } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import { ThemeProvider } from './context/ThemeContext.jsx';
import { Shell } from './components/layout/Shell.jsx';
import { AuthPage } from './pages/auth/AuthPage.jsx';
import { useActivities } from './hooks/useActivities.js';
import { useLogs } from './hooks/useLogs.js';
import { useLogReadPage } from './hooks/useLogReadPage.js';
import { calculateStreaks } from './lib/stats.js';
import { calculateUserPoints } from './lib/points.js';
import { getTodayDateString } from './lib/dates.js';
import { Logo } from './components/layout/Logo.jsx';
import { isDatabasePermissionError } from './firebase.js';
import { Lock } from 'lucide-react';
import { PrayerAlertBanner } from './components/PrayerAlertBanner.jsx';
import { AdminFollowConsentDialog } from './components/AdminFollowConsentDialog.jsx';
import { PWAInstallBanner } from './components/layout/PWAInstallBanner.jsx';
import { UpdateBanner } from './components/layout/UpdateBanner.jsx';
import { AppRoutes } from './routes/AppRoutes.jsx';
import { usePrayerNotifications } from './hooks/usePrayerNotifications.js';
import { useOfflineSetup } from './hooks/useOfflineSetup.js';
import { usePrayerTimesRefresh } from './hooks/usePrayerTimesRefresh.js';
import { useTabState } from './hooks/useTabState.js';
import { getPrayerArabicName } from './lib/prayerNames.js';

function MainApp() {
  const { user, userDoc, profileSyncError, loading, isAdmin, logout, updateUserDoc } = useAuth();
  const { activities } = useActivities();
  const { logs, saveLog } = useLogs();
  
  // Offload complex state management to dedicated hooks
  const { currentTab, setCurrentTab, handleNavigateToAdhkar, adhkarInitialCategory } = useTabState();
  const { offlineSetupOpen, dismissOfflineSetup } = useOfflineSetup();
  const [activeVisualAlert, setActiveVisualAlert] = useState(null);
  const [readerToast, setReaderToast] = useState(null);
  
  // Use extracted hooks
  usePrayerNotifications(setActiveVisualAlert);
  usePrayerTimesRefresh({ user, userDoc, updateUserDoc });
  
  const todayStr = getTodayDateString(userDoc?.timezone);
  const recordReadPage = useLogReadPage({ activities, logs, saveLog, date: todayStr, customTargets: userDoc?.customTargets });
  const handleLogPagesRead = async (surah) => {
    try {
      const result = await recordReadPage(surah);
      setReaderToast(`تم تسجيل الصفحة ${result.page} بنجاح`);
      return result;
    } catch (error) {
      setReaderToast('تعذر تسجيل الصفحة، حاول مرة أخرى');
      throw error;
    }
  };
  useEffect(() => {
    if (!readerToast) return undefined;
    const timer = window.setTimeout(() => setReaderToast(null), 3000);
    return () => window.clearTimeout(timer);
  }, [readerToast]);
  const streaks = useMemo(() => calculateStreaks(logs, todayStr), [logs, todayStr]);
  const currentStreak = streaks.currentStreak;
  const userPoints = useMemo(() => calculateUserPoints(logs, activities, streaks), [logs, activities, streaks]);

  const handleRecordPrayerFromAlert = async (prayerKey) => {
    try {
      const prayerActivity = activities.find(
        (activity) =>
          activity.type === 'prayers' ||
          activity.id === 'prayers' ||
          activity.title.includes('الصلوات الخمس')
      );
      const prayerActivityId = prayerActivity?.id || 'prayers';
      const prayerLog =
        logs.find((log) => log.date === todayStr && log.activityId === prayerActivityId) ||
        logs.find(
          (log) =>
            log.date === todayStr &&
            (log.activityId === 'prayers' ||
              String(log.activityId || '').startsWith('prayers_'))
        );
      const currentPrayers = prayerLog?.details?.prayers || {};
      const updatedPrayers = {
        ...currentPrayers,
        [prayerKey]: {
          id: prayerKey,
          title: `صلاة ${getPrayerArabicName(prayerKey)}`,
          status: 'prayed_jamaah',
          note: 'تسجيل سريع من إشعار دخول الوقت',
          updatedAt: new Date().toISOString(),
        },
      };

      const performedCount = Object.values(updatedPrayers).filter(
        (p) => p.status === 'prayed_jamaah' || p.status === 'prayed_individual'
      ).length;

      await saveLog(
        prayerActivityId,
        todayStr,
        performedCount,
        performedCount === 5,
        { prayers: updatedPrayers },
        `تسجيل صلاة ${getPrayerArabicName(prayerKey)} من التنبيه`
      );

    } catch (e) {
      console.error('Error logging prayer from banner', e);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-4">
        <div className="flex flex-col items-center gap-3">
          <Logo className="h-14 sm:h-16 animate-bounce" />
          <span className="text-sm font-bold text-slate-700 dark:text-slate-300">
            مُتَابِـع... جارٍ التحميل
          </span>
        </div>
      </div>
    );
  }

  // Not authenticated -> show AuthPage
  if (!user) {
    return <AuthPage />;
  }

  if (profileSyncError) {
    const message = isDatabasePermissionError(profileSyncError)
      ? 'قواعد Firestore رفضت قراءة ملف المستخدم أو إنشاؤه. راجع قواعد users في مشروع Firebase الصحيح.'
      : 'تعذر تأكيد ملف المستخدم في Firestore. لم نعرض بيانات محلية بديلة حتى لا يظهر كأنها محفوظة.';

    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-4 text-right">
        <div className="w-full max-w-lg bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-900 rounded-3xl p-8 shadow-xl space-y-4">
          <h2 className="text-lg font-black text-slate-900 dark:text-white">تعذر مزامنة ملفك مع قاعدة البيانات</h2>
          <p className="text-sm text-slate-600 dark:text-slate-300">{message}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400" dir="ltr">
            {profileSyncError.code || profileSyncError.message}
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl cursor-pointer"
            >
              إعادة المحاولة
            </button>
            <button
              type="button"
              onClick={logout}
              className="px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold text-xs rounded-xl cursor-pointer"
            >
              تسجيل الخروج
            </button>
          </div>
        </div>
      </div>
    );
  }

  // User is disabled by admin -> block with friendly explanation
  if (userDoc?.isDisabled) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 flex items-center justify-center p-4 text-right">
        <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-red-200 dark:border-red-900 rounded-3xl p-8 shadow-xl text-center space-y-4">
          <div className="w-14 h-14 rounded-full bg-red-100 dark:bg-red-950/60 text-red-600 dark:text-red-400 flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            تم تعطيل هذا الحساب مؤقتًا
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            تم إيقاف تفعيل حسابك من قِبل إدارة المنصة. يرجى مراجعة المشرف المسؤول للاستفسار أو إعادة التفعيل.
          </p>
          <button
            type="button"
            onClick={logout}
            className="w-full py-2.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold rounded-xl text-xs transition-all cursor-pointer"
          >
            تسجيل الخروج
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
      {readerToast && <div role="status" className="fixed top-4 left-1/2 -translate-x-1/2 z-[120] rounded-xl bg-emerald-700 px-4 py-3 text-sm font-bold text-white shadow-xl">{readerToast}</div>}
      <PrayerAlertBanner
        alert={activeVisualAlert}
        onDismiss={() => setActiveVisualAlert(null)}
        onRecordPrayer={handleRecordPrayerFromAlert}
      />
      <Shell
        currentTab={currentTab}
        onSelectTab={setCurrentTab}
        currentStreak={currentStreak}
        totalPoints={userPoints.totalPoints}
        showOfflineSetup={offlineSetupOpen}
        onOfflineSetupDismiss={dismissOfflineSetup}
        onLogPagesRead={handleLogPagesRead}
      >
        <AppRoutes
          currentTab={currentTab}
          isAdmin={isAdmin}
          navigationProps={{
            onNavigateToTasbeeh: () => setCurrentTab('tasbeeh'),
            onNavigateToHadith: () => setCurrentTab('hadith'),
            onNavigateToTodos: () => setCurrentTab('todos'),
            onNavigateToAdhkar: handleNavigateToAdhkar,
            onLogPagesRead: handleLogPagesRead,
            adhkarInitialCategory,
          }}
        />
      </Shell>
      {userDoc && typeof userDoc.adminMonitoringConsent !== 'boolean' && (
        <AdminFollowConsentDialog
          onChoose={(consent) => updateUserDoc({ adminMonitoringConsent: consent })}
        />
      )}
    </>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <>
          <MainApp />
          <PWAInstallBanner />
          <UpdateBanner />
        </>
      </AuthProvider>
    </ThemeProvider>
  );
}
