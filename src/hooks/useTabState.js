 import { useState, useEffect } from 'react';
 import { VALID_TABS } from '../routes/AppRoutes.jsx';
 
 function getInitialTab() {
   const hash = window.location.hash.replace('#', '').trim();
   if (hash && VALID_TABS.includes(hash)) return hash;
   try {
     const saved = localStorage.getItem('mutabi_active_tab');
     if (saved && VALID_TABS.includes(saved)) return saved;
   } catch {}
   return 'today';
 }
 
 export function useTabState() {
   const [currentTab, setCurrentTabState] = useState(getInitialTab);
   const [adhkarInitialCategory, setAdhkarInitialCategory] = useState('morning');
 
   // Sync hash with current tab
   useEffect(() => {
     try {
       if (window.location.hash.replace('#', '') !== currentTab) {
         window.history.replaceState(null, '', `#${currentTab}`);
       }
     } catch {}
   }, [currentTab]);
 
   // Save tab to localStorage
   useEffect(() => {
     try {
       localStorage.setItem('mutabi_active_tab', currentTab);
     } catch {}
   }, [currentTab]);
 
   // Handle browser back/forward
   useEffect(() => {
     const onHashChange = () => {
       const hash = window.location.hash.replace('#', '').trim();
       if (hash && VALID_TABS.includes(hash)) {
         setCurrentTabState(hash);
       }
     };
     window.addEventListener('hashchange', onHashChange);
     window.addEventListener('popstate', onHashChange);
     return () => {
       window.removeEventListener('hashchange', onHashChange);
       window.removeEventListener('popstate', onHashChange);
     };
   }, []);
 
   const setCurrentTab = (tabId) => {
     if (!VALID_TABS.includes(tabId)) return;
     if (tabId !== currentTab) {
       try {
         window.history.pushState({ tabId }, '', `#${tabId}`);
       } catch {}
       window.scrollTo(0, 0);
     }
     setCurrentTabState(tabId);
   };
 
   const handleNavigateToAdhkar = (category = 'morning') => {
     setAdhkarInitialCategory(category);
     setCurrentTab('adhkar');
   };
 
   return { currentTab, setCurrentTab, handleNavigateToAdhkar, adhkarInitialCategory };
 }
