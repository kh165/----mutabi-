import { useMemo, useState } from 'react';
import { Headphones, SkipBack, SkipForward, Volume2 } from 'lucide-react';
import { SURAHS } from '../data/quran.js';
import { RECITERS } from '../components/quran/constants.js';

const RECITER_STORAGE_KEY = 'mutabi_quran_reciter';

function getInitialReciter() {
  try {
    const saved = localStorage.getItem(RECITER_STORAGE_KEY);
    return RECITERS.some((reciter) => reciter.id === saved) ? saved : 'husary';
  } catch {
    return 'husary';
  }
}

export function QuranListeningPage() {
  const [reciterId, setReciterId] = useState(getInitialReciter);
  const [surahNumber, setSurahNumber] = useState(1);
  const [autoAdvance, setAutoAdvance] = useState(false);
  const [audioError, setAudioError] = useState('');

  const reciter = useMemo(
    () => RECITERS.find((item) => item.id === reciterId) || RECITERS[0],
    [reciterId],
  );
  const surah = SURAHS[surahNumber - 1] || SURAHS[0];

  const updateReciter = (event) => {
    const nextId = event.target.value;
    setReciterId(nextId);
    setAudioError('');
    try {
      localStorage.setItem(RECITER_STORAGE_KEY, nextId);
    } catch {
      // The player still works when browser storage is unavailable.
    }
  };

  const stepSurah = (amount) => {
    setSurahNumber((current) => Math.min(SURAHS.length, Math.max(1, current + amount)));
    setAudioError('');
  };

  return (
    <section className="mx-auto w-full max-w-4xl space-y-4" dir="rtl">
      <header className="rounded-2xl bg-gradient-to-br from-emerald-800 to-teal-700 p-4 text-white shadow-lg sm:p-5">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/15">
            <Headphones className="h-6 w-6" aria-hidden="true" />
          </span>
          <div>
            <p className="text-xs font-bold text-emerald-100">استمع بتدبر</p>
            <h1 className="text-xl font-black sm:text-2xl">تلاوات القرآن الكريم</h1>
          </div>
        </div>
        <p className="mt-4 max-w-2xl text-sm leading-7 text-emerald-50">
          اختر قارئك وسورتك، واستمع إلى تلاوات مرتلة ومجوّدة لكبار القرّاء المصريين والعرب.
        </p>
      </header>

      <div className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:grid-cols-2">
        <label className="space-y-2">
          <span className="block text-sm font-bold text-slate-700 dark:text-slate-200">القارئ</span>
          <select
            value={reciterId}
            onChange={updateReciter}
            className="min-h-11 w-full rounded-2xl border border-slate-200 bg-slate-50 px-3 text-base font-semibold text-slate-800 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          >
            {RECITERS.map((item) => (
              <option key={item.id} value={item.id}>{item.name}</option>
            ))}
          </select>
        </label>

        <label className="space-y-2">
          <span className="block text-sm font-bold text-slate-700 dark:text-slate-200">السورة</span>
          <select
            value={surahNumber}
            onChange={(event) => {
              setSurahNumber(Number(event.target.value));
              setAudioError('');
            }}
            className="min-h-11 w-full rounded-2xl border border-slate-200 bg-slate-50 px-3 text-base font-semibold text-slate-800 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          >
            {SURAHS.map((item) => (
              <option key={item.number} value={item.number}>
                {item.number}. سورة {item.name}
              </option>
            ))}
          </select>
        </label>
      </div>

      <article className="space-y-4 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3.5 shadow-sm dark:border-emerald-900 dark:bg-emerald-950/20 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-bold text-emerald-700 dark:text-emerald-300">{reciter.name}</p>
            <h2 className="mt-1 truncate text-2xl font-black text-slate-900 dark:text-white">سورة {surah.name}</h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {surah.type === 'meccan' ? 'مكية' : 'مدنية'} · {surah.ayahsCount} آية
            </p>
          </div>
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-emerald-700 shadow-sm dark:bg-slate-900 dark:text-emerald-300">
            <Volume2 className="h-5 w-5" aria-hidden="true" />
          </span>
        </div>

        <audio
          key={`${reciter.id}-${surah.number}`}
          controls
          preload="none"
          className="w-full"
          src={reciter.getSurahUrl(surah.number)}
          onError={() => setAudioError('تعذر تحميل هذه التلاوة الآن. جرّب قارئًا آخر أو أعد المحاولة لاحقًا.')}
          onCanPlay={() => setAudioError('')}
          onEnded={() => {
            if (autoAdvance && surahNumber < SURAHS.length) stepSurah(1);
          }}
        >
          متصفحك لا يدعم تشغيل الصوت.
        </audio>

        {audioError && <p role="alert" className="text-sm font-semibold text-rose-700 dark:text-rose-300">{audioError}</p>}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-200">
            <input
              type="checkbox"
              checked={autoAdvance}
              onChange={(event) => setAutoAdvance(event.target.checked)}
              className="h-4 w-4 accent-emerald-600"
            />
            الانتقال للسورة التالية تلقائيًا
          </label>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => stepSurah(-1)}
              disabled={surahNumber <= 1}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-sm font-bold text-slate-700 hover:border-emerald-400 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            >
              <SkipForward className="h-4 w-4" aria-hidden="true" /> السابقة
            </button>
            <button
              type="button"
              onClick={() => stepSurah(1)}
              disabled={surahNumber >= SURAHS.length}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-emerald-700 px-3 text-sm font-bold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-40"
            >
              التالية <SkipBack className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </article>
    </section>
  );
}
