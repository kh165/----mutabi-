const list = [
  "https://cdn.mp3quran.net/audio/mahmoud-husary/r1/001.mp3",
  "https://cdn.mp3quran.net/audio/abdulbasit-abdulsamad/r3/001.mp3",
  "https://cdn.mp3quran.net/audio/muhammad-minshawi/r1/001.mp3",
  "https://cdn.mp3quran.net/audio/mustafa-ismail/r1/001.mp3",
  "https://cdn.mp3quran.net/audio/muhammad-refaat/r1/001.mp3",
  "https://cdn.mp3quran.net/audio/ahmad-naina/r1/001.mp3",
  "https://cdn.mp3quran.net/audio/kamel-yousef-al-bahtimi/r1/001.mp3",
  "https://cdn.mp3quran.net/audio/mohammed-ahmed-shabib/r1/001.mp3",
  "https://everyayah.com/data/Husary_128kbps/001001.mp3",
  "https://everyayah.com/data/Abdul_Basit_Murattal_192kbps/001001.mp3",
  "https://everyayah.com/data/Minshawy_Murattal_128kbps/001001.mp3",
  "https://everyayah.com/data/Mustafa_Ismail_48kbps/001001.mp3",
  "https://everyayah.com/data/Ahmed_Neana_128kbps/001001.mp3",
  "https://cdn.islamic.network/quran/audio/128/ar.husary/1.mp3",
  "https://cdn.islamic.network/quran/audio/128/ar.minshawi/1.mp3",
];
(async () => {
  for (const u of list) {
    try {
      const r = await fetch(u, { method: "GET", headers: { Range: "bytes=0-1" } });
      console.log(r.status, u);
    } catch (e) { console.log("ERR", u, e.message); }
  }
})();
