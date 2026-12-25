#!/usr/bin/awk -f
# Mürekkep makinesi, AWK ile. Tarifi belgeler/makine.md dosyasındadır.
#
#     awk -f makine.awk -- ham.img                                uçbirimde çalıştırır
#     awk -f makine.awk -- ham.img --kare 60 --cikti ekran.pbm    60 kare yürütür, ekranı yazar
#     awk -f makine.awk -- --uyum sinama.img 4000                 uyum sınaması (testler/uyum/OKU.md)
#
# Uçbirimde Ctrl-Q kapatır, Ctrl-D çalışan işi keser; PgDn yaklaşıp aşağı iner, PgUp geri çıkar.
#
# AWK metin süzmek için yapılmış küçük bir dildir; tamsayısı, bit işlemi, bayt dizisi yoktur. Burada
# 32 bitlik sözcükler 53 bite kadar tam olan kesirli sayılarda durur, bitler çarpıp bölerek ayrılır;
# dosyaları "od" okur, baytları kabuğun "printf"i yazar. İşlev başlıklarında geniş boşluktan sonra
# gelenler yerel değişkenlerdir. (Adlar yalnızca İngiliz harfleriyle yazılabildiğinden ç, ğ, ı, ö,
# ş, ü içermeyen sözcükler seçildi.)

BEGIN {
  BELLEK = 8388608; IKI31 = 2147483648; IKI32 = 4294967296
  for (i = 0; i < 32; i++) Iki[i] = 2 ^ i
  for (i = 0; i < 256; i++) for (j = 0; j < 256; j++)        # Ve[256 · i + j] = i & j, baytlar için
    Ve[256 * i + j] = 2 * Ve[256 * int(i / 2) + int(j / 2)] + i % 2 * (j % 2)

  if (ARGC > 3 && ARGV[1] == "--uyum")
    for (i = 2; i + 1 < ARGC; i += 2) uyum(ARGV[i], ARGV[i + 1])
  else if (ARGC == 6 && ARGV[2] == "--kare") resmet(ARGV[1], ARGV[3], ARGV[5])
  else if (ARGC == 2) seyret(ARGV[1])
  else { print "kullanım: awk -f makine.awk -- görüntü.img [--kare N --cikti ekran.pbm]" > "/dev/stderr"; exit 1 }
  exit
}

# ---------------------------------------------------------------- makine
#
# M: bellek, sözcük numarasıyla (olmayan sözcük 0'dır); R: yazmaçlar; pc de sözcük numarasıdır.
# Olmayan sözcük bir işleve "+ 0" ile verilir: gawk 5.3.2 onu çıplak alırsa sonraki okumalarda 0
# yerine bellekte kalmış rastgele bir sayı döndürüyor.

function kur(ad,   komut, satir, p, n, i, j) {
  split("", M); split("", R)
  pc = f = derin = toplam = durdu = kare = saklanan = i = 0
  komut = "od -v -An -td4 '" ad "'"
  while ((komut | getline satir) > 0) {
    n = split(satir, p)
    for (j = 1; j <= n; j++) { if (p[j] != 0) M[i] = p[j] + 0; i++ }
  }
  if (close(komut)) exit 1
}

function u32(t) { return t < 0 ? t + IKI32 : t + 0 }          # işaretsiz okunuşu
function s32(t) { t %= IKI32; return t >= IKI31 ? t - IKI32 : t < -IKI31 ? t + IKI32 : t + 0 }
function mod(t, n) { t %= n; return t < 0 ? t + n : t + 0 }
function taban(t,   i) { i = int(t); return i > t ? i - 1 : i }

# x & y, bayt bayt çizelgeden. Ötekiler bundan çıkar: x | y = x + y − (x & y), x ^ y = x + y − 2 (x & y).
function ve(x, y,   t, kat) {
  if (x < 0) x += IKI32
  if (y < 0) y += IKI32
  t = 0
  for (kat = 1; x && y; kat *= 256) {
    t += Ve[x % 256 * 256 + y % 256] * kat
    x = int(x / 256); y = int(y / 256)
  }
  return t
}

