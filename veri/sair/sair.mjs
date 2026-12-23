// sair.mjs — Şair: mürekkepten bir beyin.
//
// Kâğıda sığan küçük bir sinir ağı (GRU, 62 gizli birim, 4 bitlik ağırlıklar) ve onun
// üstünde çalışan bir mani / koşma yazıcı. Ağın bütün sayıları sair.bin dosyasındadır
// (12 800 bayttan az: ağırlıklar, ölçekler, eğilimler ve tanh / üs / logaritma çizelgeleri).
//
// Bu dosya yalnızca 32 bitlik tamsayı işlemleri kullanır: toplama, çıkarma, Math.imul ile
// çarpma (taşma sarar), kaydırmalar, karşılaştırmalar, bir de tamsayı bölme ve kalan.
// Tek özel işlem kesir(x, y) = ⌊x·y / 65536⌋'dır (64 bitlik ara değerle); Mürekkep
// makinesinde bunun tek bir komutu vardır (KESİR). Kayan noktalı sayı hiç yoktur. Bu yüzden aynı
// tohumla her makinede (tarayıcıda, Node'da, Mürekkep'in kendisinde) bit bit aynı şiir çıkar.
//
// Sayı biçimi 16.16 sabit noktadır: 65536 = 1,0.
//
// Kullanım (Node 22):
//   node sair.mjs                          bir mani
//   node sair.mjs --ayak kalem             ilk dizesi "kalem" ile biten, ona kafiyeli mani
//   node sair.mjs --bicim kosma --tohum 7  üç kıtalık koşma (11 hece), son kıtada mahlas
//   node sair.mjs --bicim semai | ilahi    8 heceli koşma (âşık ya da tekke ağzıyla)
//   node sair.mjs --adet 5 --sicaklik 80   beş mani, daha temkinli örnekleme (öntanımlı 100)
//
// Kütüphane olarak:
//   import { yukle, siir } from "./sair.mjs";
//   const m = yukle(new Uint8Array(await (await fetch("sair.bin")).arrayBuffer()));
//   console.log(siir(m, { bicim: "mani", ayak: "kalem", tohum: 42 }).metin);

// ============================================================ 1. tamsayı araçları

// ⌊x·y / 65536⌋, 64 bitlik ara değerle. Makinedeki KESİR komutunun eşi (bkz. belgeler/makine.md).
export function kesir(x, y) {
  const xl = x & 0xffff, xh = x >> 16, yl = y & 0xffff, yh = y >> 16;
  return (Math.imul(Math.imul(xh, yh), 65536) + Math.imul(xh, yl) + Math.imul(xl, yh) +
          ((xl * yl) >>> 16)) | 0;   // xl·yl < 2^32: kayan noktada da kesin
}

// tanh(x), x ve sonuç 16.16. Çizelge: T[k] = tanh(k / 2^a), arası doğrusal.
function tanh16(m, x) {
  const a = x < 0 ? -x : x, k = a >> m.tanhKay;
  let t;
  if (k >= m.tanhN) t = m.T[m.tanhN];
  else t = m.T[k] + (Math.imul(m.T[k + 1] - m.T[k], a & m.tanhMaske) >> m.tanhKay);
  return x < 0 ? -t : t;
}

// σ(x) = (1 + tanh(x/2)) / 2
function sig16(m, x) {
  return (65536 + tanh16(m, x >> 1)) >> 1;
}

// 2^(d/65536), d ≤ 0; sonuç 16.16 (en çok 65535). Çizelge: E[k] = 2^(−k/32).
function us2(m, d) {
  const a = -d, n = a >> 16;
  if (n > 16) return 0;
  const k = (a >> 11) & 31, r = a & 2047;
  return (m.E[k] - (Math.imul(m.E[k] - m.E[k + 1], r) >> 11)) >> n;
}

// log2(s / 65536), s > 0; sonuç 16.16. Çizelge: L[k] = log2(1 + k/32).
function log2_16(m, s) {
  let p = 0;
  while ((s >> (p + 1)) > 0) p++;                     // en yüksek 1 bitinin yeri
  const v = p >= 13 ? s >> (p - 13) : s << (13 - p);  // 8192 ≤ v < 16384
  const k = (v - 8192) >> 8, r = v & 255;
  return ((p - 16) << 16) + m.L[k] + (Math.imul(m.L[k + 1] - m.L[k], r) >> 8);
}

