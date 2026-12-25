// =============================================================================================
// 8. Kestirim: bulanık örneklerden bitlere
// =============================================================================================

// Doğrusal süzgeç bulanıklığı geri alırken gürültüyü büyütür. Bitlerin çoğu doğru kestirilince
// daha iyisi yapılabilir: her damlanın çevresine bıraktığı iz resmin kendisinden ölçülür, şimdiki
// kestirimlere göre bütün komşuların izi çıkarılır, geriye kalandan her göze yeniden kestirilir.
// Birkaç yinelemede hatalar yarıya, üçte bire iner. Damlaların boyu gravüre göre değiştiğinden
// "kâğıt" ve "mürekkep" düzeyleri de her gözenin yakın çevresinden ölçülür.

const KP = 5; // değer ızgarasının kenar payı (göze)

// Bir damlanın izi, süzgeçle aynı 61 yarım gözelik komşuluktadır. Örneklerin dörtte biri göze
// ortasına, kalanı kenar ve köşelere düşer; her bölüğe izin başka noktaları değer.
const BOLUKLER = [0, 1, 2, 3].map((f) => TAP.map(([x, y], t) => ({ x, y, t })).filter(({ x, y }) => ((x & 1) | ((y & 1) << 1)) === f));

/** 1 / (1 + e^−x), yaklaşık. */
function olasilik(x) {
  const t = 0.5 * x;
  if (t >= 3) return 1;
  if (t <= -3) return 0;
  const k = t * t;
  return 0.5 + (0.5 * t * (27 + k)) / (27 + 9 * k);
}

/** Her gözenin (2r + 1)² gözelik çevresindeki toplam. */
function kutu(a, S, T, r, cikti) {
  const ara = havuz('kutuAra', S * T, Float32Array);
  for (let y = 0, o = 0; y < T; y++, o += S) {
    let s = 0;
    for (let x = 0; x < r; x++) s += a[o + x];
    for (let x = 0; x < S; x++) {
      if (x + r < S) s += a[o + x + r];
      if (x > r) s -= a[o + x - r - 1];
      ara[o + x] = s;
    }
  }
  const sutun = havuz('kutuSutun', S, Float64Array).fill(0);
  for (let y = 0, o = 0; y < r; y++) for (let x = 0; x < S; x++, o++) sutun[x] += ara[o];
  for (let y = 0, o = 0; y < T; y++, o += S) {
    if (y + r < T) for (let x = 0, q = o + r * S; x < S; x++, q++) sutun[x] += ara[q];
    if (y > r) for (let x = 0, q = o - (r + 1) * S; x < S; x++, q++) sutun[x] -= ara[q];
    for (let x = 0; x < S; x++) cikti[o + x] = sutun[x];
  }
  return cikti;
}

const isaretHaritalari = new Map();

/**
 * Göz ve pulların bilinen resimleri: her işaret { orta, gozeler, pay } — ortasının ızgaradaki
 * sırası (gözde −1), kapladığı gözeler ve bunların mürekkepli payı (0 … 1).
 */
