// Özellik parçalarının sözcük boyu: her parça ortak bir çerçevede derlenir, çerçevenin boyu çıkarılır
import { Derleyici, dök } from '/home/user/murekkep/js/derleyici.js';
const boy = (ilk, gövde) => { const m = `#: x\niş f(p, t, v, s, kod)\n${ilk.map((x) => '    ' + x).join('\n')}\n    döngü p\n        p{0} = v\n${gövde.map((x) => '        ' + x).join('\n')}\n        v = p{1}\n`; const d = new Derleyici({ kod: 0x20, veri: 0x7000, genel: 0x4000 }); d.derle(m); if (d.Hata) { console.log(m, d.Hata); return NaN; } if (process.argv[2]) console.log(dök(d.sözcük, 8, d.Kod)); return d.Kod; };
const taban = boy(['z = 0'], ['z = 0']) - 2;
const P = {
  'kaydırma (c1..c3)': [[], ['kopyala(t + 4, t, 8); t[0] = v']],
  'dizi': [['dizi = 0'], ['dizi = dizi << 3 | s']],
  'dizi<<k türevi': [[], ['t[16] = p << 23']],
  'dizi t içinde, türev yok': [[], ['t[17] = t[17] << 3 | s']],
  'toplu (t içinde ham)': [[], ['eğer s != (t[20] & 7): t[20] = t[20] << 3 | s']],
  'toplu (yerel) + 1 türev': [['toplu = 0'], ['eğer s != (toplu & 7): toplu = toplu << 3 | s', 't[20] = toplu << 26']],
  'im + söz başı (kel yerel), 1 türev': [['kel = 0', 'im = 0'], ['eğer s > 2', '    eğer değil kel: im <<= 8', 'yoksa eğer s: im = im << 8 | v', 'kel = s > 2', 't[30] = im << 24']],
  'H0': [[], ['t[40] = (t[40] + v) * 0x2F0B4C47']],
  'H0,H1 döngüsüz + kaydırma': [['kel = 0'], ['eğer s > 2 ve değil kel: t[41] = t[40]; t[40] = 0', 'kel = s > 2', 't[40] = (t[40] + v) * 0x2F0B4C47', 't[41] = (t[41] + v) * 0x2F0B4C47']],
  'w0 (söz özeti)': [[], ['t[50] = (t[50] + v) * 0x2F0B4C47', 'eğer s < 3: t[50] = 0']],
  'w0 küçük harfle': [[], ['t[50] = (t[50] + (v | 32)) * 0x2F0B4C47', 'eğer s < 3: t[50] = 0']],
  'satır başı izleme + üst': [['satır = p', 'önceki = p'], ['eğer v == 10: önceki = satır; satır = p + 1', 't[55] = önceki{p + 1 - satır}']],
  'kip': [['kip = 0'], ['eğer v == \'"\': kip ^= 2', 'eğer v == \'#\': kip |= 1', 'eğer v == 10: kip = 0']],
  'satır özeti (sh)': [[], ['t[62] = (t[62] + v) * 0x2F0B4C47', 'eğer v == 10: t[62] = 0']],
  'eşleşme E': [['eş = 0', 'h = 0'], ['h = (h + v) * 0x2F0B4C40', 'eş += 1', 'eğer eş{-1} != v: eş = (t + (h >>> 14 << 2))[0]', '(t + (h >>> 14 << 2))[0] = p + 1', 't[65] = eş{0}']],
  'izleyen T2 (o2)': [[], ['a = t + (t[1] << 8 | t[0]) * 4', 'a[0] = a[0] << 8 | v', 't[77] = (t + (t[0] << 8 | v) * 4)[0] << 24']],
  'kb (boşluk sayısı)': [[], ['t[86] += 1', 'eğer s: t[86] = 0']],
  'ayraç: çağrı': [[], ["eğer v == '(' veya v == '[' veya v == '{': t[80] = t[50]", "eğer v == ')' veya v == ']' veya v == '}': t[80] = 0"]],
  'ayraç derinliği': [[], ["eğer v == '(' veya v == '[' veya v == '{': t[81] += 1", "eğer v == ')' veya v == ']' veya v == '}': t[81] -= 1", 'eğer v == 10: t[81] = 0']],
  'ayraç derinliği bit oyunu': [[], ["eğer (v & 0x5F) - 8 >> 1 == 0 : t[81] += 9 - (v & 0x5f)"]],
  'ilk (girinti+ilk harf)': [[], ['eğer t[58] < 64: t[58] += 1 + s * v * 64', 'eğer v == 10: t[58] = 0']],
};
for (const [ad, [i, g]] of Object.entries(P)) console.log(String(boy(i, g) - taban).padStart(4), 'söz', ad);