// xorshift32 (yalnızca aritmetik kaydırma ile). Durum sıfır olmamalı.
export function rastgele(r) {
  let x = r[0];
  x ^= x << 13;
  x ^= (x >> 17) & 0x7fff;
  x ^= x << 5;
  r[0] = x;
  return x & 0x7fffffff;
}

export function rastgeleKur(tohum) {
  const r = new Int32Array([(tohum | 0) ^ 0x2545f491]);
  if (r[0] === 0) r[0] = 1;
  for (let i = 0; i < 8; i++) rastgele(r);
  return r;
}

// ============================================================ 2. ağ

export const V = 32;                 // harf sayısı
const OBEK = [0, 32, 45, 50];        // girdi öbeklerinin başı: harf, kalan hece, yer, tür

// sair.bin'i okur. Ağırlıklar Int8Array'e açılır, ölçekler 16.16 tamsayıya çevrilir.
export function yukle(b) {
  if (b[0] !== 0xde || b[1] !== 0x41 || b[2] !== 0xdd || b[3] !== 0x52 || b[4] !== 1)
    throw new Error("sair.bin değil");
  let p = 5;
  const H = b[p++], Vd = b[p++], F = b[p++];
  let I = 0;
  for (let i = 0; i < F; i++) I += b[p++];
  if (Vd !== V || I !== 53) throw new Error("beklenmeyen boyut");
  const bicim = [];
  for (let i = 0; i < 3; i++) { bicim.push([b[p], b[p + 1], b[p + 2]]); p += 3; }
  const biKes = b[p++], boKes = b[p++], tanhAdim = b[p++], tanhN = b[p++];
  const G = 3 * H;
  // b bitlik kodları aç: değer = kod·çarpan − kaydırma
  let q = p * 8;
  function ac(n, [bit, carpan, kay]) {
    const o = new Int8Array(n), maske = (1 << bit) - 1;
    for (let i = 0; i < n; i++) {
      const k = (b[q >> 3] | (b[(q >> 3) + 1] << 8)) >> (q & 7) & maske;
      o[i] = k * carpan - kay;
      q += bit;
    }
    q = (q + 7) & ~7;
    return o;
  }
  const Wi = ac(G * I, bicim[0]), Wh = ac(G * H, bicim[1]), Wo = ac(V * H, bicim[2]);
  p = q >> 3;
  const ei = b.subarray(p, p + G), eh = b.subarray(p + G, p + 2 * G), eo = b.subarray(p + 2 * G, p + 2 * G + V);
  p += 2 * G + V;
  const Bi = new Int32Array(G), Bo = new Int32Array(V);
  for (let i = 0; i < G; i++) Bi[i] = ((b[p + i] << 24) >> 24) << (16 - biKes);
  p += G;
  for (let i = 0; i < V; i++) Bo[i] = ((b[p + i] << 24) >> 24) << (16 - boKes);
  p += V;
  function cizelge(n) {
    const t = new Int32Array(n);
    for (let i = 0; i < n; i++) t[i] = b[p + 2 * i] | (b[p + 2 * i + 1] << 8);
    p += 2 * n;
    return t;
  }
  const T = cizelge(tanhN + 1), E = cizelge(33), L = cizelge(33);
  if (p !== b.length) throw new Error("sair.bin boyu tutmuyor");
  // 8 bitlik ölçek kodu e → 2^((e − 192)/16), 16.16
  function olcek(e) {
    const M = 2 * E[32 - 2 * (e & 15)], s = (e >> 4) - 12;
    return s >= 0 ? M << s : M >> -s;
  }
  const Si = Int32Array.from(ei, olcek), Sh = Int32Array.from(eh, olcek), So = Int32Array.from(eo, olcek);
  return {
    H, G, I, Wi, Wh, Wo, Si, Sh, So, Bi, Bo, T, E, L,
    tanhN, tanhKay: 16 - tanhAdim, tanhMaske: (1 << (16 - tanhAdim)) - 1,
    ara: new Int32Array(G), ara2: new Int32Array(G),   // adım için geçici alanlar
    islem: 0,                                         // sayılan basit işlem (bkz. adim)
  };
}

