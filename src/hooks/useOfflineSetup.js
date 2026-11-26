 import { useEffect, useState, useCallback } from 'react';
 import { useAuth } from '../context/AuthContext.jsx';
 import { getOfflinePackageStatus } from '../lib/offlineSync.js';
 
 /**
  * Hook لإدارة نافذة إعداد الأوفلاين (Offline Download Modal)
  * يفصل منطق الأوفلاين عن App.jsx
  */
 export function useOfflineSetup() {
   const { user, userDoc, loading } = useAuth();
   const [offlineSetupOpen, setOfflineSetupOpen] = useState(false);
 
   useEffect(() => {
     if (loading || !user?.uid || !userDoc) return;
     try {
       const preferenceKey = `mutabi_offline_setup_seen_${user.uid}`;
       if (getOfflinePackageStatus().downloadedTier) {
         localStorage.setItem(preferenceKey, 'true');
         return;
       }
       if (localStorage.getItem(preferenceKey) !== 'true') {
         setOfflineSetupOpen(true);
       }
     } catch (error) {
       console.warn('Could not read the offline setup preference:', error);
       setOfflineSetupOpen(true);
     }
   }, [loading, user?.uid, userDoc]);
 
   const dismissOfflineSetup = useCallback(() => {
     try {
       if (user?.uid) {
         localStorage.setItem(`mutabi_offline_setup_seen_${user.uid}`, 'true');
       }
     } catch (error) {
       console.warn('Could not save the offline setup preference:', error);
     }
     setOfflineSetupOpen(false);
   }, [user?.uid]);
 
   return { offlineSetupOpen, dismissOfflineSetup };
 }
