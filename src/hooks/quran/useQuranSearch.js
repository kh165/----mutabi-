import { useEffect, useRef, useState } from 'react';
import { searchQuran } from '../../lib/quranFoundationApi.js';

/** Debounced Quran search state; stale responses never replace newer results. */
export function useQuranSearch(query, enabled = true, delay = 350) {
  const [results, setResults] = useState({ query: '', surahs: [], verses: [], total: 0 });
  const [loading, setLoading] = useState(false);
  const requestIdRef = useRef(0);

  useEffect(() => {
    const requestId = ++requestIdRef.current;
    if (!enabled) {
      setLoading(false);
      return undefined;
    }

    const cleanQuery = query.trim();
    if (!cleanQuery) {
      setResults({ query: '', surahs: [], verses: [], total: 0 });
      setLoading(false);
      return undefined;
    }

    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const nextResults = await searchQuran(cleanQuery);
        if (requestIdRef.current === requestId) setResults(nextResults);
      } catch (error) {
        console.warn('Quran search failed:', error);
        if (requestIdRef.current === requestId) {
          setResults({ query: cleanQuery, surahs: [], verses: [], total: 0 });
        }
      } finally {
        if (requestIdRef.current === requestId) setLoading(false);
      }
    }, delay);

    return () => clearTimeout(timer);
  }, [query, enabled, delay]);

  return { results, loading };
}
