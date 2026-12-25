// Mürekkep makinesi, Swift ile. Tarifi belgeler/makine.md dosyasındadır.
//
//     swiftc -O makine.swift
//     ./makine ham.img                                uçbirimde çalıştırır
//     ./makine ham.img --kare 60 --cikti ekran.pbm    60 kare yürütür, ekranı yazar
//     ./makine --uyum sinama.img 4000                 uyum sınaması (testler/uyum/OKU.md)
//
// Uçbirimde Ctrl-Q kapatır, Ctrl-D çalışan işi keser; PgDn yaklaşıp aşağı iner, PgUp geri çıkar.
#if canImport(Darwin)
import Darwin
#else
import Glibc
#endif

// ---------------------------------------------------------------- makine

let BELLEK = 1 << 23, SONU = BELLEK - 1, SÖZCÜK = BELLEK / 4 - 1

final class Makine {
    let M = UnsafeMutableRawBufferPointer.allocate(byteCount: BELLEK, alignment: 4)
    let W: UnsafeMutableBufferPointer<Int32>            // aynı bellek, sözcük sözcük
    var R = [Int32](repeating: 0, count: 65536)         // yazmaçlar
    var yığın: [(pc: Int, f: Int)] = []
    var pc = 0, f = 0, sayaç = 0                        // pc sözcük sayar
    var durdu = false
    let aygıtlar: Başsız

    init(_ görüntü: [UInt8], _ aygıtlar: Başsız) {
        M.initializeMemory(as: UInt8.self, repeating: 0)
        M.copyBytes(from: görüntü)
        W = M.assumingMemoryBound(to: Int32.self)
        self.aygıtlar = aygıtlar
    }

    deinit { M.deallocate() }

    /// 4 adresinde yazılı işe geçer; orada 0 yazıyorsa makine durur.
    func kes(_ neden: Int32) {
        durdu = W[1] == 0
        if durdu { return }
        yığın.removeAll(keepingCapacity: true)
        (pc, f, R[0]) = (Int(W[1]) & 65535, 0, neden)
    }

