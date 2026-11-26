const urls = [
  "https://quranicaudio.com/quran/",
  "https://quranicaudio.com/api/quran/reciters",
  "https://zekr.online/author/6031/mhmd-ahmd-shbyb/quran",
  "https://www.mp3quran.net/api/v3/reciters?language=ar&reciter=bahtimi",
];
(async () => {
  for (const u of urls) {
    try {
      const r = await fetch(u, { headers: { "User-Agent": "Mozilla/5.0" } });
      const t = await r.text();
      const mps = [...new Set((t.match(/[A-Za-z0-9_\-]*(?:bahitimi|bahtimi|shabib|shbyb|rifaat|refaat)[A-Za-z0-9_\-]*/gi) || []))].slice(0, 12);
      console.log("==", r.status, u, "len", t.length);
      console.log("   hits:", mps.join(", "));
    } catch (e) { console.log("ERR", u, e.message); }
  }
})();