function oku(yer) { return int(u32(M[int(yer / 4)] + 0) / Iki[yer % 4 * 8]) % 256 }
function yaz(yer, bayt,   i) {
  i = int(yer / 4)
  M[i] = s32(M[i] + (mod(bayt, 256) - oku(yer)) * Iki[yer % 4 * 8])
}

# 4 adresinde yazılı işe geçer; orada 0 yazıyorsa makine durur.
function kes(neden) {
  if (M[1] + 0 == 0) { durdu = 1; return }
  pc = mod(M[1], 65536); f = derin = 0; R[0] = neden
}

# k sözcüğünü bir kez ayırıp saklar: a, b, c, y yerine geçen sayı, işaretsiz ve işaretli s.
function coz(k,   u) {
  u = u32(k)
  A[k] = int(u / 256) % 256; B[k] = int(u / 65536) % 256; C[k] = int(u / 16777216)
  if (int(u / 128) % 2) Y[k] = C[k] - (C[k] > 127) * 256
  S[k] = int(u / 65536); J[k] = S[k] - (S[k] > 32767) * 65536
  Is[k] = u % 32
}

# "kalan" bitene kadar yürütür. Karşılaştırmalar sırayla yapıldığı için sık geçen komutlar öndedir.
function ilerle(n,   k, i, a, x, y, t) {
  kalan = n
  while (kalan-- > 0 && !durdu) {
    k = M[pc] + 0
    if (!(k in Is)) coz(k)
    i = Is[k]; a = f + A[k]; x = R[f + B[k]] + 0; y = (k in Y) ? Y[k] : R[f + C[k]] + 0
    toplam++
    if (++pc == 2097152) pc = 0
    if (i == 3) { t = x + y; R[a] = t >= IKI31 ? t - IKI32 : t < -IKI31 ? t + IKI32 : t }     # TOPLA
    else if (i == 25) { if (!R[a]) pc = mod(pc + J[k], 2097152) }             # SIFIRSA
    else if (i == 26) { if (R[a]) pc = mod(pc + J[k], 2097152) }              # DOLUYSA
    else if (i == 15) R[a] = (x == y)                                         # EŞİT
    else if (i == 18) R[a] = oku(mod(x + y, BELLEK))                          # OKU
    else if (i == 22) R[a] = M[S[k]] + 0                                      # GENELDEN
    else if (i == 23) M[S[k]] = R[a] + 0                                      # GENELE
    else if (i == 1) R[a] = J[k]                                              # AL
    else if (i == 16) R[a] = (x < y)                                          # KÜÇÜK
    else if (i == 29) {                                                       # DÖN
      R[f] = y
      if (derin) { pc = Pc[derin]; f = F[derin--] } else durdu = 1
    }
    else if (i == 27 || i == 28) {                                            # ÇAĞIR, ÇAĞIRT
      Pc[++derin] = pc; F[derin] = f
      pc = i == 27 ? S[k] : mod(x, 65536); f = a
      if (derin > 4096 || f > 65024) kes(2)
    }
    else if (i == 9) R[a] = s32(ve(x, y))                                     # VE
    else if (i == 20) R[a] = M[int(mod(x + 4 * y, BELLEK) / 4)] + 0           # OKU4
    else if (i == 24) pc = mod(pc + J[k], 2097152)                            # GİT
    else if (i == 17) R[a] = (x <= y)                                         # ENÇOK
    else if (i == 5) { t = mod(y, 65536); R[a] = s32(x * ((y - t) / 65536) % IKI32 * 65536 + x * t) }  # ÇARP
    else if (i == 4) R[a] = s32(x - y)                                        # ÇIKAR
    else if (i == 10) R[a] = s32(x + y - ve(x, y))                            # VEYA
    else if (i == 12) R[a] = s32(x * Iki[mod(y, 32)])                         # SOLA
    else if (i == 21) M[int(mod(x + 4 * y, BELLEK) / 4)] = R[a] + 0           # YAZ4
    else if (i == 2) { R[a] = M[pc] + 0; if (++pc == 2097152) pc = 0 }        # UZUN
    else if (i == 14) R[a] = s32(int(u32(x) / Iki[mod(y, 32)]))               # İNDİR
    else if (i == 11) R[a] = s32(x + y - 2 * ve(x, y))                        # AYRI
    else if (i == 19) yaz(mod(x + y, BELLEK), R[a] + 0)                       # YAZ
    else if (i == 13) R[a] = taban(x / Iki[mod(y, 32)])                       # SAĞA
    else if (i == 8) { t = mod(y, 65536); R[a] = s32(x * ((y - t) / 65536) + taban(x * t / 65536)) }   # KESİR
    else if (i == 6) R[a] = y ? s32(int(x / y)) : 0                           # BÖL
    else if (i == 7) R[a] = y ? x % y + 0 : 0                                 # KALAN
    else if (i == 30) kopyala(mod(R[a] + 0, BELLEK), mod(x, BELLEK), R[f + C[k]] + 0)
    else if (i == 31) doldur(mod(R[a] + 0, BELLEK), mod(x, 256), R[f + C[k]] + 0)
    else if (!C[k]) durdu = 1                                                 # AYGIT
    else R[a] = s32(aygit(C[k], x, R[f + B[k] + 1] + 0, R[f + B[k] + 2] + 0))
  }
}

