#!/usr/bin/env bash
# Mürekkep makinesi, Bash ile. Tarifi belgeler/makine.md dosyasındadır.
#
#     bash makine.sh ham.img                                uçbirimde çalıştırır
#     bash makine.sh ham.img --kare 60 --cikti ekran.pbm    60 kare yürütür, ekranı yazar
#     bash makine.sh --uyum sinama.img 4000                 uyum sınaması (testler/uyum/OKU.md)
#
# Uçbirimde Ctrl-Q kapatır, Ctrl-D çalışan işi keser; PgDn yaklaşıp aşağı iner, PgUp geri çıkar.
# Sistemin açılması bir iki dakika sürer: Bash saniyede yüz bin kadar komut yürütür. (Bash'te adlar
# yalnızca İngiliz harfleriyle yazılabildiğinden, ç, ğ, ı, ö, ş, ü içermeyen sözcükler seçildi.)
LC_ALL=C

# ---------------------------------------------------------------- makine

declare -A M                    # bellek: sözcük numarası → işaretli sözcük; olmayan sözcük 0'dır
declare -a R deste              # yazmaçlar, dönüş yığını
BELLEK=$((1 << 23)) SONU=$(((1 << 23) - 1))

# Görüntünün 0 olmayan sözcüklerini alır.
kur() {
  M=() R=() deste=() pc=0 f=0 toplam=0 durdu=0 kare=0 saklanan=()
  [[ -r $1 ]] || { echo "$1 okunamadı" >&2; exit 1; }
  local yer deger
  while read -r yer deger; do M[$((10#$yer >> 2))]=$deger; done < <(od -v -Ad -td4 -w4 "$1" | grep -v ' 0$')
}

# 4 adresinde yazılı işe geçer; orada 0 yazıyorsa makine durur.
kes() {
  if ((M[1])); then deste=() pc=$((M[1] & 65535)) f=0 R[0]=$1; else durdu=1; fi
}

oku() { ((yanit = M[$(($1 >> 2))] >> ($1 & 3) * 8 & 255)); }
yaz() {
  local i=$(($1 >> 2)) sola=$((($1 & 3) * 8))
  M[$i]=$(((M[$i] & ~(255 << sola) | ($2 & 255) << sola) << 32 >> 32))
}

# hedef kaynak boy: bölgeler çakışıyorsa hedef ilerideyken sondan başlar.
kopyala() {
  local i adim=1 bas=0 son=$3 w=$(($1 >> 2)) k=$(($2 >> 2))
  if ((!(($1 | $2 | $3) & 3))); then
    ((son = $3 >> 2, $1 > $2)) && ((adim = -1, bas = son - 1, son = -1))
    for ((i = bas; i != son; i += adim)); do M[$((w + i))]=${M[$((k + i))]:-0}; done
  else
    (($1 > $2)) && ((adim = -1, bas = son - 1, son = -1))
    for ((i = bas; i != son; i += adim)); do oku $(($2 + i)); yaz $(($1 + i)) $yanit; done
  fi
}

# hedef bayt boy: sıfır doldurmak, oradaki sözcükleri silmektir.
doldur() {
  local p=$1 son=$(($1 + $3)) v=$((($2 & 255) * 0x01010101 << 32 >> 32)) i
  for (( ; p < son && p & 3; p++)); do yaz $p $2; done
  if ((v == 0 && (son - p >> 2) > ${#M[@]})); then
    for i in "${!M[@]}"; do ((i >= p >> 2 && i < son >> 2)) && unset "M[$i]"; done
    ((p = son & -4))
  fi
  for (( ; p + 4 <= son; p += 4)); do M[$((p >> 2))]=$v; done
  for (( ; p < son; p++)); do yaz $p $2; done
}

# En çok $1 komut yürütür. "case" sırayla baktığı için sık geçen komutlar öndedir.
ilerle() {
  local n=$1 k a x y b h boy
  while ((n-- > 0 && !durdu)); do
    k=${M[$pc]:-0}
    ((toplam++, pc = pc + 1 & 0x1FFFFF, a = f + (k >> 8 & 255), x = R[f + (k >> 16 & 255)],
      y = k & 128 ? k >> 24 : R[f + (k >> 24 & 255)]))
    case $((k & 31)) in
      3) ((R[a] = x + y << 32 >> 32)) ;;                                # TOPLA
      25) ((R[a] == 0 && (pc = pc + (k >> 16) & 0x1FFFFF))) ;;          # SIFIRSA
      26) ((R[a] != 0 && (pc = pc + (k >> 16) & 0x1FFFFF))) ;;          # DOLUYSA
      15) ((R[a] = x == y)) ;;                                          # EŞİT
      18) ((h = x + y & SONU)); ((R[a] = M[$((h >> 2))] >> (h & 3) * 8 & 255)) ;;      # OKU
      22) R[a]=${M[$((k >> 16 & 65535))]:-0} ;;                         # GENELDEN
      23) M[$((k >> 16 & 65535))]=${R[a]:-0} ;;                         # GENELE
      1) ((R[a] = k >> 16)) ;;                                          # AL
      16) ((R[a] = x < y)) ;;                                           # KÜÇÜK
      29) ((R[f] = y))                                                  # DÖN
        if ((${#deste[@]})); then
          read -r pc f <<<"${deste[-1]}"
          unset 'deste[-1]'
        else durdu=1; fi ;;
      27 | 28) deste+=("$pc $f")                                        # ÇAĞIR, ÇAĞIRT
        ((pc = ((k & 31) == 27 ? k >> 16 : x) & 65535, f = a))
        ((${#deste[@]} > 4096 || f > 65024)) && kes 2 ;;
      9) ((R[a] = x & y)) ;;                                            # VE
      20) R[a]=${M[$(((x + 4 * y & SONU) >> 2))]:-0} ;;                 # OKU4
      24) ((pc = pc + (k >> 16) & 0x1FFFFF)) ;;                         # GİT
      17) ((R[a] = x <= y)) ;;                                          # ENÇOK
      5) ((R[a] = x * y << 32 >> 32)) ;;                                # ÇARP
      4) ((R[a] = x - y << 32 >> 32)) ;;                                # ÇIKAR
      10) ((R[a] = x | y)) ;;                                           # VEYA
      12) ((R[a] = x << (y & 31) << 32 >> 32)) ;;                       # SOLA
      21) M[$(((x + 4 * y & SONU) >> 2))]=${R[a]:-0} ;;                 # YAZ4
      2) R[a]=${M[$pc]:-0}; ((pc = pc + 1 & 0x1FFFFF)) ;;               # UZUN
      14) ((R[a] = (x & 0xFFFFFFFF) >> (y & 31) << 32 >> 32)) ;;        # İNDİR
      11) ((R[a] = x ^ y)) ;;                                           # AYRI
      19) yaz $((x + y & SONU)) ${R[a]:-0} ;;                           # YAZ
      13) ((R[a] = x >> (y & 31))) ;;                                   # SAĞA
      8) ((R[a] = x * y >> 16 << 32 >> 32)) ;;                          # KESİR
      6) ((R[a] = y ? x / y << 32 >> 32 : 0)) ;;                        # BÖL
      7) ((R[a] = y ? x % y : 0)) ;;                                    # KALAN
      30 | 31)                                                          # KOPYALA, DOLDUR
        ((h = R[a] & SONU, boy = R[f + (k >> 24 & 255)], b = (k & 31) == 30 ? x & SONU : 0,
          boy = boy > BELLEK - h ? BELLEK - h : boy, boy = boy > BELLEK - b ? BELLEK - b : boy))
        if ((boy > 0 && (k & 31) == 30)); then kopyala $h $b $boy; elif ((boy > 0)); then doldur $h $x $boy; fi ;;
      0) ((b = f + (k >> 16 & 255), h = k >> 24 & 255))                 # AYGIT
        if ((h)); then
          yanit=0
          ((h > 10)) || alet_$h $x $((R[b + 1])) $((R[b + 2]))
          ((R[a] = yanit << 32 >> 32))
        else durdu=1; fi ;;
    esac
  done
}