// Ağın bir adımı. h: gizli durum (Int32Array(H), 16.16; yerinde güncellenir),
// g: dört girdi dizini [harf, kalan hece, yer, tür]; logit: Int32Array(V) çıktı (16.16).
export function adim(m, h, g, logit) {
  const H = m.H, G = m.G, I = m.I, Wi = m.Wi, Wh = m.Wh, Wo = m.Wo, E = m.ara, Y = m.ara2;
  const g0 = OBEK[0] + g[0], g1 = OBEK[1] + g[1], g2 = OBEK[2] + g[2], g3 = OBEK[3] + g[3];
  for (let i = 0, wi = 0, wh = 0; i < G; i++, wi += I) {
    // girdi: tek-sıcak öbekler → dört sütunun toplamı
    E[i] = Math.imul(Wi[wi + g0] + Wi[wi + g1] + Wi[wi + g2] + Wi[wi + g3], m.Si[i]) + m.Bi[i];
    // yineleme: Σ w·h (|toplam| < 2^31: 62 · 7 · 65536)
    let t = 0;
    for (let j = 0; j < H; j++, wh++) t += Math.imul(Wh[wh], h[j]);
    Y[i] = kesir(t | 0, m.Sh[i]);
  }
  for (let k = 0; k < H; k++) {
    const r = sig16(m, E[k] + Y[k]);
    const z = sig16(m, E[H + k] + Y[H + k]);
    const n = tanh16(m, E[2 * H + k] + kesir(r, Y[2 * H + k]));
    h[k] = n + kesir(z, h[k] - n);
  }
  for (let c = 0, wo = 0; c < V; c++) {
    let t = 0;
    for (let j = 0; j < H; j++, wo++) t += Math.imul(Wo[wo], h[j]);
    logit[c] = kesir(t | 0, m.So[c]) + m.Bo[c];
  }
  // Basit işlem sayısı (her yükleme, çarpma, toplama, kaydırma, karşılaştırma, çizelge okuma
  // bir sayılır; döngü denetimi sayılmaz): çarp-topla başına 4 (iki yükleme, çarpma, toplama),
  // girdi satırı başına 10, gizli birim başına 50 (iki σ, bir tanh, iki kesir).
  m.islem += G * 10 + G * (4 * H + 2) + H * 50 + V * (4 * H + 2);
}

// ============================================================ 3. örnekleme

const LOG2E = 94548;   // log2(e), 16.16

// logit'ten izinli harflerden birini seçer. sicaklik yüzde birim (100 = 1,0).
// izin: Uint8Array(V), 1 = seçilebilir. esik (yüzde): olasılığı en olası harfinkinin bu
// kadarından az olan harfler hiç seçilmez ("en az p" örneklemesi; uydurma sözcükleri keser).
export function ornekle(m, logit, izin, sicaklik, r, esik = 0) {
  let en = -0x7fffffff;
  for (let c = 0; c < V; c++) if (izin[c] && logit[c] > en) en = logit[c];
  const K = (LOG2E * 100 / sicaklik) | 0, alt = Math.imul(65535, esik) / 100 | 0;
  const w = new Int32Array(V);
  let top = 0;
  for (let c = 0; c < V; c++) if (izin[c]) {
    w[c] = us2(m, kesir(logit[c] - en, K));
    if (w[c] < alt) w[c] = 0;
    top += w[c];
  }
  m.islem += V * 14;
  if (top <= 0) return -1;
  let u = rastgele(r) % top;
  for (let c = 0; c < V; c++) { u -= w[c]; if (u < 0) return c; }
  return V - 1;
}