function sinirla(yer, boy) { return boy > BELLEK - yer ? BELLEK - yer : boy }

# Bölgeler çakışıyorsa hedef ilerideyken sondan başlar.
function kopyala(hedef, kaynak, boy,   i, adim) {
  boy = sinirla(kaynak, sinirla(hedef, boy))
  adim = hedef % 4 || kaynak % 4 || boy % 4 ? 1 : 4
  if (hedef > kaynak)
    for (i = boy - adim; i >= 0; i -= adim) tasi(hedef + i, kaynak + i, adim)
  else
    for (i = 0; i < boy; i += adim) tasi(hedef + i, kaynak + i, adim)
}
function tasi(hedef, kaynak, adim) {
  if (adim == 4) M[hedef / 4] = M[kaynak / 4] + 0; else yaz(hedef, oku(kaynak))
}

function doldur(yer, bayt, boy,   son, w) {
  son = yer + sinirla(yer, boy)
  while (yer < son && yer % 4) yaz(yer++, bayt)
  w = s32(bayt * 16843009)
  for (; yer + 4 <= son; yer += 4) if (w) M[yer / 4] = w; else delete M[yer / 4]
  while (yer < son) yaz(yer++, bayt)
}

# ---------------------------------------------------------------- aygıtlar
#
# "canli" ise gerçek saatle, okurla çalışır; değilse her kare 20 milisaniye sürer.

function aygit(no, x, y, z,   i) {
  if (no == 1) {                                              # EKRAN
    kare++; ekran = mod(x, BELLEK)
    if (canli) goster(); else durdu = (kare == son_kare)
    return aygit(2, 0)
  }
  if (no == 2) {                                              # SAAT
    if (x == 1) return canli ? int((ms + dilim) / 86400000) : 19659
    if (x == 2) return canli ? (ms + dilim) % 86400000 : 43200000 + 20 * kare
    return x ? 0 : canli ? ms - ilk : 20 * kare
  }
  if (no == 3) return olay_bas < olay_son ? Olay[olay_bas++] : 0
  if (no == 5 && canli) damla(x, y, z)
  if (no == 7 && (y = sinirla(x = mod(x, BELLEK), y)) > 0) {  # SAKLA
    for (saklanan = 0; saklanan < y; saklanan++) Sakli[saklanan] = oku(x + saklanan)
    if (canli) dosyaya(dolap)
  }
  if (no == 8) {                                              # GETİR
    y = sinirla(x = mod(x, BELLEK), y)
    if (y > saklanan) y = saklanan
    for (i = 0; i < y; i++) yaz(x + i, Sakli[i])
    return y > 0 ? y : 0
  }
  if (no == 9) return 512                                     # KLAVYE
  if (no == 10) printf "%c", mod(x, 256) > "/dev/stderr"      # GÜNLÜK
  return 0
}

