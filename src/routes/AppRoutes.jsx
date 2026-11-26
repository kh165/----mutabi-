import { lazy, Suspense } from 'react';
 import { LoaderCircle } from 'lucide-react';
import { AdminErrorBoundary } from '../components/AdminErrorBoundary.jsx';
 
 // Lazy-loaded pages - code splitting for better initial bundle size
 const Today = lazy(() => import('../pages/Today.jsx').then((module) => ({ default: module.Today })));
 const AdhkarPage = lazy(() => import('../pages/AdhkarPage.jsx').then((module) => ({ default: module.AdhkarPage })));
 const SalatPage = lazy(() => import('../pages/SalatPage.jsx').then((module) => ({ default: module.SalatPage })));
 const Progress = lazy(() => import('../pages/Progress.jsx').then((module) => ({ default: module.Progress })));
 const History = lazy(() => import('../pages/History.jsx').then((module) => ({ default: module.History })));
 const Profile = lazy(() => import('../pages/Profile.jsx').then((module) => ({ default: module.Profile })));
 const AdminDashboard = lazy(() => import('../pages/admin/AdminDashboard.jsx').then((module) => ({ default: module.AdminDashboard })));
 const TasbeehPage = lazy(() => import('../pages/TasbeehPage.jsx').then((module) => ({ default: module.TasbeehPage })));
 const HadithPage = lazy(() => import('../pages/HadithPage.jsx').then((module) => ({ default: module.HadithPage })));
 const IslamicLibraryPage = lazy(() => import('../pages/IslamicLibraryPage.jsx').then((module) => ({ default: module.IslamicLibraryPage })));
 const TodosPage = lazy(() => import('../pages/TodosPage.jsx').then((module) => ({ default: module.TodosPage })));
 const QuranListeningPage = lazy(() => import('../pages/QuranListeningPage.jsx').then((module) => ({ default: module.QuranListeningPage })));
 
 const SuspenseFallback = () => (
   <div className="flex min-h-48 items-center justify-center text-emerald-700 dark:text-emerald-300" role="status">
     <LoaderCircle className="h-6 w-6 animate-spin" />
     <span className="sr-only">جارٍ تحميل الصفحة</span>
   </div>
 );
 
 /**
  * Render page component based on current tab
  * Centralizes all lazy-loaded routes
  */
 export function AppRoutes({ currentTab, isAdmin, navigationProps }) {
   const pageMap = {
     today: <Today {...navigationProps} />,
     tasbeeh: <TasbeehPage />,
     adhkar: <AdhkarPage initialCategory={navigationProps.adhkarInitialCategory} />,
     salawat: <SalatPage />,
     hadith: <HadithPage />,
     library: <IslamicLibraryPage />,
     quranAudio: <QuranListeningPage />,
     todos: <TodosPage />,
     progress: <Progress />,
     history: <History />,
     profile: <Profile />,
     admin: isAdmin ? (
         <AdminErrorBoundary><AdminDashboard /></AdminErrorBoundary>
       ) : (
         <Today {...navigationProps} />
       ),
   };
 
   const Page = pageMap[currentTab] || pageMap.today;
 
   return (
     <Suspense fallback={<SuspenseFallback />}>
       {Page}
     </Suspense>
   );
 }
 
 export const VALID_TABS = [
   'today', 'tasbeeh', 'adhkar', 'salawat', 'hadith', 
   'library', 'quranAudio', 'todos', 'progress', 'history', 'profile', 'admin'
 ];