// log2 p(c), 16.16 (≤ 0): ağın kendi (sıcaklıksız, kısıtsız) olasılığı.
export function logOlasilik(m, logit, c) {
  let en = -0x7fffffff;
  for (let i = 0; i < V; i++) if (logit[i] > en) en = logit[i];
  let top = 0;
  for (let i = 0; i < V; i++) top += us2(m, kesir(logit[i] - en, LOG2E));
  m.islem += V * 12 + 40;
  return kesir(logit[c] - en, LOG2E) - log2_16(m, top);
}

// ============================================================ 4. harfler, heceler, kafiye

export const ALFABE = "¶\n abcçdefgğhıijklmnoöprsştuüvyz";
const SON = 1, KITA = 0, BOSLUK = 2;
const UNLU = new Uint8Array(V);
for (const c of "aeıioöuü") UNLU[ALFABE.indexOf(c)] = 1;

export function kodla(s) {
  const o = [];
  for (const ch of s) { const i = ALFABE.indexOf(ch); if (i >= 0) o.push(i); }
  return o;
}
export function coz(k) { return k.map(i => ALFABE[i]).join(""); }

// Kullanıcının yazdığı sözü 29 harfe indirir (büyük harf, şapka, yabancı harf).
export function temizle(s) {
  const es = { I: "ı", İ: "i", â: "a", î: "i", û: "u", Â: "a", Î: "i", Û: "u" };
  let o = "";
  for (const ch of String(s)) {
    const k = (es[ch] || ch).toLocaleLowerCase("tr");
    if (ALFABE.indexOf(k) >= 3) o += k;
    else if (k === " " && o && !o.endsWith(" ")) o += " ";
  }
  return o.trim();
}

const heceSay = k => k.reduce((n, c) => n + UNLU[c], 0);

// Kafiye anahtarı: son sözcüğün son ünlüsü, ondan sonrası ve önündeki tek ünsüz ("kokar" → "kar").
function kafiyeAnahtari(soz) {
  let i = soz.length - 1;
  while (i >= 0 && !UNLU[soz[i]]) i--;
  if (i < 0) return soz.slice();
  return soz.slice(i > 0 && soz[i - 1] > BOSLUK && !UNLU[soz[i - 1]] ? i - 1 : i);
}

// İki dize kafiyeli mi? Sondaki ortak sözcükler (redif) atılır; geriye kalan son sözcükler
// farklı olmalı ve en az kafiye anahtarı kadar ortak sonla bitmeli. Ortak harf sayısını
// (kafiyenin zenginliği), kafiye yoksa −1 döndürür.
export function kafiye(a, b) {
  const x = coz(a).split(" "), y = coz(b).split(" ");
  let redif = 0;
  while (x.length > 1 && y.length > 1 && x[x.length - 1] === y[y.length - 1]) { x.pop(); y.pop(); redif++; }
  const u = x[x.length - 1], v = y[y.length - 1];
  if (u === v) return -1;
  let n = 0;
  while (n < u.length && n < v.length && u[u.length - 1 - n] === v[v.length - 1 - n]) n++;
  const anahtar = kafiyeAnahtari(kodla(u)).length;
  return n >= Math.max(2, Math.min(anahtar, u.length)) ? n + redif : -1;
}

// Dizenin sözcük sınırlarında kaç hece geçtiği (durak denetimi için).
function duraklar(k) {
  const o = [];
  let n = 0;
  for (const c of k) { if (c === BOSLUK) o.push(n); n += UNLU[c]; }
  return o;
}

// ============================================================ 5. şiir

// Türkçe sözcüğün sesleri üstüne üç kural (derlemdeki sözcüklerin %99,9'u uyar):
//   * sözcük ünsüz öbeğiyle başlamaz ("tren" gibi alıntılar dışında),
//   * sözcük sonunda en çok iki ünsüz olur, o da şu ikililerden biridir (aşk, dert, üst, renk…),
//   * sözcük içinde üç ünsüz yan yana ancak ilk ikisi bu ikililerden biriyse gelir (dertli).
const SON_IKILI = new Uint8Array(V * V);
for (const ik of "rt st şk rk nç lk ft nt rd nk lt rp nd vk lp şt rs rz ht ks rç rş".split(" "))
  SON_IKILI[ALFABE.indexOf(ik[0]) * V + ALFABE.indexOf(ik[1])] = 1;

