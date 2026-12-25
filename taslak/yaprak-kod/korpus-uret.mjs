import { uret, yaz, var_, B } from './korpus.mjs';
const G = ['gravur', { damlaGenlesme: 0.05, titreme: 0.03 }], D = ['dalga', { resim: B.RESIMLER.dalga, damlaGenlesme: 0.08, titreme: 0.04 }];
const iyi = { bulanik: { gauss: 0.8 }, gurultu: { atis: 0.0006, okuma: 0.004 }, keskin: { miktar: 0.5 }, jpeg: 90 };
const liste = {
  // 12 MP, dört yaprak birden
  dort1: { tabaka: G, kadraj: { bolge: 'dort', en: 3024, boy: 4032, donus: 1 }, cekim: iyi },
  dort2: { tabaka: D, kadraj: { bolge: 'dort', en: 4032, boy: 3024, donus: 88, egimX: 6, egimY: 4 }, cekim: { ...iyi, bulanik: { gauss: 1.0 }, isik: { gx: 0.25, gy: 0.1 } } },
  dort3: { tabaka: G, kadraj: { bolge: 'dort', en: 3024, boy: 4032, donus: 183, egimX: 12, yuzey: { yon: 10, genlik: 14, dalga: 900, faz: 1 } }, cekim: { ...iyi, isik: { golge: [{ x: 0.4, y: 0.6, aci: 0.7, yumusak: 0.02, siddet: 0.5 }] } } },
  dort4: { tabaka: D, kadraj: { bolge: 'dort', en: 3024, boy: 4032, donus: 5, egimY: 15 }, cekim: { ...iyi, bulanik: { gauss: 1.2 }, gurultu: { atis: 0.0015, okuma: 0.008 }, jpeg: 80 } },
  // tek yaprak yakın
  yakin1: { tabaka: G, kadraj: { bolge: 0, en: 3024, boy: 4032, donus: 2 }, cekim: iyi },
  yakin2: { tabaka: D, kadraj: { bolge: 1, en: 3024, boy: 4032, donus: 175, egimX: 35 }, cekim: { ...iyi, bulanik: { gauss: 1.5 } } },
  yakin3: { tabaka: G, kadraj: { bolge: 2, en: 3024, boy: 4032, donus: 33, egimY: 20, yuzey: { yon: 60, genlik: 25, dalga: 500, faz: 0.5 } }, cekim: { ...iyi, bulanik: { disk: 3 } } },
  // video karesi
  video1: { tabaka: G, kadraj: { bolge: 0, en: 1080, boy: 1920, donus: 3 }, cekim: { ...iyi, jpeg: 75 } },
  video2: { tabaka: D, kadraj: { bolge: 3, en: 1080, boy: 1920, donus: 186, egimX: 14, egimY: 5 }, cekim: { ...iyi, bulanik: { gauss: 1.0 }, jpeg: 70 } },
  // zorlar
  z30g14: { tabaka: G, kadraj: { bolge: 0, olcek: 3.0, donus: 4 }, cekim: { ...iyi, bulanik: { gauss: 1.4 } } },
  z30g17: { tabaka: G, kadraj: { bolge: 0, olcek: 3.0, donus: 4 }, cekim: { ...iyi, bulanik: { gauss: 1.7 } } },
  z25g10: { tabaka: G, kadraj: { bolge: 0, olcek: 2.5, donus: 7 }, cekim: { ...iyi, bulanik: { gauss: 1.0 } } },
  z22g08: { tabaka: G, kadraj: { bolge: 0, olcek: 2.2, donus: 7 }, cekim: { ...iyi, bulanik: { gauss: 0.8 } } },
  disk25: { tabaka: G, kadraj: { bolge: 0, olcek: 3.5, donus: 95 }, cekim: { ...iyi, bulanik: { gauss: 0.6, disk: 2.5 } } },
  hareket6: { tabaka: G, kadraj: { bolge: 0, olcek: 3.5, donus: 2 }, cekim: { ...iyi, bulanik: { gauss: 0.8, hareket: [6, 20] } } },
  egik35: { tabaka: G, kadraj: { bolge: 0, olcek: 4, donus: 10, egimX: 35 }, cekim: { ...iyi, bulanik: { gauss: 1.0 } } },
  kivrik1: { tabaka: G, kadraj: { bolge: 0, olcek: 3.6, donus: 5, egimX: 10, yuzey: { yon: 20, genlik: 40, dalga: 600, faz: 0.7 } }, cekim: iyi },
  kivrik2: { tabaka: D, kadraj: { bolge: 1, olcek: 3.6, donus: -8, egimY: 12, yuzey: { yon: 75, genlik: 14, dalga: 230, faz: 0.2 } }, cekim: iyi },
  burusuk: { tabaka: G, kadraj: { bolge: 0, olcek: 3.8, donus: 3, yuzey: { yon: 0, genlik: 5, dalga: 900, burusuk: [{ x: -100, y: -260, r: 40, g: 9 }, { x: -230, y: -150, r: 30, g: -7 }, { x: -150, y: -60, r: 50, g: 10 }, { x: -300, y: -350, r: 60, g: -10 }] } }, cekim: iyi },
  katli: { tabaka: G, kadraj: { bolge: 0, olcek: 3.8, donus: 3, egimX: 8, yuzey: { yon: 90, genlik: 3, dalga: 900, kat: [{ a: -230, egim: 0.35 }, { a: -120, egim: -0.4 }] } }, cekim: iyi },
  // hasar
  kahve: { tabaka: G, kadraj: { bolge: 0, olcek: 3.6, donus: 3 }, cekim: iyi, hasar: (t) => { const y = t.yerler[0]; B.leke(t, y.x0 + 130, y.y0 + 150, 90); B.leke(t, y.x0 + 300, y.y0 + 380, 60, { tohum: 9, koyu: 0.6 }); } },
  karalama: { tabaka: G, kadraj: { bolge: 0, olcek: 3.6, donus: 3 }, cekim: iyi, hasar: (t) => { const y = t.yerler[0]; B.rasgeleKarala(t, y, 9, 3, B.rasgele(4)); } },
  damga8: { tabaka: G, kadraj: { bolge: 0, olcek: 3.6, donus: 3 }, cekim: iyi, hasar: (t) => { const y = t.yerler[0]; B.damgala(t, y.x0 + 200, y.y0 + 220, 62, 30); } },
  yirtikkose: { tabaka: G, kadraj: { bolge: 0, olcek: 3.6, donus: 3 }, cekim: iyi, hasar: (t) => { const y = t.yerler[0]; B.yirt(t, y.x0 + 270, y.y0 + 380, y.x0 + 345, y.y0 + 460); } },
  dusukisik: { tabaka: G, kadraj: { bolge: 0, olcek: 3.6, donus: 3 }, cekim: { ...iyi, isik: { seviye: 0.12, gx: 0.3 }, gurultu: { atis: 0.003, okuma: 0.008 } } },
  parlama: { tabaka: G, kadraj: { bolge: 0, olcek: 3.6, donus: 3 }, cekim: { ...iyi, isik: { seviye: 0.5, parlama: { x: 0.6, y: 0.3, r: 0.15, g: 0.45 } } } },
  ekran: { tabaka: ['piksel', { pikselli: true, K: 8, kagit: 0.95, murekkep: 0.03 }], kadraj: { bolge: 0, olcek: 4, donus: 2, egimY: 5 }, cekim: { ...iyi, bulanik: { gauss: 0.9 } } },
};
const suz = process.argv.slice(2);
for (const [ad, t] of Object.entries(liste)) { if (suz.length ? !suz.includes(ad) : var_(ad)) continue; const t0 = performance.now(); const f = uret(t); yaz(ad, f); console.log(ad, f.en, f.boy, 'olcek', f.k.olcek.toFixed(2), 'gorunen', f.gorunen.map((g) => g.toFixed(2)).join(' '), (performance.now() - t0).toFixed(0)); }