    /// En çok "sınır" komut yürütür.
    func yürüt(_ sınır: Int) {
        for _ in 0..<sınır {
            if durdu { break }
            let k = W[pc]
            pc = (pc + 1) & SÖZCÜK
            sayaç += 1
            let a = f + Int(k >> 8 & 255), b = f + Int(k >> 16 & 255), c = Int(k >> 24 & 255)
            let n = Int(k >> 16), u = n & 65535
            let x = R[b], y = k & 128 != 0 ? k >> 24 : R[f + c]
            switch k & 31 {
            case 0:                                                                 // AYGIT
                if c == 0 { durdu = true } else { R[a] = aygıtlar.yanıtla(self, c, x, R[b + 1], R[b + 2]) }
            case 1: R[a] = Int32(n)                                                 // AL
            case 2: R[a] = W[pc]; pc = (pc + 1) & SÖZCÜK                            // UZUN
            case 3: R[a] = x &+ y                                                   // TOPLA
            case 4: R[a] = x &- y                                                   // ÇIKAR
            case 5: R[a] = x &* y                                                   // ÇARP
            case 6: R[a] = y == 0 ? 0 : x.dividedReportingOverflow(by: y).partialValue            // BÖL
            case 7: R[a] = y == 0 ? 0 : x.remainderReportingOverflow(dividingBy: y).partialValue  // KALAN
            case 8: R[a] = Int32(truncatingIfNeeded: (Int64(x) * Int64(y)) >> 16)   // KESİR
            case 9: R[a] = x & y                                                    // VE
            case 10: R[a] = x | y                                                   // VEYA
            case 11: R[a] = x ^ y                                                   // AYRI
            case 12: R[a] = x &<< y                                                 // SOLA
            case 13: R[a] = x &>> y                                                 // SAĞA
            case 14: R[a] = Int32(bitPattern: UInt32(bitPattern: x) &>> UInt32(bitPattern: y))    // İNDİR
            case 15: R[a] = x == y ? 1 : 0                                          // EŞİT
            case 16: R[a] = x < y ? 1 : 0                                           // KÜÇÜK
            case 17: R[a] = x <= y ? 1 : 0                                          // ENÇOK
            case 18: R[a] = Int32(M[Int(x &+ y) & SONU])                            // OKU
            case 19: M[Int(x &+ y) & SONU] = UInt8(truncatingIfNeeded: R[a])        // YAZ
            case 20: R[a] = W[(Int(x) >> 2 + Int(y)) & SÖZCÜK]                      // OKU4
            case 21: W[(Int(x) >> 2 + Int(y)) & SÖZCÜK] = R[a]                      // YAZ4
            case 22: R[a] = W[u]                                                    // GENELDEN
            case 23: W[u] = R[a]                                                    // GENELE
            case 24: pc = (pc + n) & SÖZCÜK                                         // GİT
            case 25: if R[a] == 0 { pc = (pc + n) & SÖZCÜK }                        // SIFIRSA
            case 26: if R[a] != 0 { pc = (pc + n) & SÖZCÜK }                        // DOLUYSA
            case 27, 28:                                                            // ÇAĞIR, ÇAĞIRT
                yığın.append((pc, f))
                (pc, f) = (k & 31 == 27 ? u : Int(x) & 65535, a)
                if yığın.count > 4096 || f > 65024 { kes(2) }
            case 29:                                                                // DÖN
                R[f] = y
                if let dönüş = yığın.popLast() { (pc, f) = dönüş } else { durdu = true }
            case 30:                                                                // KOPYALA
                let hedef = Int(R[a]) & SONU, kaynak = Int(x) & SONU
                let boy = min(Int(R[f + c]), BELLEK - max(hedef, kaynak))
                if boy > 0 { memmove(M.baseAddress! + hedef, M.baseAddress! + kaynak, boy) }
            default:                                                                // DOLDUR
                let hedef = Int(R[a]) & SONU, boy = min(Int(R[f + c]), BELLEK - hedef)
                if boy > 0 { memset(M.baseAddress! + hedef, x, boy) }
            }
        }
    }
}

// ---------------------------------------------------------------- aygıtlar

/// Ekransız çalışmanın aygıtları: olay yoktur, her kare 20 milisaniye sürer.
class Başsız {
    var kare: Int32 = 0, sonKare: Int32 = 0
    var resim: [UInt8] = [], saklanan: [UInt8] = []

    final func yanıtla(_ m: Makine, _ no: Int, _ s0: Int32, _ s1: Int32, _ s2: Int32) -> Int32 {
        let kalan = m.M[(Int(s0) & SONU)...]                        // s₀ adresinden belleğin sonuna
        let bölge = kalan.prefix(max(0, Int(s1)))
        switch no {
        case 1:
            resim = Array(kalan.prefix(512 * 48))
            resim += repeatElement(0, count: 512 * 48 - resim.count)
            kare += 1
            m.durdu = göster()
            return saat(0)
        case 2: return saat(s0)
        case 3: return olay()
        case 5: damla(s0, s1, s2)
        case 7: if !bölge.isEmpty { sakla(Array(bölge)) }
        case 8:
            let konan = saklanan.prefix(bölge.count)
            UnsafeMutableRawBufferPointer(rebasing: m.M[bölge.indices]).copyBytes(from: konan)
            return Int32(konan.count)
        case 9: return 512
        case 10: _ = write(2, [UInt8(truncatingIfNeeded: s0)], 1)
        default: break
        }
        return 0
    }

    func göster() -> Bool { kare == sonKare }                       // true: makine dursun
    func saat(_ soru: Int32) -> Int32 {
        switch soru { case 0: 20 * kare; case 1: 19659; case 2: 43_200_000 + 20 * kare; default: 0 }
    }
    func olay() -> Int32 { 0 }
    func damla(_ x: Int32, _ y: Int32, _ çap: Int32) {}
    func sakla(_ veri: [UInt8]) { saklanan = veri }
}

// ---------------------------------------------------------------- uçbirim

