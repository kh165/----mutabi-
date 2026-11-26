const urls = [
  "https://alkabbah.com/scholar/178/mohmd-ahmd-shbyb/recitations",
  "https://alkabbah.com/recitations/playlist/733873",
  "https://www.etilawa.com/ar/reciters/kamel-yousef-al-bahtimi",
  "https://tilawah.net/authors/kaml-yosf-albhtymy",
];
(async () => {
  for (const u of urls) {
    try {
      const r = await fetch(u, { headers: { "User-Agent": "Mozilla/5.0" } });
      const t = await r.text();
      const mps = [...new Set((t.match(/https?:\/\/[^"'\s]+\.mp3/g) || []))].slice(0, 6);
      console.log("==", r.status, u, "len", t.length);
      for (const m of mps) console.log("   ", m);
    } catch (e) { console.log("ERR", u, e.message); }
  }
})();
