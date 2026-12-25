p='/tmp/claude-0/s/919849602988/scratchpad/katip/sars.mjs'
s=open(p).read()
s=s.replace("if ((girinti === 0) !== (Y()[a - 1] <= 10)) hata('devam satırı yanlış');",
 "if ((girinti === 0) !== (Y()[a - 1] === 0 || Y()[a - 1] === 10)) hata(`devam satırı yanlış: satır ${k} girinti ${girinti} önceki bayt ${Y()[a-1]} yer ${a-M}`);")
s=s.replace("  if (g('Boş') > 0x340000)", """  // geçmişin kayıtları zincir gibi birbirine bağlı mı
  const G = g('Geçmiş'), geri = g('Geri'), ileri = g('İleri'), son2 = G + g('Sınır') * 2 + 28;
  if (geri < G || ileri < geri || ileri > son2) hata(`geçmiş taştı ${geri - G} ${ileri - G} ${son2 - G}`);
  let q = G, gördü = q === geri; while (q < ileri) { const boy = W()[q >> 2]; if (boy < 24 || boy & 3) hata('kayıt boyu bozuk ' + boy); if (W()[(q + boy >> 2) - 1] !== boy) hata('kaydın kuyruğu bozuk'); if (W()[(q >> 2) + 2] + W()[(q >> 2) + 3] + 24 > boy) hata('kayıt sığmamış'); q += boy; if (q === geri) gördü = true; }
  if (q !== ileri || !gördü) hata('geçmiş zinciri kopuk');
  if (g('Yanlış') && !Y()[g('Dipnot')]) hata('notsuz yanlış işareti');
  if (g('Kurulacak') && !Y()[g('Dipnot')]) hata('notsuz kurma sözü');
  if (g('Basılan') !== BOŞTA && !tutuyor) hata('düğme basılı kaldı');
  if (g('Kaydı') < 0) hata('sayfa yukarı kaçtı');
  if (g('Boş') > 0x340000)""")
s=s.replace("const denetle = () => {", "const BOŞTA = +(process.env.BOSTA ?? -1); let tutuyor = 0;\nconst denetle = () => {")
open('sars2.mjs','w').write(s)
