(async () => {
  for (const id of ["alfirdwsiy35685656568568568_gmail_132", "muhammad-ahmad-shabeeb", "20220308_202203"]) {
    try {
      const r = await fetch("https://archive.org/metadata/" + id);
      const j = await r.json();
      const files = (j.files || []).filter(f => /\.mp3$/i.test(f.name));
      console.log("==", id, "|", (j.metadata || {}).title, "| mp3:", files.length);
      console.log("   samples:", files.slice(0, 5).map(f => f.name).join(" , "));
    } catch (e) { console.log("ERR", id, e.message); }
  }
})();