function isaretler(m, n) {
  const ad = m * 1000 + n;
  if (isaretHaritalari.has(ad)) return isaretHaritalari.get(ad);
  const { S, T } = izgara(m, n);
  const daire = (x, y, r) => { // (x, y) gözesinin r yarıçaplı daireyle örtülü payı
    let c = 0;
    for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) if (Math.hypot(x + (i - 3.5) / 8, y + (j - 3.5) / 8) < r) c++;
    return c / 64;
  };
  const liste = [];
  const ekle = (cx, cy, x0, y0, boy, orta, payi) => {
    const gozeler = new Int32Array(boy * boy);
    const pay = new Float32Array(boy * boy);
    for (let i = 0; i < boy * boy; i++) {
      const x = x0 + (i % boy);
      const y = y0 + Math.floor(i / boy);
      gozeler[i] = y * S + x;
      pay[i] = payi(x - cx, y - cy);
    }
    liste.push({ orta, gozeler, pay });
  };
  for (const y of [7, T - 8]) {
    for (const x of [7, S - 8]) {
      ekle(x, y, x < S / 2 ? 0 : S - 16, y < T / 2 ? 0 : T - 16, 16, -1, (a, b) => daire(a, b, 7.5) - daire(a, b, 75 / 14) + daire(a, b, 45 / 14));
    }
  }
  for (let j = 0; j <= n; j++) {
    for (let i = 0; i <= m; i++) {
      if ((i === 0 || i === m) && (j === 0 || j === n)) continue;
      ekle(2 + 28 * i, 2 + 28 * j, 28 * i, 28 * j, 5, (2 + 28 * j) * S + 2 + 28 * i, (a, b) => daire(a, b, 1.5));
    }
  }
  isaretHaritalari.set(ad, liste);
  return liste;
}

/** Düzleştirilmiş resmin bütün gözelerinin kestirimi. Diziler (S × T), bulunan ızgaranın sırasındadır. */
class Kestirim {
  constructor(A, m, n) {
    const { S, T, harita } = izgara(m, n);
    const N = S * T;
    const dizi = (ad, deger) => havuz(ad, N, Float32Array).fill(deger);
    Object.assign(this, { m, n, S, T, N, harita, W: 2 * (S + 2 * PAY), PW: S + 2 * KP });
    this.bilinen = havuz('bilinen', N, Int8Array).fill(0); // kesin bilinen bitler: ±1
    this.u = dizi('u', 0); //   gözenin koyuluğu (kâğıt ≈ −1, mürekkep ≈ +1)
    this.L = dizi('L', 0); //   log-olabilirlik oranı; artı: mürekkep
    this.m0 = dizi('m0', -1); // çevredeki kâğıdın ve mürekkebin düzeyi
    this.m1 = dizi('m1', 1);
    this.P = havuz('deger', this.PW * (T + 2 * KP), Float32Array).fill(-1); // beklenen koyuluk
    this.R = havuz('artik', A.length, Float32Array);
    this.s2 = 0.3; // u'nun gürültü gücü
    this.sayi = [1, 6, 4, 2].map(() => null);
    this.resimKoy(A);
  }

  /** Düzleştirilmiş resmi (yeniden) koyar. Sıfır örnek, fotoğrafın dışında kalmış demektir. */
  resimKoy(A) {
    const { S, T, N, W, PW, P, harita, m, n } = this;
    this.A = A;
    const var_ = (this.var = havuz('var', N, Float32Array));
    for (let y = 0, g = 0; y < T; y++) {
      for (let x = 0, p = 2 * (y + PAY) * W + 2 * PAY; x < S; x++, g++, p += 2) var_[g] = harita[g] || !A[p] ? 0 : 1;
    }
    // Pencerelerdeki veri gözesi sayıları
    this.adet = new Map([2, 4, 6].map((r) => [r, kutu(var_, S, T, r, havuz(`adet${r}`, N, Float32Array))]));
    const koyu = [];
    const liste = isaretler(m, n);
    const yer = (g) => 2 * (Math.floor(g / S) + PAY) * W + 2 * ((g % S) + PAY);
    for (const { orta } of liste) if (orta >= 0) koyu.push(Math.max(0.6, Math.min(5, A[yer(orta)])));
    const olagan = koyu.slice().sort((a, b) => a - b)[koyu.length >> 1];
    let i = 0;
    for (const { orta, gozeler, pay } of liste) {
      const v = orta < 0 ? olagan : koyu[i++];
      for (let t = 0; t < gozeler.length; t++) {
        const g = gozeler[t];
        P[(Math.floor(g / S) + KP) * PW + (g % S) + KP] = (v + 1) * pay[t] - 1;
      }
    }
  }

  /** İlk kestirim: doğrusal süzgeç. */
  dogrusal(w) {
    suzHepsi(this.A, this.W, w, this.S, this.T, this.u);
    this.degerlendir();
  }