// Bir dize adayı. Dize tersinden üretilir: önce son harfi. Döndürür: harfler (doğal sırada),
// puan (harf başına ortalama log2 olasılık, 16.16) ve dize bitince ağın durumu.
//   on:  dizenin sonu (kafiye ya da ayak), ilk yazılır
//   bas: dizenin başı (mahlas), en son yazılır
// Sözcüğün ilk harfi (ters yazımda: son harfi) sec.sicaklik ile, öbür harfleri daha düşük
// sec.icSicaklik ile seçilir: çeşitlilik sözcük seçiminden gelsin, sözcüğün içi sağlam olsun.
function dizeUret(m, h0, ilk, hece, yer, tur, on, bas, sec, r) {
  const h = h0.slice(), logit = new Int32Array(V), izin = new Uint8Array(V), g = new Int32Array(4);
  const zorOn = on.slice().reverse(), zorBas = bas.slice().reverse();
  const basHece = heceSay(bas);
  let kalan = hece, onceki = ilk, puan = 0, n = 0, basKipi = false;
  let dizi = 0, sesli = false;          // sözcükte (ters yazımda) art arda ünsüz sayısı; ünlü geldi mi
  const ters = [];
  for (let adimNo = 0; adimNo < 64; adimNo++) {
    g[0] = onceki; g[1] = kalan > 12 ? 12 : kalan; g[2] = yer; g[3] = tur;
    adim(m, h, g, logit);
    let c;
    if (zorOn.length) c = zorOn.shift();
    else if (basKipi) c = zorBas.length ? zorBas.shift() : SON;
    else {
      const sozBasi = onceki === BOSLUK || onceki === SON || onceki === KITA;
      for (let i = 0; i < V; i++) {
        let iz = 1;
        if (i === SON || i === KITA) iz = kalan === 0 && sesli && dizi <= 1 ? 1 : 0;
        else if (i === BOSLUK) iz = kalan > 0 && sesli && dizi <= 1 ? 1 : 0;
        else if (UNLU[i]) iz = kalan > 0 ? 1 : 0;
        else if (kalan === 0) iz = dizi === 0 ? 1 : 0;      // ilk hecenin tek ünsüzü
        else if (dizi === 1 && !sesli) iz = SON_IKILI[i * V + onceki];
        else if (dizi === 2) iz = sesli ? SON_IKILI[i * V + onceki] : 0;
        else if (dizi >= 3) iz = 0;
        izin[i] = iz;
      }
      if (bas.length && kalan === basHece) {               // mahlas yeri: ünlü yok, söz bitmeli
        for (let i = 0; i < V; i++) if (UNLU[i]) izin[i] = 0;
        izin[SON] = izin[KITA] = 0;
        izin[BOSLUK] = sesli && dizi <= 1 ? 1 : 0;
      }
      if (bas.length && kalan < basHece) return null;
      c = ornekle(m, logit, izin, sozBasi ? sec.sicaklik : sec.icSicaklik, r, sec.esik);
      if (c < 0) return null;
    }
    const son = c === SON || c === KITA;
    puan += logOlasilik(m, logit, son ? (yer === 3 ? KITA : SON) : c); n++;
    if (son) {
      if (kalan !== 0) return null;
      return { k: ters.reverse(), puan: (puan / n) | 0, h };
    }
    ters.push(c);
    if (c === BOSLUK) { dizi = 0; sesli = false; }
    else if (UNLU[c]) { dizi = 0; sesli = true; kalan--; }
    else dizi++;
    if (kalan < 0) return null;
    if (bas.length && !basKipi && c === BOSLUK && kalan === basHece) basKipi = true;
    onceki = c;
  }
  return null;
}