let BRAILLE: [[UInt32]] = [[1, 8], [2, 16], [4, 32], [64, 128]]     // bir harf 2 × 4 noktadır
let ÖZEL: [String: Int32] = ["\u{1b}[D": 1, "\u{1b}[C": 2, "\u{1b}[A": 3, "\u{1b}[B": 4, "\u{1b}[15~": 5, "\u{1b}[3~": 127, "\u{7f}": 8, "\r": 10]

/// Açılıştan bağımsız, hep ileri giden saat, milisaniye.
func an() -> Int {
    var t = timespec()
    clock_gettime(CLOCK_MONOTONIC, &t)
    return t.tv_sec * 1000 + t.tv_nsec / 1_000_000
}

func çiz(_ yazı: String) { print(yazı, terminator: ""); fflush(nil) }

/// Ekranı Braille harfleriyle çizer; tuşları ve fareyi olaya, basılan kâğıdı SVG'ye çevirir.
final class Uçbirim: Başsız {
    let dolap: String                                   // SAKLA'nın dosyası
    let açılış = an()
    var olaylar: [Int32] = []
    var damlalar = ""
    var bakış = 0                                       // 0: bütün sayfa; 1, 2 …: yakından, aşağı doğru
    var en = 2, üst = 0, sol = 0                        // sayfanın nokta olarak eni, görünen ilk satırı; soldaki boşluk
    var eskiResim: [UInt8] = [], eskiGörünüş = [0]
    var sıradaki = 0
    var kes = false, kapat = false

    init(dolap: String) {
        self.dolap = dolap
        super.init()
        saklanan = oku(dolap) ?? []
    }

    override func göster() -> Bool {
        var boyut = winsize()
        _ = withUnsafeMutablePointer(to: &boyut) { ioctl(1, UInt(TIOCGWINSZ), $0) }
        let görünüş = [bakış, Int(boyut.ws_row), Int(boyut.ws_col)]
        if görünüş != eskiGörünüş || resim != eskiResim { sayfayıÇiz(görünüş[1], görünüş[2], temizle: görünüş != eskiGörünüş) }
        (eskiGörünüş, eskiResim) = (görünüş, resim)
        usleep(UInt32(max(0, sıradaki - an())) * 1000)
        sıradaki = an() + 33
        tuşlaraBak()
        return kes || kapat                             // yürüt hemen bitsin, "uçbirimde" gereğini yapsın
    }

    override func saat(_ soru: Int32) -> Int32 {
        if soru == 0 { return Int32(truncatingIfNeeded: an() - açılış) }
        var t = timespec(), yerel = tm()
        clock_gettime(CLOCK_REALTIME, &t)
        localtime_r(&t.tv_sec, &yerel)
        let saniye = t.tv_sec + yerel.tm_gmtoff
        return soru == 1 ? Int32(saniye / 86400) : soru == 2 ? Int32(saniye % 86400 * 1000 + t.tv_nsec / 1_000_000) : 0
    }

    override func olay() -> Int32 { olaylar.isEmpty ? 0 : olaylar.removeFirst() }

    override func sakla(_ veri: [UInt8]) {
        saklanan = veri
        yaz(dolap, veri)
    }