  /** u'dan yerel düzeyleri, gürültüyü, olabilirlikleri ve beklenen koyulukları çıkarır. */
  degerlendir() {
    const { S, T, N, PW, bilinen, u, L, m0, m1, P, adet, var: var_ } = this;
    const dizi = (ad) => havuz(ad, N, Float32Array);
    const p = dizi('olasi');
    const a = dizi('kutuA');
    const b = dizi('kutuB');
    const k = 0.5 / this.s2;
    for (let g = 0; g < N; g++) {
      if (!var_[g]) { p[g] = a[g] = b[g] = 0; continue; }
      const t = bilinen[g];
      const q = t ? (t > 0 ? 1 : 0) : olasilik(k * (m1[g] - m0[g]) * (2 * u[g] - m0[g] - m1[g]));
      p[g] = q;
      a[g] = q * u[g];
      b[g] = (1 - q) * u[g];
    }
    // Düzeyler: 5 × 5 gözenin ortalaması; az örnek varsa 13 × 13'ünküne, o da ±1'e yaslanır.
    const p1 = kutu(p, S, T, 2, dizi('kutu1'));
    const a1 = kutu(a, S, T, 2, dizi('kutu2'));
    const b1 = kutu(b, S, T, 2, dizi('kutu3'));
    const p2 = kutu(p, S, T, 6, dizi('kutu4'));
    const a2 = kutu(a, S, T, 6, dizi('kutu5'));
    const b2 = kutu(b, S, T, 6, dizi('kutu6'));
    const n1 = adet.get(2);
    const n2 = adet.get(6);
    const hata = a;
    const isaret = b;
    let toplam = 0;
    let say = 0;
    for (let g = 0; g < N; g++) {
      const q = p[g];
      const v = var_[g];
      let x1 = (a1[g] - q * u[g] * v + (2 * (a2[g] + 4)) / (p2[g] + 4)) / (p1[g] - q + 2);
      let x0 = (b1[g] - (1 - q) * u[g] * v + (2 * (b2[g] - 4)) / (n2[g] - p2[g] + 4)) / (n1[g] - p1[g] - (v - q) + 2);
      if (x1 - x0 < 0.3) {
        const o = 0.5 * (x0 + x1);
        x0 = o - 0.15;
        x1 = o + 0.15;
      }
      m0[g] = x0;
      m1[g] = x1;
      if (!v) { hata[g] = isaret[g] = 0; continue; }
      const d0 = u[g] - x0;
      const d1 = u[g] - x1;
      const e = bilinen[g] ? (bilinen[g] > 0 ? d1 * d1 : d0 * d0) : Math.min(d0 * d0, d1 * d1);
      hata[g] = Math.min(4, e);
      isaret[g] = d0 + d1 > 0 ? 1 : -1;
      toplam += hata[g];
      say++;
    }
    this.s2 = Math.max(0.02, toplam / Math.max(1, say));
    // Yerel gürültü; hep siyah ya da hep beyaz çıkan bölge (leke, karalama, yırtık) güvenilmezdir.
    const e4 = kutu(hata, S, T, 4, dizi('kutu1'));
    const i2 = kutu(isaret, S, T, 2, dizi('kutu2'));
    const n4 = adet.get(4);
    for (let y = 0, g = 0; y < T; y++) {
      for (let x = 0, c = (y + KP) * PW + KP; x < S; x++, g++, c++) {
        if (this.harita[g]) continue;
        const d = m1[g] - m0[g];
        if (!var_[g]) { L[g] = 0; P[c] = m0[g] + 0.5 * d; continue; }
        const tek = Math.max(0, Math.abs(i2[g]) / n1[g] - 0.65);
        const s = 0.02 + e4[g] / n4[g] + 8 * tek;
        const l = (0.5 * d * (2 * u[g] - m0[g] - m1[g])) / s;
        L[g] = l;
        const t = bilinen[g];
        P[c] = m0[g] + d * (t ? (t > 0 ? 1 : 0) : olasilik(0.9 * l));
      }
    }
  }

