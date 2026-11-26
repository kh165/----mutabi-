(async () => {
  const r = await fetch("http://api.alquran.cloud/v1/edition?format=audio&type=versebyverse");
  const j = await r.json();
  for (const e of j.data) console.log(e.identifier, "|", e.name, "|", e.englishName);
})();