    /// Matbaanın damlaları birikir; kâğıt çıkınca hepsi bir SVG dosyası olur.
    override func damla(_ x: Int32, _ y: Int32, _ çap: Int32) {
        if çap != 0 {
            damlalar += "<circle cx=\"\(x)\" cy=\"\(y)\" r=\"\(Double(çap.magnitude) / 2)\"\(çap < 0 ? " fill=\"#fff\"" : "")/>\n"
            return
        }
        yaz("\(dolap)-\(time(nil)).svg", Array("""
            <svg xmlns="http://www.w3.org/2000/svg" width="\(Double(x) / 100)mm" height="\(Double(y) / 100)mm" viewBox="0 0 \(x) \(y)">
            \(damlalar)</svg>

            """.utf8))
        damlalar = ""
    }

    /// Sayfayı uçbirime sığdırıp çizer.
    func sayfayıÇiz(_ satır: Int, _ sütun: Int, temizle: Bool) {
        en = max(2, min(360, 2 * sütun, bakış > 0 ? 360 : 4 * satır * 360 / 512) & -2)
        let boy = 512 * en / 360
        üst = max(0, min((bakış - 1) * 2 * satır, boy - 4 * satır)) & -4
        sol = (sütun - en / 2) / 2
        var artık = [Double](repeating: 0, count: en)
        var çıktı = (temizle ? "\u{1b}[0m\u{1b}[2J" : "") + "\u{1b}[38;2;30;28;26;48;2;244;240;230m"
        for v0 in stride(from: üst, to: min(boy, üst + 4 * satır), by: 4) {
            var harfler = [UInt32](repeating: 0x2800, count: en / 2)
            for v in v0..<min(boy, v0 + 4) {
                var sağa = 0.0
                for u in 0..<en {
                    // noktaya düşen mürekkebin payı; yuvarlama artığı sağa ve aşağı devredilir
                    var dolu = 0, alan = 0
                    for y in v * 360 / en..<(v + 1) * 360 / en {
                        for x in u * 360 / en..<(u + 1) * 360 / en {
                            dolu += Int(resim[y * 48 + x / 8] >> (x & 7) & 1)
                            alan += 1
                        }
                    }
                    var pay = Double(dolu) / Double(alan) + sağa + artık[u]
                    if pay >= 0.5 {
                        harfler[u / 2] |= BRAILLE[v & 3][u & 1]
                        pay -= 1
                    }
                    sağa = pay / 2
                    artık[u] = sağa
                }
            }
            çıktı += "\u{1b}[\((v0 - üst) / 4 + 1);\(sol + 1)H"
            çıktı.unicodeScalars.append(contentsOf: harfler.compactMap(Unicode.Scalar.init))
        }
        çiz(çıktı)
    }

    func tuşlaraBak() {
        var bekleyen = pollfd(fd: 0, events: Int16(POLLIN), revents: 0), tampon = [UInt8](repeating: 0, count: 4096)
        guard poll(&bekleyen, 1, 0) > 0 else { return }
        let boy = read(0, &tampon, tampon.count)
        var harfler = String(decoding: tampon.prefix(max(0, boy)), as: UTF8.self).unicodeScalars[...]
        while let ilk = harfler.popFirst() {
            var t = String(ilk)
            if ilk == "\u{1b}", harfler.first == "[", let son = harfler.firstIndex(where: { "A"..."Z" ~= $0 || "a"..."z" ~= $0 || $0 == "~" }) {
                t += String(harfler[...son])
                harfler = harfler[harfler.index(after: son)...]
            }
            switch t {
            case "\u{11}": kapat = true
            case "\u{4}": kes = true
            case "\u{1b}[6~": bakış += 1
            case "\u{1b}[5~": bakış = max(0, bakış - 1)
            case _ where ÖZEL[t] != nil: bas(ÖZEL[t]!)
            case _ where t.hasPrefix("\u{1b}[<"): fare(t.dropFirst(3))
            case _ where t.unicodeScalars.count > 1: break
            case _ where ilk.value < 27 && !"\u{8}\t\n".unicodeScalars.contains(ilk): olaylar.append(7 << 24 | Int32(ilk.value) + 96)
            default:                                    // Windows-1254'te şu altısı dışında ilk 256 kod aynıdır
                let altısı: [Unicode.Scalar: Int32] = ["Ğ": 0xd0, "İ": 0xdd, "Ş": 0xde, "ğ": 0xf0, "ı": 0xfd, "ş": 0xfe]
                bas(altısı[ilk] ?? (ilk.value < 256 ? Int32(ilk.value) : 63))
            }
        }
    }

    /// Uçbirim tuşun kalktığını bildirmez; bir kare sonra kalkmış sayılır.
    func bas(_ harf: Int32) { olaylar += [1 << 24 | harf, 0, 2 << 24 | harf] }

    /// Farenin yazısı: düğme; sütun; satır, sonra bastıysa M, kalktıysa m.
    func fare(_ t: Substring) {
        let s = t.dropLast().split(separator: ";").compactMap { Int($0) }
        guard s.count == 3, s[0] < 64, s.allSatisfy({ $0 < 10000 }) else { return }
        let x = ((s[1] - 1 - sol) * 2 + 1) * 360 / en, y = ((s[2] - 1) * 4 + 2 + üst) * 360 / en
        let tür = t.last == "m" ? 5 : 3 + s[0] >> 5 & 1
        olaylar.append(Int32(tür << 24 | min(max(x, 0), 359) << 12 | min(max(y, 0), 511)))
    }
}