  /** Bir yineleme: izi ölç, beklenen resmi çıkar, kalanı süz, yeniden değerlendir. */
  yinele() {
    const { S, T, N, W, PW, P, R, u } = this;
    this.izOlc();
    this.artikCikar();
    const w = this.artikSuzgeci();
    suzHepsi(R, W, w, S, T, u);
    for (let y = 0, g = 0; y < T; y++) for (let x = 0, c = (y + KP) * PW + KP; x < S; x++, g++, c++) u[g] += P[c];
    this.degerlendir();
  }

  /** Bir damlanın izi: örneklerin beklenen koyuluklara bağlanımı, dört bölük için ayrı ayrı. */
  izOlc() {
    const { A, S, T, W, PW, P } = this;
    this.iz = new Float64Array(TAPS);
    this.sabit = [0, 0, 0, 0];
    const alan = (S - 8) * (T - 8);
    const adim = Math.max(1, Math.floor(alan / 6000)) | 1;
    BOLUKLER.forEach((bolum, f) => {
      const n = bolum.length;
      const kay = bolum.map(({ x, y }) => (((f >> 1) - y) / 2) * PW + ((f & 1) - x) / 2);
      const e = new EnKucukKareler(n + 1, n);
      for (let q = f; q < alan; q += adim) {
        const x = 4 + (q % (S - 8));
        const y = 4 + Math.floor(q / (S - 8));
        const v = A[(2 * (y + PAY) + (f >> 1)) * W + 2 * (x + PAY) + (f & 1)];
        if (!v) continue;
        const c = (y + KP) * PW + x + KP;
        const o = e.dolu * e.K;
        for (let i = 0; i < n; i++) e.f[o + i] = P[c + kay[i]];
        e.f[o + n] = 1;
        e.bitir(v, 1);
      }
      const h = e.coz(1e-4);
      bolum.forEach(({ t }, i) => { this.iz[t] = h[i]; });
      this.sabit[f] = h[n];
    });
  }

  /** R = A − (beklenen koyulukların bırakacağı iz) */
  artikCikar() {
    const { A, R, S, T, W, PW, P, iz, sabit } = this;
    BOLUKLER.forEach((bolum, f) => {
      const fx = f & 1;
      const fy = f >> 1;
      const kay = bolum.map(({ x, y }) => ((fy - y) / 2) * PW + (fx - x) / 2);
      const h = bolum.map(({ t }) => iz[t]);
      while (h.length % 4) { h.push(0); kay.push(0); }
      for (let y = -PAY; y < T + PAY; y++) {
        const p0 = (2 * (y + PAY) + fy) * W + fx;
        const c0 = (y + KP) * PW + KP - PAY;
        for (let i = 0, p = p0; i < S + 2 * PAY; i++, p += 2) R[p] = A[p] - sabit[f];
        for (let t = 0; t < h.length; t += 4) {
          const h0 = h[t], h1 = h[t + 1], h2 = h[t + 2], h3 = h[t + 3];
          const k0 = c0 + kay[t], k1 = c0 + kay[t + 1], k2 = c0 + kay[t + 2], k3 = c0 + kay[t + 3];
          for (let i = 0, p = p0; i < S + 2 * PAY; i++, p += 2) R[p] -= h0 * P[k0 + i] + h1 * P[k1 + i] + h2 * P[k2 + i] + h3 * P[k3 + i];
        }
        for (let i = 0, p = p0; i < S + 2 * PAY; i++, p += 2) if (!A[p]) R[p] = 0;
      }
    });
  }

