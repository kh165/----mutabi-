(async () => {
  const r = await fetch("https://mp3quran.net/api/v3/reciters?language=ar");
  const j = await r.json();
  const keep = j.reciters.filter(x => {
    const n = x.name + " " + (x.moshaf || []).map(m=>m.name+" "+(m.server||"")).join(" ");
    return /بهتيمي|بهتيمى|شبيب|رفعت|إسماعيل|اسمال|نعينع|نعينع|الحصري|عبدالباس|المنشاوي|المنشاوى/.test(n);
  });
  for (const x of keep) console.log(x.id, "|", x.name, "|", (x.moshaf||[]).map(m=>m.name+"::"+(m.server||"")).slice(0,8).join(" ; "));
})();