# ---------------------------------------------------------------- aygıtlar

canli=0 son_kare=0              # canlıysa gerçek saatle, okurla çalışır; değilse her kare 20 milisaniye sürer

alet_1() {
  ((kare++, ekran = $1 & SONU))
  if ((canli)); then ciz_dinle; else ((durdu = kare == son_kare)); fi
  alet_2 0
}
alet_2() {
  local dizi=($((20 * kare)) 19659 $((43200000 + 20 * kare)))
  ((canli)) && { milisaniye; dizi=($((ms - acilis)) $(((ms + fark) / 86400000)) $(((ms + fark) % 86400000))); }
  (($1 < 0)) || ((yanit = dizi[$1]))
}
alet_3() { ((${#olaylar[@]})) && yanit=${olaylar[0]} olaylar=("${olaylar[@]:1}"); }
alet_4() { :; }
alet_5() { ((canli)) && damla "$@"; }
alet_6() { :; }
alet_7() {
  local i yer=$(($1 & SONU)) boy=$2
  ((boy > BELLEK - yer)) && ((boy = BELLEK - yer))
  ((boy > 0)) || return
  saklanan=()
  for ((i = 0; i < boy; i++)); do oku $((yer + i)); saklanan+=($yanit); done
  yanit=0
  ((canli)) && baytlar "${saklanan[@]}" >"$dolap"
}
alet_8() {
  local i yer=$(($1 & SONU)) boy=$2
  ((boy = boy > BELLEK - yer ? BELLEK - yer : boy, boy = boy > ${#saklanan[@]} ? ${#saklanan[@]} : boy))
  for ((i = 0; i < boy; i++)); do yaz $((yer + i)) ${saklanan[i]}; done
  ((yanit = boy > 0 ? boy : 0))
}
alet_9() { yanit=512; }
alet_10() { baytlar $(($1 & 255)) >&2; }

# Verilen sayıları bayt olarak yazar.
baytlar() {
  local dizgi
  printf -v dizgi '\\%03o' "$@"
  printf "$dizgi"
}

# Adı verilen dizinin ilk $2 sözcüğünü yazar. Boş sayfalar (4096 bayt) /dev/zero'dan gelir.
dok() {
  local -n dizi=$1
  local -A dolu=()
  local i v s bos=0 sayfa
  for i in "${!dizi[@]}"; do ((dizi[$i])) && dolu[$((i >> 10))]=1; done
  for ((s = 0; s < $2 >> 10; s++)); do
    if [[ -z ${dolu[$s]} ]]; then ((bos += 4096)); continue; fi
    ((bos)) && head -c $bos /dev/zero
    bos=0 sayfa=()
    for ((i = s << 10; i < s + 1 << 10; i++)); do
      v=${dizi[$i]:-0}
      sayfa+=($((v & 255)) $((v >> 8 & 255)) $((v >> 16 & 255)) $((v >> 24 & 255)))
    done
    baytlar "${sayfa[@]}"
  done
  ((bos)) && head -c $bos /dev/zero
}

# ---------------------------------------------------------------- uçbirim

milisaniye() { ms=${EPOCHREALTIME/[.,]/}; ms=${ms%???}; }

# Matbaanın damlaları birikir; kâğıt çıkınca hepsi bir SVG dosyası olur. Birim 1/100 mm'dir.
damla() {
  if (($3)); then
    ((r = $3 < 0 ? -$3 : $3))
    damlalar+=("<circle cx=\"$1\" cy=\"$2\" r=\"$((r / 2)).$((r % 2 * 5))\"$( (($3 < 0)) && echo ' fill="#fff"')/>")
  else
    {
      echo "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"$(($1 / 100))mm\" height=\"$(($2 / 100))mm\" viewBox=\"0 0 $1 $2\">"
      printf '%s\n' "${damlalar[@]}" '</svg>'
    } >"$dolap-$EPOCHSECONDS.svg"
    damlalar=()
  fi
}

# Sayfayı uçbirime sığdırıp çizer; bir Braille harfi 2 × 4 noktadır. Paylar 2³⁰'la çarpılmış tam sayılardır.
ciz() {
  local bit=(1 8 2 16 4 32 64 128) bir=$((1 << 30)) v0 v u x y pay dolu alan devir satir harfler metin s kalan=() y1 y2 x1 x2 i=0
  ((en = kat ? 360 : 4 * dikey * 360 / 512, en = en > 2 * yatay ? 2 * yatay : en, en = en > 360 ? 360 : en < 2 ? 2 : en & -2,
    boy = 512 * en / 360, tepe = (kat - 1) * 2 * dikey, tepe = tepe > boy - 4 * dikey ? boy - 4 * dikey : tepe,
    tepe = (tepe < 0 ? 0 : tepe) & -4, sol = (yatay - en / 2) / 2))
  metin=$'\e[38;2;30;28;26;48;2;244;240;230m'
  for ((v0 = tepe; v0 < boy && v0 < tepe + 4 * dikey; v0 += 4)); do
    harfler=()
    for ((v = v0; v < v0 + 4 && v < boy; v++)); do
      ((y1 = v * 360 / en, y2 = (v + 1) * 360 / en, devir = 0))
      satir=()                          # satırların 32 noktalık sözcükleri, üst üste
      for ((y = y1; y < y2; y++)); do
        for ((x = 0; x < 12; x++)); do ((satir[(y - y1) * 12 + x] = M[$(((ekran >> 2) + y * 12 + x))])); done
      done
      for ((u = 0; u < en; u++)); do
        # noktaya düşen mürekkebin payı; yuvarlama artığı sağa ve aşağı devredilir
        ((x1 = u * 360 / en, x2 = (u + 1) * 360 / en, alan = (x2 - x1) * (y2 - y1), dolu = 0))
        for ((s = 0; s < y2 - y1; s++)); do
          for ((x = x1; x < x2; x++)); do ((dolu += satir[s * 12 + (x >> 5)] >> (x & 31) & 1)); done
        done
        ((pay = dolu * bir / alan + devir + kalan[u],
          pay * 2 >= bir ? (harfler[u >> 1] |= bit[(v & 3) * 2 + (u & 1)], pay -= bir) : 0, devir = pay / 2, kalan[u] = devir))
      done
    done
    metin+=$'\e['"$(((v0 - tepe) / 4 + 1));$((sol + 1))H"
    for ((u = 0; u < en / 2; u++)); do
      ((x = harfler[u]))
      printf -v s '\\xe2\\x%x\\x%x' $((160 | x >> 6)) $((128 | x & 63))
      metin+=$s
    done
  done
  printf %b "$metin"
}

ciz_dinle() {
  ((kare % 30 == 1)) && read -r dikey yatay < <(stty size)
  local i yeni="$kat $dikey $yatay" resim=
  for ((i = ekran >> 2; i < (ekran >> 2) + 6144; i++)); do resim+=" ${M[$i]}"; done
  [[ $yeni == "$gorunen" ]] || printf '\e[0m\e[2J'
  [[ $yeni$resim == "$gorunen$cizilen" ]] || ciz
  gorunen=$yeni cizilen=$resim
  dinle
  ((kesildi || kapat)) && n=0           # ilerle hemen bitsin, aşağısı gereğini yapsın
}

# Uçbirim tuşun kalktığını bildirmez; bir kare sonra kalkmış sayılır.
bas() { olaylar+=($((1 << 24 | $1)) 0 $((2 << 24 | $1))); }

# Basılan tuşlara bakar. (Bash'in kendi "read"i uçbirimin ayarlarını bozduğu için baytlar od'dan gelir.)
dinle() {
  local b=($(dd bs=1024 count=1 2>/dev/null | od -v -An -tu1)) i
  for ((i = 0; i < ${#b[@]}; i++)); do tus; done
}

# dinle'nin b dizisinde i'den başlayan tuşu işler; i'yi tuşun son baytına getirir.
tus() {
  local k=${b[i]} p=(0) kod x y
  case $k in
    17) kapat=1 ;; 4) kesildi=1 ;; 127) bas 8 ;; 13) bas 10 ;; 8 | 9 | 10) bas $k ;;
    27)
      ((b[i + 1] == 91)) || { bas 27; return; }
      for ((i += 2; (k = b[i]) && k < 64; i++)); do                     # ESC [ sayı ; sayı … harf
        ((k == 59)) && p+=(0)
        ((k > 47 && k < 58 && (p[-1] = p[-1] * 10 + k - 48)))
      done
      case $k:${p[*]} in
        68:0) bas 1 ;; 67:0) bas 2 ;; 65:0) bas 3 ;; 66:0) bas 4 ;;     # D C A B: oklar
        126:15) bas 5 ;; 126:3) bas 127 ;;
        126:6) ((kat++)) ;;
        126:5) ((kat -= kat > 0)) ;;
        77:*\ *\ * | 109:*\ *\ *)     # fare: düğme; sütun; satır, sonra bastıysa M, kalktıysa m
          ((x = ((p[1] - 1 - sol) * 2 + 1) * 360 / en, x = x < 0 ? 0 : x > 359 ? 359 : x,
            y = ((p[2] - 1) * 4 + 2 + tepe) * 360 / en, y = y < 0 ? 0 : y > 511 ? 511 : y,
            kod = k == 109 ? 5 : 3 + (p[0] >> 5 & 1)))
          ((p[0] < 64)) && olaylar+=($((kod << 24 | x << 12 | y))) ;;
      esac ;;
    19[2-9] | 2??)                      # UTF-8: iki baytlıysa çözülür, Windows-1254'teki yeri bulunur
      ((kod = k < 224 ? (k & 31) << 6 | b[i + 1] & 63 : 999))
      while (((b[i + 1] & 192) == 128)); do ((i++)); done
      case $kod in 286) kod=208 ;; 304) kod=221 ;; 350) kod=222 ;; 287) kod=240 ;; 305) kod=253 ;; 351) kod=254 ;; esac
      bas $((kod < 256 ? kod : 63)) ;;
    *) if ((k > 26 && k < 128)); then bas $k; elif ((k && k < 27)); then olaylar+=($((7 << 24 | k + 96))); fi ;;
  esac
}

