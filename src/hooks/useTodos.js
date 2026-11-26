import { useState, useEffect, useCallback } from 'react';
 import { settleOrTimeout } from '../lib/async.js';
 import {
   collection,
   doc,
   setDoc,
   deleteDoc,
   updateDoc,
   getDoc,
   onSnapshot,
 } from 'firebase/firestore';
 import { db } from '../firebase.js';
 import { useAuth } from '../context/AuthContext.jsx';
 import { enqueueOfflineAction, getOfflineQueue } from '../lib/offlineSync.js';
 
 // ==========================================
 // 1. Constants
 // ==========================================
 export const TODO_CATEGORIES = [
   { id: 'all', label: 'الكل', icon: 'Layers', color: 'slate' },
   { id: 'worship', label: 'عبادات وطاعات', icon: 'Heart', color: 'emerald' },
   { id: 'work', label: 'عمل ومشاريع', icon: 'Briefcase', color: 'blue' },
   { id: 'study', label: 'دراسة وتعلّم', icon: 'GraduationCap', color: 'purple' },
   { id: 'personal', label: 'شخصي وصحي', icon: 'User', color: 'amber' },
   { id: 'family', label: 'أهل وعائلة', icon: 'Home', color: 'rose' },
   { id: 'other', label: 'عام وأخرى', icon: 'Tag', color: 'slate' },
 ];
 
 export const PRIORITY_CONFIG = {
   urgent: { label: 'عاجل جداً', color: 'text-rose-600 bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-900', badgeColor: 'bg-rose-500', weight: 4 },
   high: { label: 'أولوية عالية', color: 'text-amber-700 bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-900', badgeColor: 'bg-amber-500', weight: 3 },
   medium: { label: 'أولوية متوسطة', color: 'text-blue-700 bg-blue-50 dark:bg-blue-950/40 border-blue-200 dark:border-blue-900', badgeColor: 'bg-blue-500', weight: 2 },
   low: { label: 'أولوية عادية', color: 'text-slate-600 bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700', badgeColor: 'bg-slate-400', weight: 1 },
 };
 
 function getLocalTodos(uid) {
   if (!uid) return [];
   try {
     const raw = localStorage.getItem(`mutabi_todos_${uid}`);
     return raw ? JSON.parse(raw) : [];
   } catch {
     return [];
   }
 }
 
 function setLocalTodos(uid, items) {
   if (!uid) return;
   try {
     localStorage.setItem(`mutabi_todos_${uid}`, JSON.stringify(items));
   } catch {}
 }
 
 function getPendingTodoList(uid) {
   const latestAction = getOfflineQueue()
     .filter(
       (action) =>
         ['SAVE_TODO', 'DELETE_TODO', 'SYNC_TODOS'].includes(action.type) &&
         action.uid === uid &&
         Array.isArray(action.todosList),
     )
     .sort((a, b) => (a.timestamp || 0) - (b.timestamp || 0))
     .at(-1);
   return latestAction?.todosList || null;
 }
 
 // ==========================================
 // 2. Custom Hook: useTodos (Real-time Firestore Sync)
 // ==========================================
 export function useTodos() {
   const { user } = useAuth();
   const [todos, setTodos] = useState(() => getLocalTodos(user?.uid));
   const [loading, setLoading] = useState(false);
   const [syncStatus, setSyncStatus] = useState('synced'); // 'synced' | 'syncing' | 'pending' | 'error'
   const [lastSyncedTime, setLastSyncedTime] = useState(null);
   const [errorMessage, setErrorMessage] = useState(null);
 
   // Synchronize with Firestore in Real-Time
   useEffect(() => {
     if (!user?.uid) {
       setTodos([]);
       setSyncStatus('synced');
       return;
     }
 
     // 1. Initial cached load for immediate UI display
     const cached = getLocalTodos(user.uid);
     if (cached && cached.length > 0) {
       setTodos(cached);
     }
 
     setSyncStatus('syncing');
 
     // 2. Real-time Firestore Listener
     let isSubscribed = true;
     const todosRef = collection(db, 'users', user.uid, 'todos');
 
     const unsubscribe = onSnapshot(
       todosRef,
       (snapshot) => {
         if (!isSubscribed) return;
         const cloudTodos = snapshot.docs.map((docSnap) => ({
           id: docSnap.id,
           ...docSnap.data(),
         }));
 
         // Sort descending by creation date
         cloudTodos.sort((a, b) => {
           const aData = /** @type {any} */ (a);
           const bData = /** @type {any} */ (b);
           return (bData.createdAt || '').localeCompare(aData.createdAt || '');
         });
 
         const pendingTodos = getPendingTodoList(user.uid);
         // Keep the latest local edits visible while their Firestore write is pending.
         if (pendingTodos) {
           setTodos(pendingTodos);
           setLocalTodos(user.uid, pendingTodos);
           setSyncStatus('pending');
         } else if (cloudTodos.length > 0 || snapshot.metadata.fromCache === false) {
           setTodos(cloudTodos);
           setLocalTodos(user.uid, cloudTodos);
           setSyncStatus('synced');
         }
 
         if (!pendingTodos) {
           setLastSyncedTime(new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
         }
         setErrorMessage(null);
         setLoading(false);
       },
       (err) => {
         if (!isSubscribed) return;
         console.warn('Firestore subcollection listener error:', err);
         const pendingTodos = getPendingTodoList(user.uid);
         const fallbackTodos = pendingTodos || getLocalTodos(user.uid);
         if (Array.isArray(fallbackTodos)) {
           setTodos(fallbackTodos);
           setLocalTodos(user.uid, fallbackTodos);
           setSyncStatus(pendingTodos ? 'pending' : 'synced');
           setErrorMessage(null);
         } else {
           setSyncStatus('error');
           setErrorMessage(err.message || 'تعذر الاتصال بالسحابة');
         }
         setLoading(false);
       }
     );
 
     return () => {
       isSubscribed = false;
       unsubscribe();
     };
   }, [user?.uid]);
 
   // Dual-Write helper: Writes to both subcollection AND user document in Firestore
   const syncToFirestore = useCallback(
     async (nextTodos, specificTodoAction = null) => {
       if (!user?.uid) {
         return { success: false, pending: false, error: new Error('يجب تسجيل الدخول لمزامنة المهام.') };
       }
 
       setSyncStatus('syncing');
 
       let subcollectionSuccess = false;
       let writeError = null;
       const queueTodoChange = () => {
         enqueueOfflineAction({
           type: specificTodoAction?.action === 'delete' ? 'DELETE_TODO' : 'SAVE_TODO',
           key: `TODO_${specificTodoAction?.todoId || 'all'}`,
           uid: user.uid,
           todoId: specificTodoAction?.todoId,
           data: specificTodoAction?.data,
           todosList: nextTodos,
         });
         setSyncStatus('pending');
         setLastSyncedTime('محفوظ ومؤمّن محلياً (المزامنة تلقائية عند الاتصال)');
       };
       if (!navigator.onLine) {
         queueTodoChange();
         return { success: false, pending: true };
       }
       try {
         if (specificTodoAction) {
           const { action, todoId, data } = specificTodoAction;
           const todoRef = doc(db, 'users', user.uid, 'todos', todoId);
           let result;
           if (action === 'set') result = await settleOrTimeout(setDoc(todoRef, data), 4000);
           if (action === 'update') result = await settleOrTimeout(updateDoc(todoRef, data), 4000);
           if (action === 'delete') result = await settleOrTimeout(deleteDoc(todoRef), 4000);
           subcollectionSuccess = result !== 'pending';
         } else {
           const writes = await Promise.all(nextTodos.map((todo) => settleOrTimeout(
             setDoc(doc(db, 'users', user.uid, 'todos', String(todo.id)), todo, { merge: true }),
             4000,
           )));
           subcollectionSuccess = writes.every((result) => result !== 'pending');
         }
       } catch (err) {
         console.warn('subcollection write note:', err?.message);
         writeError = err;
       }
       const allWritesSucceeded = subcollectionSuccess;
       if (allWritesSucceeded) {
         setSyncStatus('synced');
         setLastSyncedTime(new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
         setErrorMessage(null);
         return { success: true, pending: false };
       } else {
         queueTodoChange();
         setErrorMessage(
           writeError && !['unavailable', 'deadline-exceeded', 'network-request-failed'].includes(writeError.code)
             ? 'تم حفظ التغيير على هذا الجهاز، لكن تعذّر رفعه إلى السحابة. تحقّق من صلاحيات الحساب.'
             : null,
         );
         return { success: false, pending: true, error: writeError };
       }
     },
     [user?.uid]
   );
 
   // Auto-update status when offline background sync completes
   useEffect(() => {
     const handleSyncEvent = (e) => {
       if (e.detail && !e.detail.isSyncing) {
         const pendingTodos = getPendingTodoList(user?.uid);
         setSyncStatus(pendingTodos ? 'pending' : 'synced');
         if (!pendingTodos) {
           setLastSyncedTime(new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
         }
         setErrorMessage(null);
       }
     };
     window.addEventListener('mutabi_sync_status', handleSyncEvent);
     return () => window.removeEventListener('mutabi_sync_status', handleSyncEvent);
   }, [user?.uid]);
 
   // Add Todo
   const addTodo = useCallback(
     async ({
       title,
       description = '',
       priority = 'medium',
       category = 'worship',
       dueDate = '',
       dueTime = '',
       isStarred = false,
       subtasks = [],
       tags = [],
     }) => {
       if (!user?.uid || !title?.trim()) return null;
 
       const todoId = `todo_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
       const now = new Date().toISOString();
 
       const newTodo = {
         id: todoId,
         uid: user.uid,
         title: title.trim(),
         description: (description || '').trim(),
         priority: priority || 'medium',
         category: category || 'worship',
         dueDate: dueDate || '',
         dueTime: dueTime || '',
         isStarred: Boolean(isStarred),
         completed: false,
         subtasks: Array.isArray(subtasks) ? subtasks : [],
         tags: Array.isArray(tags) ? tags : [],
         createdAt: now,
         updatedAt: now,
         completedAt: null,
       };
 
       const nextList = [newTodo, ...todos];
       setTodos(nextList);
       setLocalTodos(user.uid, nextList);
 
       await syncToFirestore(nextList, { action: 'set', todoId, data: newTodo });
       return newTodo;
     },
     [user?.uid, todos, syncToFirestore]
   );
 
   // Toggle Todo completed
   const toggleTodo = useCallback(
     async (todoId, currentCompleted) => {
       if (!user?.uid || !todoId) return;
 
       const now = new Date().toISOString();
       const nextCompleted = !currentCompleted;
       const updates = {
         completed: nextCompleted,
         completedAt: nextCompleted ? now : null,
         updatedAt: now,
       };
 
       const nextList = todos.map((item) =>
         item.id === todoId ? { ...item, ...updates } : item
       );
 
       setTodos(nextList);
       setLocalTodos(user.uid, nextList);
 
       await syncToFirestore(nextList, { action: 'update', todoId, data: updates });
     },
     [user?.uid, todos, syncToFirestore]
   );
 
   // Toggle task highlight
   const toggleStar = useCallback(
     async (todoId, currentStarred) => {
       if (!user?.uid || !todoId) return;
 
       const now = new Date().toISOString();
       const updates = { isStarred: !currentStarred, updatedAt: now };
 
       const nextList = todos.map((item) =>
         item.id === todoId ? { ...item, ...updates } : item
       );
 
       setTodos(nextList);
       setLocalTodos(user.uid, nextList);
 
       await syncToFirestore(nextList, { action: 'update', todoId, data: updates });
     },
     [user?.uid, todos, syncToFirestore]
   );
 
   // Update Todo
   const updateTodo = useCallback(
     async (todoId, updates) => {
       if (!user?.uid || !todoId) return;
 
       const now = new Date().toISOString();
       const sanitized = { ...updates, updatedAt: now };
 
       const nextList = todos.map((item) =>
         item.id === todoId ? { ...item, ...sanitized } : item
       );
 
       setTodos(nextList);
       setLocalTodos(user.uid, nextList);
 
       await syncToFirestore(nextList, { action: 'update', todoId, data: sanitized });
     },
     [user?.uid, todos, syncToFirestore]
   );
 
   // Delete Todo
   const deleteTodo = useCallback(
     async (todoId) => {
       if (!user?.uid || !todoId) return;
 
       const nextList = todos.filter((item) => item.id !== todoId);
       setTodos(nextList);
       setLocalTodos(user.uid, nextList);
 
       await syncToFirestore(nextList, { action: 'delete', todoId });
     },
     [user?.uid, todos, syncToFirestore]
   );
 
   // Toggle Subtask
   const toggleSubtask = useCallback(
     async (todoId, subtaskId) => {
       let targetTodo = null;
       const nextList = todos.map((item) => {
         if (item.id === todoId) {
           const updatedSubtasks = (item.subtasks || []).map((sub) =>
             sub.id === subtaskId ? { ...sub, completed: !sub.completed } : sub
           );
           const allCompleted = updatedSubtasks.length > 0 && updatedSubtasks.every((s) => s.completed);
           targetTodo = {
             ...item,
             subtasks: updatedSubtasks,
             ...(allCompleted && !item.completed ? { completed: true, completedAt: new Date().toISOString() } : {}),
             updatedAt: new Date().toISOString(),
           };
           return targetTodo;
         }
         return item;
       });
 
       setTodos(nextList);
       setLocalTodos(user?.uid, nextList);
 
       if (targetTodo) {
         await syncToFirestore(nextList, {
           action: 'update',
           todoId,
           data: {
             subtasks: targetTodo.subtasks,
             completed: targetTodo.completed,
             updatedAt: targetTodo.updatedAt,
           },
         });
       }
     },
     [user?.uid, todos, syncToFirestore]
   );
 
   // Add Subtask
   const addSubtask = useCallback(
     async (todoId, title) => {
       if (!title?.trim() || !user?.uid) return;
 
       const newSub = {
         id: `sub_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
         title: title.trim(),
         completed: false,
       };
 
       let updatedSubtasks = [];
       const nextList = todos.map((item) => {
         if (item.id === todoId) {
           updatedSubtasks = [...(item.subtasks || []), newSub];
           return { ...item, subtasks: updatedSubtasks, updatedAt: new Date().toISOString() };
         }
         return item;
       });
 
       setTodos(nextList);
       setLocalTodos(user.uid, nextList);
 
       await syncToFirestore(nextList, {
         action: 'update',
         todoId,
         data: { subtasks: updatedSubtasks, updatedAt: new Date().toISOString() },
       });
     },
     [user?.uid, todos, syncToFirestore]
   );
 
   // Remove Subtask
   const deleteSubtask = useCallback(
     async (todoId, subtaskId) => {
       if (!user?.uid) return;
 
       let updatedSubtasks = [];
       const nextList = todos.map((item) => {
         if (item.id === todoId) {
           updatedSubtasks = (item.subtasks || []).filter((s) => s.id !== subtaskId);
           return { ...item, subtasks: updatedSubtasks, updatedAt: new Date().toISOString() };
         }
         return item;
       });
 
       setTodos(nextList);
       setLocalTodos(user.uid, nextList);
 
       await syncToFirestore(nextList, {
         action: 'update',
         todoId,
         data: { subtasks: updatedSubtasks, updatedAt: new Date().toISOString() },
       });
     },
     [user?.uid, todos, syncToFirestore]
   );
 
   // Clear completed
   const clearCompleted = useCallback(async () => {
     if (!user?.uid) return;
 
     const completedIds = todos.filter((t) => t.completed).map((t) => t.id);
     const activeList = todos.filter((t) => !t.completed);
 
     setTodos(activeList);
     setLocalTodos(user.uid, activeList);
 
     const failedDeletes = [];
     for (const id of completedIds) {
       try {
         const result = await settleOrTimeout(
           deleteDoc(doc(db, 'users', user.uid, 'todos', id)),
           4000,
         );
         if (result === 'pending') failedDeletes.push(id);
       } catch (error) {
         console.warn('Failed to delete completed todo:', error);
         failedDeletes.push(id);
       }
     }
 
     await syncToFirestore(activeList);
     if (failedDeletes.length) {
       failedDeletes.forEach((todoId) => {
         enqueueOfflineAction({
           type: 'DELETE_TODO',
           key: `TODO_${todoId}`,
           uid: user.uid,
           todoId,
           todosList: activeList,
         });
       });
       setSyncStatus('pending');
       setErrorMessage('أُخفيت المهام المكتملة محليًا، لكن تعذّر تأكيد حذف بعضها من السحابة؛ ستُعاد محاولة المزامنة.');
     }
   }, [user?.uid, todos, syncToFirestore]);
 
   // Manual verify & sync function to let user test live Firestore connection
   const forceVerifyCloud = useCallback(async () => {
     if (!user?.uid) return false;
     setSyncStatus('syncing');
     try {
       // Test read user document
       await getDoc(doc(db, 'users', user.uid));
       // Sync active list
       const result = await syncToFirestore(todos);
       if (!result?.success) {
         setSyncStatus(result?.pending ? 'pending' : 'error');
         setErrorMessage(
           result?.pending
             ? 'تم وضع البيانات في طابور المزامنة، لكن لم يتم تأكيد وصولها إلى السحابة بعد.'
             : result?.error?.message || 'تعذر تأكيد المزامنة السحابية.'
         );
         return false;
       }
       setSyncStatus('synced');
       setLastSyncedTime(new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
       return true;
     } catch (e) {
       setSyncStatus('error');
       setErrorMessage(e?.message);
       return false;
     }
   }, [user?.uid, todos, syncToFirestore]);
 
   const totalCount = todos.length;
   const completedCount = todos.filter((t) => t.completed).length;
   const activeCount = totalCount - completedCount;
   const starredCount = todos.filter((t) => t.isStarred && !t.completed).length;
   const completionRate = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
 
   return {
     todos,
     loading,
     syncStatus,
     lastSyncedTime,
     errorMessage,
     forceVerifyCloud,
     addTodo,
     toggleTodo,
     toggleStar,
     updateTodo,
     deleteTodo,
     toggleSubtask,
     addSubtask,
     deleteSubtask,
     clearCompleted,
     stats: {
       totalCount,
       completedCount,
       activeCount,
       starredCount,
       completionRate,
     },
   };
 }
