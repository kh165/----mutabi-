 import { useEffect, useRef } from 'react';
 import { useAuth } from '../context/AuthContext.jsx';
import {
  NOTIFICATION_DEFAULT_SETTINGS,
  checkAndTriggerDueNotifications,
  sendLocalNotification,
} from '../lib/notifications.js';
import { listenForForegroundMessages } from '../lib/fcm.js';
 
 /**
  * Hook موحد لإدارة تنبيهات الصلوات والأوراد
  * يفصل منطق التنبيهات عن App.jsx
  */
 export function usePrayerNotifications(onVisualAlert) {
   const { user, userDoc } = useAuth();
   const triggeredMapRef = useRef({});
 
   useEffect(() => {
     if (!user) return;
     const settings = userDoc?.notifications || NOTIFICATION_DEFAULT_SETTINGS;
 
     const checkNotifications = () => {
       triggeredMapRef.current = checkAndTriggerDueNotifications(
         settings,
         triggeredMapRef.current,
         onVisualAlert
       );
     };
 
    let disposed = false;
    let unsubscribeForeground = () => {};
    void listenForForegroundMessages((payload) => {
      if (disposed) return;
      const notification = payload.notification || {};
      const data = payload.data || {};
      const title = notification.title || data.title || 'مُتَابِع';
      const body = notification.body || data.body || 'لديك تذكير جديد';
      const tag = data.noteId
        ? `admin-note-${data.noteId}`
        : data.tag || `mutabi-${data.type || data.prayer || 'reminder'}`;
      void sendLocalNotification(title, body, tag);
    }).then((unsubscribe) => {
      if (disposed) unsubscribe?.();
      else unsubscribeForeground = unsubscribe || (() => {});
    }).catch((error) => {
      console.warn('Could not listen for foreground push notifications:', error);
    });

    const interval = setInterval(checkNotifications, 20000);
     document.addEventListener('visibilitychange', checkNotifications);
     window.addEventListener('focus', checkNotifications);
 
     checkNotifications();
 
     return () => {
      disposed = true;
      unsubscribeForeground();
       clearInterval(interval);
       document.removeEventListener('visibilitychange', checkNotifications);
       window.removeEventListener('focus', checkNotifications);
     };
   }, [user, userDoc?.notifications, onVisualAlert]);
 }