function dosyaya(ad,   i, satir) {
  for (i = 0; i < saklanan; i++) {
    satir = satir sprintf("\\%03o", Sakli[i])
    if (i % 64 == 63 || i == saklanan - 1) { print "printf '" satir "'" | ("cat | sh > '" ad "'"); satir = "" }
  }
  close("cat | sh > '" ad "'")
}

# Matbaanın damlaları birikir; kâğıt çıkınca hepsi bir SVG dosyası olur. Birim 1/100 mm'dir.
function damla(x, y, r,   ad, i) {
  if (r) {
    Damla[damlalar++] = "<circle cx=\"" x "\" cy=\"" y "\" r=\"" (r < 0 ? -r : r) / 2 "\"" (r < 0 ? " fill=\"#fff\"/>" : "/>")
    return
  }
  ad = dolap "-" int(ms / 1000) ".svg"
  printf "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"%dmm\" height=\"%dmm\" viewBox=\"0 0 %d %d\">\n", x / 100, y / 100, x, y > ad
  for (i = 0; i < damlalar; i++) print Damla[i] > ad
  print "</svg>" > ad
  close(ad); damlalar = 0
}

# ---------------------------------------------------------------- uçbirim

function saate_bak(   p, satir) {                             # saniye, nanosaniye, saat dilimi
  "date '+%s %N %z'" | getline satir
  close("date '+%s %N %z'")
  split(satir, p)
  ms = p[1] * 1000 + int(p[2] / 1000000)
  dilim = (p[3] < 0 ? -60000 : 60000) * (substr(p[3], 2, 2) * 60 + substr(p[3], 4, 2))
}

function goster(   i, w, satir, p, degisti) {
  if (kare % 30 == 1) { "stty size" | getline satir; close("stty size"); split(satir, p); dikey = p[1]; yatay = p[2] }
  for (i = 0; i < 6144; i++) { w = M[ekran / 4 + i] + 0; if (Eski[i] != w) { Eski[i] = w; degisti = 1 } }
  if (gorunen != kat " " dikey " " yatay) { gorunen = kat " " dikey " " yatay; printf "\033[0m\033[2J"; degisti = 1 }
  if (degisti) ciz()
  saate_bak(); dinle()
  if (kesildi || kapat) kalan = 0                             # ilerle hemen bitsin, seyret gereğini yapsın
}

# Sayfayı uçbirime sığdırıp çizer; bir Braille harfi 2 × 4 noktadır.
function ciz(   boy, v, v0, u, x, w, i, b, y1, y2, x1, x2, dolu, pay, sagda, asagi, sutun, harf, metin) {
  en = kat ? 360 : int(4 * dikey * 360 / 512)
  if (en > 2 * yatay) en = 2 * yatay
  en = en > 360 ? 360 : en < 2 ? 2 : en - en % 2
  boy = int(512 * en / 360)
  tepe = (kat - 1) * 2 * dikey
  if (tepe > boy - 4 * dikey) tepe = boy - 4 * dikey
  if (tepe < 0) tepe = 0
  tepe -= tepe % 4
  sol = int((yatay - en / 2) / 2)
  printf "\033[38;2;30;28;26;48;2;244;240;230m"
  for (v0 = tepe; v0 < boy && v0 < tepe + 4 * dikey; v0 += 4) {
    split("", harf)
    for (v = v0; v < v0 + 4 && v < boy; v++) {
      y1 = int(v * 360 / en); y2 = int((v + 1) * 360 / en)
      split("", sutun)                                        # bu satırlardaki dolu noktalar, sütun sütun
      for (i = y1 * 12; i < y2 * 12; i++) {
        w = u32(Eski[i] + 0)
        for (x = i % 12 * 32; w; x++) { if (w % 2) sutun[x]++; w = int(w / 2) }
      }
      sagda = 0
      for (u = 0; u < en; u++) {
        # noktaya düşen mürekkebin payı; yuvarlama artığı sağa ve aşağı devredilir
        x1 = int(u * 360 / en); x2 = int((u + 1) * 360 / en); dolu = 0
        for (x = x1; x < x2; x++) dolu += sutun[x]
        pay = dolu / ((x2 - x1) * (y2 - y1)) + sagda + asagi[u]
        if (pay >= 0.5) { pay--; harf[int(u / 2)] += Bit[v % 4 * 2 + u % 2] }
        sagda = asagi[u] = pay / 2
      }
    }
    metin = ""
    for (u = 0; u < en / 2; u++) metin = metin Braille[harf[u] + 0]
    printf "\033[%d;%dH%s", (v0 - tepe) / 4 + 1, sol + 1, metin
  }
  fflush()
}

