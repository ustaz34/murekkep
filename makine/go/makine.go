// Mürekkep makinesi, Go ile. Tarifi belgeler/makine.md dosyasındadır.
//
//	go run makine.go ham.img                                uçbirimde çalıştırır
//	go run makine.go ham.img --kare 60 --cikti ekran.pbm    60 kare yürütür, ekranı yazar
//	go run makine.go --uyum sinama.img 4000                 uyum sınaması (testler/uyum/OKU.md)
//
// Uçbirimde Ctrl-Q kapatır, Ctrl-D çalışan işi keser; PgDn yaklaşıp aşağı iner, PgUp geri çıkar.
package main

import (
	"bytes"
	"encoding/binary"
	"fmt"
	"hash/crc32"
	"math/bits"
	"os"
	"os/exec"
	"regexp"
	"strconv"
	"strings"
	"time"
)

// ---------------------------------------------------------------- makine

const BELLEK = 1 << 23

type dönüş struct{ pc, f uint32 }

type Makine struct {
	M        [BELLEK]byte
	R        [65536]int32 // yazmaçlar
	yığın    []dönüş
	pc, f    uint32
	sayaç    int // yürütülen komutlar
	durdu    bool
	aygıtlar Aygıtlar
}

func (m *Makine) oku4(yer uint32) int32 {
	return int32(binary.LittleEndian.Uint32(m.M[yer&(BELLEK-4):]))
}

func (m *Makine) yaz4(yer uint32, v int32) {
	binary.LittleEndian.PutUint32(m.M[yer&(BELLEK-4):], uint32(v))
}

// kes, 4 adresinde yazılı işe geçer; orada 0 yazıyorsa makine durur.
func (m *Makine) kes(neden int32) {
	m.durdu = m.oku4(4) == 0
	if !m.durdu {
		m.yığın = m.yığın[:0]
		m.pc, m.f, m.R[0] = uint32(m.oku4(4))&65535*4, 0, neden
	}
}

// yürüt en çok "sınır" komut yürütür.
func (m *Makine) yürüt(sınır int) {
	for ; sınır > 0 && !m.durdu; sınır-- {
		k := uint32(m.oku4(m.pc))
		m.pc = (m.pc + 4) & (BELLEK - 1)
		m.sayaç++
		a, b, c := k>>8&255, k>>16&255, k>>24
		n, r := int32(k)>>16, m.R[m.f:][:258]
		x, y := r[b], r[c]
		if k&128 != 0 {
			y = int32(k) >> 24
		}
		switch k & 31 {
		case 0: // AYGIT
			if c == 0 {
				m.durdu = true
			} else {
				r[a] = m.aygıtlar.yanıtla(m, c, x, r[b+1], r[b+2])
			}
		case 1: // AL
			r[a] = n
		case 2: // UZUN
			r[a] = m.oku4(m.pc)
			m.pc = (m.pc + 4) & (BELLEK - 1)
		case 3: // TOPLA
			r[a] = x + y
		case 4: // ÇIKAR
			r[a] = x - y
		case 5: // ÇARP
			r[a] = x * y
		case 6: // BÖL
			r[a] = 0
			if y != 0 {
				r[a] = x / y
			}
		case 7: // KALAN
			r[a] = 0
			if y != 0 {
				r[a] = x % y
			}
		case 8: // KESİR
			r[a] = int32(int64(x) * int64(y) >> 16)
		case 9: // VE
			r[a] = x & y
		case 10: // VEYA
			r[a] = x | y
		case 11: // AYRI
			r[a] = x ^ y
		case 12: // SOLA
			r[a] = x << (y & 31)
		case 13: // SAĞA
			r[a] = x >> (y & 31)
		case 14: // İNDİR
			r[a] = int32(uint32(x) >> (y & 31))
		case 15: // EŞİT
			r[a] = bir(x == y)
		case 16: // KÜÇÜK
			r[a] = bir(x < y)
		case 17: // ENÇOK
			r[a] = bir(x <= y)
		case 18: // OKU
			r[a] = int32(m.M[uint32(x+y)&(BELLEK-1)])
		case 19: // YAZ
			m.M[uint32(x+y)&(BELLEK-1)] = byte(r[a])
		case 20: // OKU4
			r[a] = m.oku4(uint32(x + 4*y))
		case 21: // YAZ4
			m.yaz4(uint32(x+4*y), r[a])
		case 22: // GENELDEN
			r[a] = m.oku4(k >> 16 * 4)
		case 23: // GENELE
			m.yaz4(k>>16*4, r[a])
		case 24: // GİT
			m.pc = (m.pc + uint32(4*n)) & (BELLEK - 1)
		case 25: // SIFIRSA
			if r[a] == 0 {
				m.pc = (m.pc + uint32(4*n)) & (BELLEK - 1)
			}
		case 26: // DOLUYSA
			if r[a] != 0 {
				m.pc = (m.pc + uint32(4*n)) & (BELLEK - 1)
			}
		case 27, 28: // ÇAĞIR, ÇAĞIRT
			m.yığın = append(m.yığın, dönüş{m.pc, m.f})
			m.f += a
			m.pc = k >> 16 * 4
			if k&31 == 28 {
				m.pc = uint32(x) & 65535 * 4
			}
			if len(m.yığın) > 4096 || m.f > 65024 {
				m.kes(2)
			}
		case 29: // DÖN
			r[0] = y
			if son := len(m.yığın) - 1; son < 0 {
				m.durdu = true
			} else {
				m.pc, m.f = m.yığın[son].pc, m.yığın[son].f
				m.yığın = m.yığın[:son]
			}
		case 30: // KOPYALA
			hedef, kaynak := r[a]&(BELLEK-1), x&(BELLEK-1)
			if boy := min(r[c], BELLEK-hedef, BELLEK-kaynak); boy > 0 {
				copy(m.M[hedef:], m.M[kaynak:kaynak+boy])
			}
		case 31: // DOLDUR
			hedef := r[a] & (BELLEK - 1)
			for i := range min(r[c], BELLEK-hedef) {
				m.M[hedef+i] = byte(x)
			}
		}
	}
}

