const A = process.env.AGAC;
const { sistemiDerle, Başsız, dolapYap } = await import(A + '/araclar/ortak.mjs');
const { bayta, metne, harfKodu } = await import(A + '/js/harfler.js');
const d = sistemiDerle({ sessiz: true });
const s = d.derleyici.simgeler;
for (const dosya of ['açılış', 'tohum', 'gravür', 'hat', 'önsöz']) {
  const o = new Başsız(d, {});
  const değer = (ad) => o.makine.sözcük[s.get(ad).değer];
  const sözü = (a) => metne(o.makine.bayt.slice(a, a + 200)).replace(/\0.*/s, '');
  const kare = (n) => { for (let i = 0; i < n; i++) o.kareYürüt(6e8); };
  o.bölümeGit(1);
  let r = '';
  try {
    // dizinde dosyayı bul: oklarla in, giriş
    const Dizin = () => değer('Dizin') >> 2, W = o.makine.sözcük;
    let i = 0; for (; i < değer('Dizin_n'); i++) { const p = W[Dizin() + i]; if (p > 4 && sözü(W[p >> 2]) === dosya) break; }
    if (i === değer('Dizin_n')) { o.çek('/tmp/claude-0/s/919849602988/scratchpad/katip-denetim/c/yok.png', 1); console.log(dosya, 'dizinde yok'); continue; }
    for (let k = 1; k < i; k++) { o.tuş(4); kare(1); }
    o.tuş(10); kare(3);
    r += `açılan ${sözü(değer('Açılan'))}`;
    o.tuş(5); kare(20);
    r += ` | dipnot "${sözü(değer('Dipnot')).replace(/\n/g, ' ')}"`;
    if (process.env.IKI) { o.tuş(5); kare(40); r += ' | ikinciden sonra ' + (o.makine.durum); }
    o.çek('/tmp/claude-0/s/919849602988/scratchpad/katip-denetim/c/tohum-' + dosya + '.png', 1);
  } catch (e) { r += ' HATA ' + e.message.slice(0, 80); }
  console.log(dosya, '→', r);
}