// ---------------------------------------------------------------- başlangıç

func oku(_ yol: String) -> [UInt8]? {
    guard let d = fopen(yol, "rb") else { return nil }
    defer { fclose(d) }
    var veri = [UInt8](repeating: 0, count: BELLEK)
    let boy = fread(&veri, 1, BELLEK, d)
    return Array(veri[..<boy])
}

func yaz(_ yol: String, _ veri: [UInt8]) {
    guard let d = fopen(yol, "wb") else { return perror(yol) }
    fwrite(veri, 1, veri.count, d)
    fclose(d)
}

func aç(_ yol: String, _ aygıtlar: Başsız) -> Makine {
    guard let görüntü = oku(yol) else { perror(yol); exit(1) }
    return Makine(görüntü, aygıtlar)
}

func crc32(_ veri: UnsafeRawBufferPointer) -> String {
    let tablo = (0..<256).map { i in (0..<8).reduce(UInt32(i)) { c, _ in c >> 1 ^ (c & 1 != 0 ? 0xEDB88320 : 0) } }
    let özet = String(~veri.reduce(~0) { c, b in tablo[Int((c ^ UInt32(b)) & 255)] ^ c >> 8 }, radix: 16)
    return String(repeating: "0", count: 8 - özet.count) + özet
}

func uyum(_ yol: String, _ sınır: Int) {
    let m = aç(yol, Başsız())
    m.yürüt(sınır)
    print(m.durdu ? "durdu" : "doldu", m.sayaç, crc32(UnsafeRawBufferPointer(m.M)), m.R.withUnsafeBytes(crc32), m.pc * 4, m.f)
}

func başsız(_ yol: String, _ kare: Int32, _ çıktı: String) {
    let a = Başsız(), m = aç(yol, a)
    a.sonKare = kare
    m.yürüt(.max)
    let ters = { (b: UInt8) in (0..<8).reduce(UInt8(0)) { $0 | (b >> $1 & 1) << (7 - $1) } }    // PBM'de en soldaki nokta en yüksek bittir
    yaz(çıktı, Array("P4\n360 512\n".utf8) + a.resim.enumerated().filter { $0.offset % 48 < 45 }.map { ters($0.element) })
}

func uçbirimde(_ yol: String) {
    let u = Uçbirim(dolap: yol + ".dolap"), m = aç(yol, u)
    var eski = termios()
    tcgetattr(0, &eski)
    var ham = eski
    cfmakeraw(&ham)
    tcsetattr(0, TCSAFLUSH, &ham)
    çiz("\u{1b}[?1049h\u{1b}[?25l\u{1b}[?1002;1006h")
    while !m.durdu {
        m.yürüt(1_000_000)
        u.tuşlaraBak()
        if u.kes { m.kes(1) }
        if u.kapat { break }
        u.kes = false
    }
    çiz("\u{1b}[0m\u{1b}[?1002;1006l\u{1b}[?25h\u{1b}[?1049l")
    tcsetattr(0, TCSAFLUSH, &eski)
}

let d = Array(CommandLine.arguments.dropFirst())
if d.count > 2, d[0] == "--uyum" {
    for i in stride(from: 1, to: d.count - 1, by: 2) { uyum(d[i], Int(d[i + 1])!) }
} else if d.count == 5, d[1] == "--kare", d[3] == "--cikti", let kare = Int32(d[2]) {
    başsız(d[0], kare, d[4])
} else if d.count == 1 {
    uçbirimde(d[0])
} else {
    print("kullanım: makine görüntü.img [--kare N --cikti ekran.pbm]")
}