func bir(doğru bool) int32 {
	if doğru {
		return 1
	}
	return 0
}

// ---------------------------------------------------------------- aygıtlar

// Aygıtlar makinenin dış dünyasıdır. Uçbirim yoksa olay da yoktur, her kare 20 milisaniye sürer.
type Aygıtlar struct {
	uç            *Uçbirim
	kare, sonKare int32
	resim         uint32 // ekranda duran resmin adresi
	saklanan      []byte
	damlalar      strings.Builder
}

func (g *Aygıtlar) yanıtla(m *Makine, no uint32, s0, s1, s2 int32) int32 {
	yer := s0 & (BELLEK - 1)
	boy := max(0, min(s1, BELLEK-yer))
	switch no {
	case 1:
		g.kare++
		g.resim = uint32(yer)
		m.durdu = g.kare == g.sonKare
		if g.uç != nil {
			g.uç.göster(m.ekran())
			m.durdu = g.uç.kes || g.uç.kapat // yürüt hemen bitsin, uçbirimde gereğini yapsın
		}
		return g.saat(0)
	case 2:
		return g.saat(s0)
	case 3:
		if g.uç != nil && len(g.uç.olaylar) > 0 {
			olay := g.uç.olaylar[0]
			g.uç.olaylar = g.uç.olaylar[1:]
			return olay
		}
	case 5:
		g.damla(s0, s1, s2)
	case 7:
		if boy > 0 {
			g.saklanan = bytes.Clone(m.M[yer : yer+boy])
			if g.uç != nil {
				os.WriteFile(g.uç.dolap, g.saklanan, 0o644)
			}
		}
	case 8:
		return int32(copy(m.M[yer:yer+boy], g.saklanan))
	case 9:
		return 512
	case 10:
		os.Stderr.Write([]byte{byte(s0)})
	}
	return 0
}

func (g *Aygıtlar) saat(soru int32) int32 {
	ms, gün, günde := 20*g.kare, int32(19659), 43200000+20*g.kare
	if g.uç != nil {
		şimdi := time.Now()
		_, fark := şimdi.Zone()
		yerel := şimdi.UnixMilli() + int64(fark)*1000
		ms, gün, günde = int32(time.Since(g.uç.açılış).Milliseconds()), int32(yerel/86400000), int32(yerel%86400000)
	}
	if soru < 0 || soru > 2 {
		return 0
	}
	return [3]int32{ms, gün, günde}[soru]
}

// Matbaanın damlaları birikir; kâğıt çıkınca hepsi bir SVG dosyası olur.
func (g *Aygıtlar) damla(x, y, çap int32) {
	if g.uç == nil {
		return
	}
	if çap != 0 {
		renk := ""
		if çap < 0 {
			renk = ` fill="#fff"`
		}
		fmt.Fprintf(&g.damlalar, "<circle cx=\"%d\" cy=\"%d\" r=\"%g\"%s/>\n", x, y, float64(max(çap, -çap))/2, renk)
		return
	}
	svg := fmt.Sprintf("<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"%gmm\" height=\"%gmm\" viewBox=\"0 0 %d %d\">\n%s</svg>\n",
		float64(x)/100, float64(y)/100, x, y, g.damlalar.String())
	os.WriteFile(fmt.Sprintf("%s-%d.svg", g.uç.dolap, time.Now().Unix()), []byte(svg), 0o644)
	g.damlalar.Reset()
}