  /** Artıktaki gürültüye göre en iyi süzgeç: C⁻¹·iz (C: artığın 61 × 61 ortak değişintisi). */
  artikSuzgeci() {
    const { R, S, N, W, var: var_, iz } = this;
    const kay = tapKaymasi(W);
    const e = new EnKucukKareler(TAPS, -1);
    const adim = Math.max(1, Math.floor(N / 3600)) | 1;
    for (let g = adim >> 1; g < N; g += adim) {
      if (!var_[g]) continue;
      const p = 2 * (Math.floor(g / S) + PAY) * W + 2 * ((g % S) + PAY);
      const o = e.dolu * TAPS;
      for (let t = 0; t < TAPS; t++) e.f[o + t] = R[p + kay[t]];
      e.bitir(0, 1);
    }
    e.bosalt();
    let guc = 0;
    for (let t = 0; t < TAPS; t++) guc += e.M[t * (TAPS + 1)] / TAPS;
    for (let t = 0; t < TAPS; t++) {
      for (let j = 0; j <= t; j++) e.M[t * TAPS + j] /= e.agirlik;
      e.M[t * (TAPS + 1)] += (0.02 * guc) / e.agirlik + 1e-6;
    }
    const w = Float64Array.from(iz);
    choleskyCoz(e.M, w, TAPS);
    let mu = 0;
    for (let t = 0; t < TAPS; t++) mu += w[t] * iz[t];
    const cikti = new Float32Array(TAPS + 1);
    for (let t = 0; t < TAPS; t++) cikti[t] = w[t] / mu;
    return cikti;
  }

  /**
   * Kafesi inceltir: artığın, beklenen resmin eğimiyle ilintisi her bölgenin kaç göze kaydığını
   * verir. 14 gözede bir ölçülür, pürüzsüz bir yüzeyle birleştirilir. Kayma önemsizse null.
   */
  kafesIncelt(kafes) {
    const { A, R, S, T, W, m, n } = this;
    const GW = 2 * m + 1;
    const GH = 2 * n + 1;
    const top = new Float64Array(GW * GH * 7);
    for (let j = 2 * PAY; j < 2 * (T + PAY); j += 3) {
      const v = Math.max(0, Math.min(GH - 1.001, ((j - 2 * PAY) / 2 - 2) / 14));
      const b = Math.floor(v);
      for (let i = 2 * PAY; i < 2 * (S + PAY); i++) {
        const p = j * W + i;
        const e = -R[p];
        if (!A[p] || e > 1.5 || e < -1.5) continue;
        const gx = A[p + 1] - R[p + 1] - A[p - 1] + R[p - 1];
        const gy = A[p + W] - R[p + W] - A[p - W] + R[p - W];
        const u = Math.max(0, Math.min(GW - 1.001, ((i - 2 * PAY) / 2 - 2) / 14));
        const a = Math.floor(u);
        for (let k = 0; k < 4; k++) {
          const c = (k & 1 ? u - a : 1 - u + a) * (k & 2 ? v - b : 1 - v + b);
          const o = ((b + (k >> 1)) * GW + a + (k & 1)) * 7;
          top[o] += c * gx * gx;
          top[o + 1] += c * gx * gy;
          top[o + 2] += c * gy * gy;
          top[o + 3] += c * gx * e;
          top[o + 4] += c * gy * e;
          top[o + 5] += c * e * e;
          top[o + 6] += c;
        }
      }
    }
    const olcumler = [];
    let kare = 0;
    for (let j = 0; j < GH; j++) {
      for (let i = 0; i < GW; i++) {
        const o = (j * GW + i) * 7;
        const say = top[o + 6];
        if (say < 20) continue;
        const xx = top[o] + 0.02 * say, xy = top[o + 1], yy = top[o + 2] + 0.02 * say;
        const det = xx * yy - xy * xy;
        const dx = (yy * top[o + 3] - xy * top[o + 4]) / det;
        const dy = (xx * top[o + 4] - xy * top[o + 3]) / det;
        if (Math.hypot(dx, dy) > 0.6) continue;
        olcumler.push([i + 1, j + 1, dx, dy, Math.min(5, (1e-3 * (xx + yy) * say) / (top[o + 5] + 0.01 * say))]);
        kare += dx * dx + dy * dy;
      }
    }
    if (olcumler.length < 0.3 * GW * GH || kare < 0.02 ** 2 * olcumler.length) return null;
    const yuzey = yuzeyUydur(GW + 2, GH + 2, olcumler, 0.3, 0.25, 3);
    const D = (GW + 2) * (GH + 2);
    const yeni = { ...kafes, aralik: 14, GW: GW + 2, GH: GH + 2, x: new Float64Array(D), y: new Float64Array(D) };
    const sinirla = (v) => Math.max(-0.45, Math.min(0.45, v));
    const o = [0, 0];
    for (let j = 0, q = 0; j < GH + 2; j++) {
      for (let i = 0; i < GW + 2; i++, q++) {
        kafesOku(kafes, 2 + 14 * (i - 1) + sinirla(yuzey.x[q]), 2 + 14 * (j - 1) + sinirla(yuzey.y[q]), o);
        yeni.x[q] = o[0];
        yeni.y[q] = o[1];
      }
    }
    return yeni;
  }
}