// Bir dizeyi değerlendirir: ağın olasılığına durak, kafiye ve yineleme payları eklenir
// (16.16 bit/harf cinsinden; 6554 ≈ 0,1 bit). Kafiyesi tutmayan ya da daha önce yazılmış bir
// dizeyi aynen yineleyen aday elenir (null).
function degerle(aday, kafiyeler, oncekiler, hece) {
  let p = aday.puan;
  const d = duraklar(aday.k);
  const durak = hece === 7 ? [4] : hece === 8 ? [4] : hece === 11 ? [6, 4] : [];
  if (durak.some(x => d.includes(x))) p += 6554;
  for (const ref of kafiyeler) {
    const n = kafiye(aday.k, ref);
    if (n < 0) return null;
    p += Math.min(n - 2, 3) * 3277;                    // zengin kafiyeye pay
  }
  const metin = coz(aday.k), sozler = metin.split(" "), sonSoz = sozler[sozler.length - 1];
  const dizide = new Set();
  for (const s of sozler) {                            // aynı dizede yinelenen söz
    if (s.length > 2 && dizide.has(s)) p -= 3277;
    dizide.add(s);
  }
  for (const onceki of oncekiler) {
    const o = coz(onceki);
    if (o === metin) return null;
    const os = o.split(" ");
    if (!kafiyeler.includes(onceki) && os[os.length - 1] === sonSoz) p -= 13107;  // kafiyesiz dizeyle aynı son
    const kume = new Set(os);
    for (const s of sozler.slice(0, -1)) if (s.length > 2 && kume.has(s)) p -= 6554;
  }
  return p;
}

// Bir kıta. plan: her dize için { hece, kafiye: [kafiyeli olacağı dizeler: bu kıtadaki dizinler
// ya da başka kıtalardan dizeler], on: zorunlu son, bas: zorunlu baş }.
function kitaUret(m, plan, tur, sec, r, oncekiKitalar) {
  let h = new Int32Array(m.H), ilk = KITA;
  const dizeler = [];
  for (let i = 0; i < plan.length; i++) {
    const p = plan[i];
    const kafiyeler = (p.kafiye || []).map(x => typeof x === "number" ? dizeler[x] : x);
    const on = p.on ? p.on : kafiyeler.length ? kafiyeAnahtari(kafiyeler[0]) : [];
    let en = null, enPuan = -0x7fffffff;
    for (let dalga = 0; dalga < 4 && !en; dalga++) {
      for (let a = 0; a < sec.aday; a++) {
        const d = dizeUret(m, h, ilk, p.hece, i, tur, on, p.bas || [], sec, r);
        if (!d) continue;
        const puan = degerle(d, kafiyeler, dizeler.concat(oncekiKitalar), p.hece);
        if (puan !== null && puan > enPuan) { en = d; enPuan = puan; }
      }
    }
    if (!en) return null;
    dizeler.push(en.k);
    h = en.h; ilk = SON;
  }
  return dizeler;
}

const MAHLAS = { 11: "mürekkep der ki", 8: "mürekkep der" };