// ekran, gösterilen resmin kopyasıdır: 512 satır, satırı 48 bayt.
func (m *Makine) ekran() []byte {
	resim := make([]byte, 512*48)
	copy(resim, m.M[m.aygıtlar.resim:])
	return resim
}

// ---------------------------------------------------------------- uçbirim

// Uçbirim ekranı Braille harfleriyle çizer, tuşları ve fareyi olaya çevirir.
type Uçbirim struct {
	dolap        string // SAKLA'nın dosyası
	tuşlar       chan string
	olaylar      []int32
	bakış        int // 0: bütün sayfa; 1, 2 …: yakından, aşağı doğru
	en, üst, sol int // sayfanın nokta olarak eni, görünen ilk satırı; soldaki boşluk
	eski         string
	boyut        string
	kare         int
	açılış, sıra time.Time
	kes, kapat   bool
}

func stty(değerler ...string) string {
	komut := exec.Command("stty", değerler...)
	komut.Stdin = os.Stdin
	yanıt, _ := komut.Output()
	return strings.TrimSpace(string(yanıt))
}

func (u *Uçbirim) göster(resim []byte) {
	if u.kare++; u.kare%30 == 1 {
		u.boyut = stty("size")
	}
	görünüş := fmt.Sprint(u.bakış, " ", u.boyut)
	if yeni := görünüş + string(resim); yeni != u.eski {
		u.çiz(resim, !strings.HasPrefix(u.eski, görünüş))
		u.eski = yeni
	}
	time.Sleep(time.Until(u.sıra))
	u.sıra = time.Now().Add(time.Second / 30)
	u.tuşlaraBak()
}

// çiz, sayfayı uçbirime sığdırır; bir Braille harfi 2 × 4 noktadır.
func (u *Uçbirim) çiz(resim []byte, temizle bool) {
	braille := [4][2]rune{{1, 8}, {2, 16}, {4, 32}, {64, 128}}
	var satır, sütun int
	fmt.Sscan(u.boyut, &satır, &sütun)
	u.en = 4 * satır * 360 / 512
	if u.bakış > 0 {
		u.en = 360
	}
	u.en = max(2, min(360, 2*sütun, u.en)&^1)
	boy := 512 * u.en / 360
	u.üst = max(0, min((u.bakış-1)*2*satır, boy-4*satır)) &^ 3
	u.sol = (sütun - u.en/2) / 2
	artık := make([]float64, u.en)
	var çıktı strings.Builder
	if temizle {
		çıktı.WriteString("\x1b[0m\x1b[2J")
	}
	çıktı.WriteString("\x1b[38;2;30;28;26;48;2;244;240;230m")
	for v0 := u.üst; v0 < min(boy, u.üst+4*satır); v0 += 4 {
		harfler := []rune(strings.Repeat("\u2800", u.en/2))
		for v := v0; v < min(boy, v0+4); v++ {
			sağa := 0.0
			for s := range u.en {
				// noktaya düşen mürekkebin payı; yuvarlama artığı sağa ve aşağı devredilir
				dolu, alan := 0, 0
				for y := v * 360 / u.en; y < (v+1)*360/u.en; y++ {
					for x := s * 360 / u.en; x < (s+1)*360/u.en; x++ {
						dolu += int(resim[y*48+x/8] >> (x % 8) & 1)
						alan++
					}
				}
				pay := float64(dolu)/float64(alan) + sağa + artık[s]
				if pay >= 0.5 {
					harfler[s/2] |= braille[v%4][s%2]
					pay--
				}
				sağa = pay / 2
				artık[s] = sağa
			}
		}
		fmt.Fprintf(&çıktı, "\x1b[%d;%dH%s", (v0-u.üst)/4+1, u.sol+1, string(harfler))
	}
	fmt.Print(çıktı.String())
}

var (
	tuşDizisi  = regexp.MustCompile(`\x1b\[[<\d;]*[A-Za-z~]|[\s\S]`)
	fareDizisi = regexp.MustCompile(`^\x1b\[<(\d+);(\d+);(\d+)([Mm])$`)
	özelTuş    = map[string]int32{"\x1b[D": 1, "\x1b[C": 2, "\x1b[A": 3, "\x1b[B": 4, "\x1b[15~": 5, "\x1b[3~": 127, "\x7f": 8, "\r": 10}
	// Windows-1254, Türkçenin altı harfini Latin-1'in şu harflerinin yerine koyar:
	türkçe = strings.NewReplacer("Ğ", "Ð", "İ", "Ý", "Ş", "Þ", "ğ", "ð", "ı", "ý", "ş", "þ")
)