# ---------------------------------------------------------------- başlangıç

# CRC-32'yi hesaplamaya gerek yok: gzip onu sıkıştırdığı her şeyin sonuna yazar.
crc() { dok "$1" "$2" | gzip -1n | tail -c 8 | od -An -tx4 -N4 | tr -d ' '; }

case $#:$1:$2 in
  *:--uyum:?*)
    shift
    while (($#)); do
      kur "$1"
      ilerle "$2"
      ((durdu)) && neden=durdu || neden=doldu
      echo "$neden $toplam $(crc M $((BELLEK >> 2))) $(crc R 65536) $((pc * 4)) $f"
      shift 2
    done ;;
  5:?*:--kare)
    son_kare=$3
    kur "$1"
    while ((!durdu)); do ilerle 1000000; done
    {
      printf 'P4\n360 512\n'
      for ((i = 0; i < 512 * 48; i++)); do
        ((i % 48 < 45)) || continue
        oku $((ekran + i))              # PBM'de en soldaki nokta baytın en yüksek bitidir
        ((b = yanit, ters = (b & 1) << 7 | (b & 2) << 5 | (b & 4) << 3 | (b & 8) << 1 | b >> 1 & 8 | b >> 3 & 4 | b >> 5 & 2 | b >> 7))
        satir+=($ters)
        ((i % 48 == 44)) && { baytlar "${satir[@]}"; satir=(); }
      done
    } >"$5" ;;
  1:?*)
    canli=1 dolap=$1.dolap kat=0 en=2 tepe=0 sol=0 kapat=0 kesildi=0 olaylar=() damlalar=()
    milisaniye
    acilis=$ms
    printf -v fark '%(%z)T' -1
    ((fark = (${fark:0:1}1) * (10#${fark:1:2} * 60 + 10#${fark:3}) * 60000))
    kur "$1"
    [[ -r $dolap ]] && saklanan=($(od -An -v -tu1 "$dolap"))
    eski=$(stty -g)
    trap 'printf "\e[0m\e[?1002;1006l\e[?25h\e[?1049l"; stty "$eski"' EXIT
    stty raw -echo min 0 time 0
    printf '\e[?1049h\e[?25l\e[?1002;1006hKâğıttaki kaynak derleniyor…'
    while ((!durdu && !kapat)); do
      ilerle 20000
      ((kesildi)) || dinle
      if ((kesildi)); then kesildi=0; kes 1; fi
    done ;;
  *) echo 'kullanım: bash makine.sh görüntü.img [--kare N --cikti ekran.pbm]' >&2; exit 1 ;;
esac