function olay(v) { Olay[olay_son++] = v }
# Uçbirim tuşun kalktığını bildirmez; bir kare sonra kalkmış sayılır.
function bas(k) { olay(16777216 + k); olay(0); olay(33554432 + k) }

function dinle(   komut, satir, p, b, n, i, j) {
  komut = "dd bs=1024 count=1 2>/dev/null | od -v -An -tu1"
  while ((komut | getline satir) > 0) { j = split(satir, p); for (i = 1; i <= j; i++) b[++n] = p[i] + 0 }
  close(komut)
  for (i = 1; i <= n; i++) i = tus(b, i)
}

# b dizisinde i'den başlayan tuşu işler, son baytının yerini döndürür.
function tus(b, i,   k, t) {
  k = b[i]
  if (k == 17) kapat = 1
  else if (k == 4) kesildi = 1
  else if (k == 13 || k == 127) bas(k == 13 ? 10 : 8)
  else if (k == 27 && b[i + 1] == 91) {                       # ESC [ … harf
    for (i += 2; b[i] && b[i] < 64; i++) t = t sprintf("%c", b[i])
    t = t sprintf("%c", b[i])
    if (t ~ /^</) fare(substr(t, 2))
    else if (t in Dizi) bas(Dizi[t])
    else if (t == "6~") kat++
    else if (t == "5~" && kat) kat--
  }
  else if (k > 191) {                                         # UTF-8'den Windows-1254'e
    t = k < 224 ? k % 32 * 64 + b[i + 1] % 64 : 999
    while (b[i + 1] > 127 && b[i + 1] < 192) i++
    bas((t in Harf) ? Harf[t] : t < 256 ? t : 63)
  }
  else if (k > 26 && k < 127 || k > 7 && k < 11) bas(k)
  else if (k && k < 27) olay(7 * 16777216 + 96 + k)           # Ctrl ile birlikte harf
  return i
}

function fare(t,   p, x, y) {                                 # düğme; sütun; satır, sonra bastıysa M, kalktıysa m
  split(t, p, ";")
  x = int(((p[2] - 1 - sol) * 2 + 1) * 360 / en); x = x < 0 ? 0 : x > 359 ? 359 : x
  y = int(((p[3] - 1) * 4 + 2 + tepe) * 360 / en); y = y < 0 ? 0 : y > 511 ? 511 : y
  if (p[1] < 64) olay((t ~ /m/ ? 5 : p[1] % 64 < 32 ? 3 : 4) * 16777216 + x * 4096 + y)
}

# ---------------------------------------------------------------- başlangıç

function seyret(ad,   i, p, n, komut, eski) {
  n = split("1 8 2 16 4 32 64 128", p); for (i = 1; i <= n; i++) Bit[i - 1] = p[i]
  n = split("D 1 C 2 A 3 B 4 15~ 5 3~ 127", p); for (i = 1; i < n; i += 2) Dizi[p[i]] = p[i + 1]
  n = split("286 208 304 221 350 222 287 240 305 253 351 254", p); for (i = 1; i < n; i += 2) Harf[p[i]] = p[i + 1]
  for (i = 0; i < 256; i++)                                   # kimi AWK harf sayar, kimi bayt
    Braille[i] = length("ç") == 1 ? sprintf("%c", 10240 + i) : sprintf("%c%c%c", 226, 160 + int(i / 64), 128 + i % 64)
  kur(ad)
  canli = 1; dolap = ad ".dolap"; kat = 0; en = 2
  komut = "test -r '" dolap "' && od -v -An -tu1 '" dolap "'"
  while ((komut | getline i) > 0) { n = split(i, p); for (i = 1; i <= n; i++) Sakli[saklanan++] = p[i] + 0 }
  close(komut)
  saate_bak(); ilk = ms
  "stty -g" | getline eski; close("stty -g")
  system("stty raw -echo min 0 time 0")
  printf "\033[?1049h\033[?25l\033[?1002;1006hKâğıttaki kaynak derleniyor…"; fflush()
  while (!durdu && !kapat) {
    ilerle(200000)
    if (!kesildi) dinle()
    if (kesildi) { kesildi = 0; kes(1) }
  }
  printf "\033[0m\033[?1002;1006l\033[?25h\033[?1049l"; fflush()
  system("stty " eski)
}

