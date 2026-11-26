const q = (s) => "https://archive.org/advancedsearch.php?q=" + encodeURIComponent(s) + "&fl[]=identifier&fl[]=title&rows=15&output=json";
(async () => {
  for (const s of ['title:(البهتيمي) AND mediatype:audio', 'title:(شبيب) AND mediatype:audio', 'title:(بهتيمي)']) {
    try {
      const r = await fetch(q(s)); const j = await r.json();
      console.log("==", s, j.response.numFound);
      for (const d of j.response.docs) console.log("   ", d.identifier, "|", d.title);
    } catch (e) { console.log("ERR", s, e.message); }
  }
})();