// Şiir yazar. sec: {
//   bicim: "mani" (7 hece, aaba) | "kosma" (11 hece, 3 kıta) | "semai" (8 hece, 3 kıta) | "ilahi",
//   ayak: ilk dizenin son sözü (en çok 5 hece; mani dışında hece − 3),
//   tohum: rastgele sayı üretecinin tohumu (aynı tohum → aynı şiir),
//   sicaklik: sözcüğün ilk seçilen harfinin sıcaklığı, yüzde (öntanımlı 100),
//   icSicaklik: sözcüğün öbür harflerinin sıcaklığı (öntanımlı 80),
//   esik: en olası harfin yüzde kaçından az olası harfler atılır (öntanımlı 10),
//   aday: dize başına aday sayısı (öntanımlı 12), mahlas: koşmanın son kıtasında (true) }
// Döndürür: { metin, kitalar: [[dize, …], …], ayak: ayak kullanıldı mı, islem: basit işlem sayısı }
export function siir(m, sec = {}) {
  sec = { bicim: "mani", tohum: 1, sicaklik: 100, icSicaklik: 80, esik: 10, aday: 12, mahlas: true, ...sec };
  const r = rastgeleKur(sec.tohum);
  m.islem = 0;
  let ayak = sec.ayak ? kodla(temizle(sec.ayak)) : [];
  if (ayak.length) {
    const s = coz(ayak).split(" ");
    ayak = kodla(s[s.length - 1]);                     // yalnızca son sözcük
  }
  const kitalar = [];
  let ayakVar = false;
  if (sec.bicim === "mani") {
    const ay = heceSay(ayak) >= 1 && heceSay(ayak) <= 5 ? [BOSLUK, ...ayak] : null;
    ayakVar = !!ay;
    const plan = [{ hece: 7, on: ay }, { hece: 7, kafiye: [0] }, { hece: 7 }, { hece: 7, kafiye: [0, 1] }];
    let k = null;
    for (let deneme = 0; deneme < 4 && !k; deneme++) k = kitaUret(m, plan, 0, sec, r, []);
    if (k) kitalar.push(k);
  } else {
    const hece = sec.bicim === "kosma" ? 11 : 8, tur = sec.bicim === "ilahi" ? 2 : 1;
    const ay = heceSay(ayak) >= 1 && heceSay(ayak) <= hece - 3 ? [BOSLUK, ...ayak] : null;
    ayakVar = !!ay;
    const kavusturak = [];          // ilk kıtanın 2. ve 4. dizesi; sonraki kıtaların son dizeleri
    for (let n = 0; n < 3; n++) {
      const plan = n === 0
        ? [{ hece, on: ay }, { hece }, { hece }, { hece, kafiye: [1] }]
        : [{ hece }, { hece, kafiye: [0] }, { hece, kafiye: [0, 1] }, { hece, kafiye: kavusturak.slice() }];
      if (n === 2 && sec.mahlas) plan[0].bas = kodla(MAHLAS[hece]);
      const onceki = kitalar.flat();
      let k = null;
      for (let deneme = 0; deneme < 3 && !k; deneme++) k = kitaUret(m, plan, tur, sec, r, onceki);
      if (!k && plan[0].bas) { delete plan[0].bas; k = kitaUret(m, plan, tur, sec, r, onceki); }
      if (!k) break;
      kitalar.push(k);
      if (n === 0) kavusturak.push(k[1]);
      kavusturak.push(k[3]);
    }
  }
  const metin = kitalar.map(k => k.map(d => buyut(coz(d))).join("\n")).join("\n\n");
  return { metin, kitalar: kitalar.map(k => k.map(coz)), ayak: ayakVar, islem: m.islem };
}

function buyut(s) {
  if (!s) return s;
  const b = s[0] === "i" ? "İ" : s[0] === "ı" ? "I" : s[0].toLocaleUpperCase("tr");
  return b + s.slice(1);
}

// ============================================================ 6. komut satırı

if (typeof process !== "undefined" && process.argv[1] && import.meta.url.endsWith(process.argv[1].split("/").pop())) {
  const { readFileSync } = await import("node:fs");
  const { fileURLToPath } = await import("node:url");
  const a = process.argv.slice(2), sec = { tohum: Date.now() % 100000 };
  let adet = 1, tohumVerildi = false;
  for (let i = 0; i < a.length; i++) {
    const k = a[i].replace(/^--/, ""), v = a[i + 1];
    if (k === "adet") { adet = +v; i++; }
    else if (k === "ayak" || k === "bicim") { sec[k] = v; i++; }
    else if (k === "tohum") { sec.tohum = +v; tohumVerildi = true; i++; }
    else if (k === "sicaklik") { sec.sicaklik = +v; sec.icSicaklik = (+v * 4 / 5) | 0; i++; }
    else if (k === "aday") { sec.aday = +v; i++; }
    else if (k === "mahlassiz") sec.mahlas = false;
    else { console.log("kullanım: node sair.mjs [--bicim mani|kosma|semai|ilahi] [--ayak söz] [--tohum n] [--adet n] [--sicaklik 80] [--aday 12] [--mahlassiz]"); process.exit(1); }
  }
  const m = yukle(new Uint8Array(readFileSync(fileURLToPath(new URL("sair.bin", import.meta.url)))));
  for (let i = 0; i < adet; i++) {
    const s = siir(m, { ...sec, tohum: sec.tohum + i });
    console.log(s.metin + (tohumVerildi ? "" : `\n\n(tohum ${sec.tohum + i})`) + "\n");
  }
}