function resmet(ad, kac, dosya,   i, j, ters) {
  kur(ad)
  for (son_kare = kac + 0; !durdu;) ilerle(1000000)
  for (i = 0; i < 256; i++) ters[i] = int(ters[int(i / 2)] / 2) + i % 2 * 128
  split("80 52 10 51 54 48 32 53 49 50 10", Sakli, " ")       # "P4", 360 512
  for (saklanan = 0; saklanan < 11; saklanan++) Sakli[saklanan] = Sakli[saklanan + 1]
  # PBM'de en soldaki nokta baytın en yüksek bitidir
  for (i = 0; i < 512; i++) for (j = 0; j < 45; j++) Sakli[saklanan++] = ters[oku(ekran + i * 48 + j)]
  dosyaya(dosya)
}

function uyum(ad, sinir,   c) {
  if (!(255 in Crc)) crc_kur()
  kur(ad)
  ilerle(sinir + 0)
  printf "%s %d %s %s %d %d\n", durdu ? "durdu" : "doldu", toplam, crc(M, BELLEK), crc(R, 262144), pc * 4, f
}

# Gec[j, b]: CRC'nin b. biti, 2^j tane sıfır bayttan sonra neye dönüşür? Sıfırların etkisi doğrusal
# olduğundan, milyonlarca sıfır bayt bu 23 × 32 sayıyla birkaç adımda geçilir.
function crc_kur(   i, j, t) {
  for (i = 0; i < 256; i++) {
    t = i
    for (j = 0; j < 8; j++) t = t % 2 ? ayri(int(t / 2), 3988292384) : t / 2
    Crc[i] = t
  }
  for (i = 0; i < 32; i++) Gec[0, i] = ayri(int(Iki[i] / 256), Crc[Iki[i] % 256])
  for (j = 0; j < 23; j++) for (i = 0; i < 32; i++) Gec[j + 1, i] = gec(Gec[j, i], j)
}
function ayri(x, y) { return x + y - 2 * ve(x, y) }
function gec(c, j,   b, t) {
  t = 0
  for (b = 0; c; b++) { if (c % 2) t = ayri(t, Gec[j, b]); c = int(c / 2) }
  return t
}
function sifirlar(c, n,   j) {
  for (j = 0; n; j++) { if (n % 2) c = gec(c, j); n = int(n / 2) }
  return c
}

# D dizisindeki sözcüklerin CRC-32'si; "boy" bayt sayısıdır. Yalnızca dolu kilobaytlara bakar.
function crc(D, boy,   i, j, b, w, c, bos, dolu) {
  for (i in D) if (D[i]) dolu[int(i / 256)] = 1
  c = IKI32 - 1
  for (i = bos = 0; i < boy / 1024; i++) {
    if (!(i in dolu)) { bos += 1024; continue }
    c = sifirlar(c, bos); bos = 0
    for (j = i * 256; j < i * 256 + 256; j++) {
      w = u32(D[j] + 0)
      for (b = 0; b < 4; b++) { c = ayri(int(c / 256), Crc[ayri(c % 256, w % 256)]); w = int(w / 256) }
    }
  }
  c = IKI32 - 1 - sifirlar(c, bos)
  return sprintf("%04x%04x", int(c / 65536), c % 65536)
}