func (u *Uçbirim) tuşlaraBak() {
	var girdi string
	select {
	case girdi = <-u.tuşlar:
	default:
		return
	}
	for _, t := range tuşDizisi.FindAllString(türkçe.Replace(girdi), -1) {
		harf, fare := []rune(t), fareDizisi.FindStringSubmatch(t)
		h, özel := özelTuş[t]
		switch {
		case fare != nil: // düğme; sütun; satır, sonra bastıysa M, kalktıysa m
			düğme, _ := strconv.Atoi(fare[1])
			x, _ := strconv.Atoi(fare[2])
			y, _ := strconv.Atoi(fare[3])
			x = max(0, min(((x-1-u.sol)*2+1)*360/u.en, 359))
			y = max(0, min(((y-1)*4+2+u.üst)*360/u.en, 511))
			tür := 3 + düğme>>5&1
			if fare[4] == "m" {
				tür = 5
			}
			if düğme < 64 {
				u.olaylar = append(u.olaylar, int32(tür<<24|x<<12|y))
			}
		case t == "\x11":
			u.kapat = true
		case t == "\x04":
			u.kes = true
		case t == "\x1b[6~":
			u.bakış++
		case t == "\x1b[5~":
			u.bakış = max(0, u.bakış-1)
		case t < "\x1b" && !strings.Contains("\b\t\n\r", t):
			u.olaylar = append(u.olaylar, 7<<24|harf[0]+96)
		case özel || len(harf) == 1:
			if !özel {
				h = harf[0]
			}
			if h > 255 {
				h = '?'
			}
			u.olaylar = append(u.olaylar, 1<<24|h, 0, 2<<24|h) // tuş bir kare sonra kalkmış sayılır
		}
	}
}

// ---------------------------------------------------------------- başlangıç

func aç(yol string) *Makine {
	görüntü, hata := os.ReadFile(yol)
	if hata != nil {
		fmt.Fprintln(os.Stderr, hata)
		os.Exit(1)
	}
	m := new(Makine)
	copy(m.M[:], görüntü)
	return m
}

func uyum(yol string, sınır int) {
	m := aç(yol)
	m.yürüt(sınır)
	neden := "doldu"
	if m.durdu {
		neden = "durdu"
	}
	yazmaçlar, _ := binary.Append(nil, binary.LittleEndian, m.R[:])
	fmt.Printf("%s %d %08x %08x %d %d\n", neden, m.sayaç, crc32.ChecksumIEEE(m.M[:]), crc32.ChecksumIEEE(yazmaçlar), m.pc, m.f)
}

func başsız(yol string, kare int, çıktı string) {
	m := aç(yol)
	m.aygıtlar.sonKare = int32(kare)
	for !m.durdu {
		m.yürüt(1 << 30)
	}
	pbm, resim := []byte("P4\n360 512\n"), m.ekran()
	for i, b := range resim {
		if i%48 < 45 {
			pbm = append(pbm, bits.Reverse8(b)) // PBM'de en soldaki nokta en yüksek bittir
		}
	}
	os.WriteFile(çıktı, pbm, 0o644)
}

func uçbirimde(yol string) {
	m := aç(yol)
	u := &Uçbirim{dolap: yol + ".dolap", tuşlar: make(chan string, 64), en: 2, açılış: time.Now()}
	m.aygıtlar.uç = u
	m.aygıtlar.saklanan, _ = os.ReadFile(u.dolap)
	eski := stty("-g")
	stty("raw", "-echo")
	fmt.Print("\x1b[?1049h\x1b[?25l\x1b[?1002;1006h")
	defer func() {
		fmt.Print("\x1b[0m\x1b[?1002;1006l\x1b[?25h\x1b[?1049l")
		stty(eski)
	}()
	go func() {
		for oku := make([]byte, 4096); ; {
			n, hata := os.Stdin.Read(oku)
			if hata != nil {
				return
			}
			u.tuşlar <- string(oku[:n])
		}
	}()
	for !m.durdu && !u.kapat {
		m.yürüt(1000000)
		u.tuşlaraBak()
		if u.kes {
			u.kes = false
			m.kes(1)
		}
	}
}

func main() {
	d := os.Args[1:]
	switch {
	case len(d) > 2 && d[0] == "--uyum":
		for ; len(d) > 2; d = d[2:] {
			sınır, _ := strconv.Atoi(d[2])
			uyum(d[1], sınır)
		}
	case len(d) == 5 && d[1] == "--kare" && d[3] == "--cikti":
		kare, _ := strconv.Atoi(d[2])
		başsız(d[0], kare, d[4])
	case len(d) == 1:
		uçbirimde(d[0])
	default:
		fmt.Fprintln(os.Stderr, "kullanım: makine görüntü.img [--kare N --cikti ekran.pbm]")
	}
}