// =============================================================================================
// 9. Gövde: bitlerden onarılmış öbeklere
// =============================================================================================

/**
 * Öbeği onarır. hata[i]: i. baytın yanlış olma olasılığı. Silinti sayılan her bayt bir, gözden
 * kaçan her yanlış iki onarım baytı harcar; beklenen harcamayı en aza indiren silinti sayısı ve
 * komşuları denenir. Umut yoksa ya da onarım rastlantı olabilecekse null.
 */
function obekOnar(s, p, S, hata) {
  const sira = Array.from({ length: s.length }, (_, i) => i).sort((a, b) => hata[b] - hata[a]);
  let kalan = 0;
  for (let i = 0; i < s.length; i++) kalan += hata[i];
  let enAz = Infinity;
  let f0 = 0;
  const ilk = 2 * kalan < p;
  for (let f = 0; f <= p - 6; f++) {
    if (f + 2 * kalan < enAz) { enAz = f + 2 * kalan; f0 = f; }
    kalan -= hata[sira[f]];
  }
  if (enAz > p + 16) return null;
  const denenen = new Set();
  for (let f of [...(ilk ? [0] : []), f0, f0 + 9, f0 - 9, f0 + 18]) {
    f = Math.max(0, Math.min(f, p - 6));
    if (denenen.has(f)) continue;
    denenen.add(f);
    const c = s.slice();
    const t = rsCoz(c, p, sira.slice(0, f), S);
    if (t >= 0 && guvenilir(s.length, p, f, t)) return c;
  }
  return null;
}

/** Bir yaprağın öbekleri. */
class Govde {
  constructor(m, n, p) {
    Object.assign(this, kapasite(m, n, p), { p });
    this.bit = this.B * 255 * 8;
    this.ortu = maske(this.B * 255);
    this.obekler = new Array(this.B).fill(null);
    this.bitler = new Int8Array(this.bit); // çözülen öbeklerin bitleri: ±1; bilinmeyen: 0
    this.cozulen = 0;
    this.yanlisBit = 0; // burada çözülen öbeklerde onarılan bit
    this.denenenBit = 0;
  }

  /** Başka bir fotoğrafta çözülmüş öbekleri devralır. */
  devral({ obekler, bitler, cozulen }) {
    this.obekler = obekler.slice();
    this.bitler.set(bitler);
    this.cozulen = cozulen;
  }

  /**
   * Çözülmemiş öbekleri dener, yeni çözülenlerin sayısını döndürür. L: bitlerin log-olabilirlik
   * oranları; yer verilirse i. bitinki L[yer[i]]'dir.
   */
  coz(L, yer = null) {
    const { B, k, p, ortu, obekler, bitler } = this;
    const s = new Uint8Array(255);
    const hata = new Float64Array(255);
    const S = new Uint8Array(p);
    let yeni = 0;
    for (let b = 0; b < B; b++) {
      if (obekler[b]) continue;
      for (let i = 0; i < 255; i++) {
        const j = 8 * (b + B * i);
        let bayt = 0;
        let dogru = 1;
        for (let t = 0; t < 8; t++) {
          const l = L[yer ? yer[j + t] : j + t];
          if (l > 0) bayt |= 1 << t;
          dogru *= 1 - 1 / (1 + Math.exp(Math.abs(l)));
        }
        s[i] = bayt ^ ortu[b + B * i];
        hata[i] = 1 - dogru;
      }
      const c = rsSendrom(s, p, S) ? obekOnar(s, p, S, hata) : s.slice();
      if (!c) continue;
      yeni++;
      obekler[b] = c.slice(0, k);
      for (let i = 0; i < 255; i++) {
        const j = 8 * (b + B * i);
        const bayt = c[i] ^ ortu[b + B * i];
        const fark = c[i] ^ s[i];
        for (let t = 0; t < 8; t++) {
          bitler[j + t] = (bayt >> t) & 1 ? 1 : -1;
          this.yanlisBit += (fark >> t) & 1;
        }
      }
      this.denenenBit += 2040;
    }
    this.cozulen += yeni;
    return yeni;
  }
}

/** Künyesi okunmuş, gövdesi çözülmekte olan yaprak. */
class Sayfa {
  constructor(kat, kafes, bulgu, kestirim) {
    const { m, n, kunyeGoze, govdeGoze } = yerHaritasi(kafes.m, kafes.n, bulgu.bakisim);
    Object.assign(this, { kat, kafes, bulgu, kestirim, m, n, yer: govdeGoze });
    this.govde = new Govde(m, n, bulgu.kunye.p);
    const { bilinen } = kestirim;
    for (let i = 0; i < 512; i++) bilinen[kunyeGoze[i]] = (bulgu.sozcuk[i >> 3] >> (i & 7)) & 1 ? 1 : -1;
    // Artan gözelerde maskelenmiş sıfırlar vardır: onlar da bilinir.
    const ortu = maske(Math.ceil(govdeGoze.length / 8));
    for (let i = this.govde.bit; i < govdeGoze.length; i++) bilinen[govdeGoze[i]] = (ortu[i >> 3] >> (i & 7)) & 1 ? 1 : -1;
  }

  /** Çözülmüş öbeklerin bitlerini kestirime bildirir. */
  bildir() {
    const { bilinen } = this.kestirim;
    const { bitler } = this.govde;
    for (let i = 0; i < bitler.length; i++) if (bitler[i]) bilinen[this.yer[i]] = bitler[i];
  }

  coz() {
    const yeni = this.govde.coz(this.kestirim.L, this.yer);
    if (yeni) this.bildir();
    return yeni;
  }
}

/** Gövdeyi çözer: önce doğrusal kestirimle; yetmezse yinelemeyle, kafesi de inceltterek. */
function govdeCoz(sayfa, { izle, hizli }) {
  const { govde, kestirim: k, kat } = sayfa;
  izle?.('ilk', sayfa);
  sayfa.coz();
  izle?.('coz', sayfa);
  let bos = 0;
  for (let tur = 0; tur < (hizli ? 1 : 7) && govde.cozulen < govde.B && bos < 3; tur++) {
    if (tur === 1 || tur === 2 || tur === 4) {
      const kafes = k.kafesIncelt(sayfa.kafes);
      if (kafes) {
        sayfa.kafes = kafes;
        k.resimKoy(duzle(ornekle(kat, kafes, k.S, k.T), k.S, k.T, k.harita));
      }
    }
    k.yinele();
    k.yinele();
    izle?.('yineleme', sayfa);
    bos = sayfa.coz() ? 0 : bos + 1;
    izle?.('coz', sayfa);
  }
}

