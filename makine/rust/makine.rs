//! Mürekkep makinesi, Rust ile. Tarifi belgeler/makine.md dosyasındadır.
//!
//!     rustc -O --edition 2021 makine.rs
//!     ./makine ham.img                                uçbirimde çalıştırır
//!     ./makine ham.img --kare 60 --cikti ekran.pbm    60 kare yürütür, ekranı yazar
//!     ./makine --uyum sinama.img 4000                 uyum sınaması (testler/uyum/OKU.md)
//!
//! Uçbirimde Ctrl-Q kapatır, Ctrl-D çalışan işi keser; PgDn yaklaşıp aşağı iner, PgUp geri çıkar.

use std::collections::VecDeque;
use std::io::{Read, Write};
use std::process::{Command, Stdio};
use std::sync::mpsc::{channel, Receiver};
use std::time::{Duration, Instant, SystemTime};
use std::{env, fs, io, thread};

// ---------------------------------------------------------------- makine

const BELLEK: usize = 1 << 23;
const SONU: u32 = BELLEK as u32 - 1;

struct Bellek(Vec<u8>);

impl Bellek {
    fn oku4(&self, yer: u32) -> i32 {
        let yer = (yer & SONU & !3) as usize;
        i32::from_le_bytes(self.0[yer..yer + 4].try_into().unwrap())
    }

    fn yaz4(&mut self, yer: u32, v: i32) {
        let yer = (yer & SONU & !3) as usize;
        self.0[yer..yer + 4].copy_from_slice(&v.to_le_bytes());
    }
}

struct Makine {
    m: Bellek,
    r: Vec<i32>, // yazmaçlar
    yığın: Vec<(u32, u32)>,
    pc: u32,
    f: u32,
    sayaç: u64,
    aygıtlar: Aygıtlar,
}

impl Makine {
    fn yeni(görüntü: &[u8], aygıtlar: Aygıtlar) -> Makine {
        let mut m = Bellek(vec![0; BELLEK]);
        let n = görüntü.len().min(BELLEK);
        m.0[..n].copy_from_slice(&görüntü[..n]);
        Makine { m, r: vec![0; 65536], yığın: vec![], pc: 0, f: 0, sayaç: 0, aygıtlar }
    }

    /// 4 adresinde yazılı işe geçer; orada 0 yazıyorsa geçemez, false döndürür.
    fn kes(&mut self, neden: i32) -> bool {
        let iş = self.m.oku4(4) as u32;
        if iş != 0 {
            self.yığın.clear();
            (self.pc, self.f, self.r[0]) = ((iş & 65535) * 4, 0, neden);
        }
        iş != 0
    }

    /// En çok "sınır" komut yürütür; makine durduysa true döndürür.
    fn yürüt(&mut self, sınır: u64) -> bool {
        for _ in 0..sınır {
            let k = self.m.oku4(self.pc);
            self.pc = (self.pc + 4) & SONU;
            self.sayaç += 1;
            let f = self.f as usize;
            let r: &mut [i32; 258] = (&mut self.r[f..f + 258]).try_into().unwrap();
            let (a, b, c) = ((k >> 8 & 255) as usize, (k >> 16 & 255) as usize, (k >> 24 & 255) as usize);
            let (x, y) = (r[b], if k & 128 != 0 { k >> 24 } else { r[c] });
            let (n, u) = (k >> 16, (k >> 16 & 65535) as u32);
            match k & 31 {
                0 => match self.aygıtlar.yanıtla(&mut self.m, c, x, r[b + 1], r[b + 2]) { // AYGIT
                    Some(v) => r[a] = v,
                    None => return true,
                },
                1 => r[a] = n,                                                          // AL
                2 => {                                                                  // UZUN
                    r[a] = self.m.oku4(self.pc);
                    self.pc = (self.pc + 4) & SONU;
                }
                3 => r[a] = x.wrapping_add(y),                                          // TOPLA
                4 => r[a] = x.wrapping_sub(y),                                          // ÇIKAR
                5 => r[a] = x.wrapping_mul(y),                                          // ÇARP
                6 => r[a] = if y == 0 { 0 } else { x.wrapping_div(y) },                 // BÖL
                7 => r[a] = if y == 0 { 0 } else { x.wrapping_rem(y) },                 // KALAN
                8 => r[a] = (x as i64 * y as i64 >> 16) as i32,                         // KESİR
                9 => r[a] = x & y,                                                      // VE
                10 => r[a] = x | y,                                                     // VEYA
                11 => r[a] = x ^ y,                                                     // AYRI
                12 => r[a] = x.wrapping_shl(y as u32),                                  // SOLA
                13 => r[a] = x.wrapping_shr(y as u32),                                  // SAĞA
                14 => r[a] = (x as u32).wrapping_shr(y as u32) as i32,                  // İNDİR
                15 => r[a] = (x == y) as i32,                                           // EŞİT
                16 => r[a] = (x < y) as i32,                                            // KÜÇÜK
                17 => r[a] = (x <= y) as i32,                                           // ENÇOK
                18 => r[a] = self.m.0[(x.wrapping_add(y) as u32 & SONU) as usize] as i32, // OKU
                19 => self.m.0[(x.wrapping_add(y) as u32 & SONU) as usize] = r[a] as u8, // YAZ
                20 => r[a] = self.m.oku4(x.wrapping_add(y << 2) as u32),                // OKU4
                21 => self.m.yaz4(x.wrapping_add(y << 2) as u32, r[a]),                 // YAZ4
                22 => r[a] = self.m.oku4(4 * u),                                        // GENELDEN
                23 => self.m.yaz4(4 * u, r[a]),                                         // GENELE
                24 => self.pc = self.pc.wrapping_add_signed(4 * n) & SONU,              // GİT
                25 => if r[a] == 0 { self.pc = self.pc.wrapping_add_signed(4 * n) & SONU }, // SIFIRSA
                26 => if r[a] != 0 { self.pc = self.pc.wrapping_add_signed(4 * n) & SONU }, // DOLUYSA
                27 | 28 => {                                                            // ÇAĞIR, ÇAĞIRT
                    self.yığın.push((self.pc, self.f));
                    self.f += a as u32;
                    self.pc = 4 * if k & 31 == 27 { u } else { x as u32 & 65535 };
                    if (self.yığın.len() > 4096 || self.f > 65024) && !self.kes(2) { return true; }
                }
                29 => {                                                                 // DÖN
                    r[0] = y;
                    let Some(dönüş) = self.yığın.pop() else { return true };
                    (self.pc, self.f) = dönüş;
                }
                30 => {                                                                 // KOPYALA
                    let (hedef, kaynak) = ((r[a] as u32 & SONU) as usize, (x as u32 & SONU) as usize);
                    let boy = (r[c].max(0) as usize).min(BELLEK - hedef.max(kaynak));
                    self.m.0.copy_within(kaynak..kaynak + boy, hedef);
                }
                _ => {                                                                  // DOLDUR
                    let hedef = (r[a] as u32 & SONU) as usize;
                    let boy = (r[c].max(0) as usize).min(BELLEK - hedef);
                    self.m.0[hedef..hedef + boy].fill(x as u8);
                }
            }
        }
        false
    }
}

// ---------------------------------------------------------------- aygıtlar

/// Makinenin dış dünyası. Uçbirim yoksa olay da yoktur, her kare 20 milisaniye sürer.
#[derive(Default)]
struct Aygıtlar {
    uç: Option<Uçbirim>,
    kare: i32,
    son_kare: i32,
    resim: Vec<u8>, // ekranda duran resim: 512 satır, satırı 48 bayt
    saklanan: Vec<u8>,
    damlalar: String,
}

impl Aygıtlar {
    /// c numaralı aygıtın yanıtı; None ise makine durur.
    fn yanıtla(&mut self, m: &mut Bellek, no: usize, s0: i32, s1: i32, s2: i32) -> Option<i32> {
        let yer = (s0 as u32 & SONU) as usize;
        let boy = (s1.max(0) as usize).min(BELLEK - yer);
        match no {
            0 => return None,
            1 => {
                self.kare += 1;
                self.resim = m.0[yer..BELLEK.min(yer + 512 * 48)].to_vec();
                self.resim.resize(512 * 48, 0);
                if self.kare == self.son_kare { return None; }
                if let Some(uç) = &mut self.uç {
                    uç.göster(&self.resim);
                    if uç.kes || uç.kapat { return None; } // gereğini "uçbirimde" yapar
                }
                return Some(self.saat(0));
            }
            2 => return Some(self.saat(s0)),
            3 => return Some(self.uç.as_mut().and_then(|uç| uç.olaylar.pop_front()).unwrap_or(0)),
            5 => self.damla(s0, s1, s2),
            7 if boy > 0 => {
                self.saklanan = m.0[yer..yer + boy].to_vec();
                if let Some(uç) = &self.uç { let _ = fs::write(&uç.dolap, &self.saklanan); }
            }
            8 => {
                let boy = boy.min(self.saklanan.len());
                m.0[yer..yer + boy].copy_from_slice(&self.saklanan[..boy]);
                return Some(boy as i32);
            }
            9 => return Some(512),
            10 => { let _ = io::stderr().write_all(&[s0 as u8]); }
            _ => {}
        }
        Some(0)
    }

    fn saat(&self, soru: i32) -> i32 {
        let (ms, gün, günde) = match &self.uç {
            None => (20 * self.kare, 19659, 43200000 + 20 * self.kare),
            Some(uç) => {
                let yerel = SystemTime::UNIX_EPOCH.elapsed().unwrap().as_millis() as i64 + uç.saat_farkı;
                (uç.açılış.elapsed().as_millis() as i32, (yerel / 86400000) as i32, (yerel % 86400000) as i32)
            }
        };
        match soru { 0 => ms, 1 => gün, 2 => günde, _ => 0 }
    }

    /// Matbaanın damlaları birikir; kâğıt çıkınca hepsi bir SVG dosyası olur.
    fn damla(&mut self, x: i32, y: i32, çap: i32) {
        let Some(uç) = &self.uç else { return };
        let (r, renk) = (çap.abs() as f64 / 2.0, if çap < 0 { " fill=\"#fff\"" } else { "" });
        if çap != 0 {
            self.damlalar += &format!("<circle cx=\"{x}\" cy=\"{y}\" r=\"{r}\"{renk}/>\n");
            return;
        }
        let (en, boy) = (x as f64 / 100.0, y as f64 / 100.0);
        let ad = format!("{}-{}.svg", uç.dolap, SystemTime::UNIX_EPOCH.elapsed().unwrap().as_secs());
        let _ = fs::write(ad, format!("<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"{en}mm\" height=\"{boy}mm\" \
            viewBox=\"0 0 {x} {y}\">\n{}</svg>\n", self.damlalar));
        self.damlalar.clear();
    }
}

// ---------------------------------------------------------------- uçbirim

/// Ekranı Braille harfleriyle çizer, tuşları ve fareyi olaya çevirir.
struct Uçbirim {
    dolap: String, // SAKLA'nın dosyası
    girdi: Receiver<Vec<u8>>,
    olaylar: VecDeque<i32>,
    bakış: i32, // 0: bütün sayfa; 1, 2 …: yakından, aşağı doğru
    satır: i32, // uçbirimin boyu ve eni, harf
    sütun: i32,
    en: i32, // sayfanın nokta olarak eni, görünen ilk satırı; soldaki boşluk
    üst: i32,
    sol: i32,
    eski: (Vec<u8>, i32, i32, i32), // ekranda duran: resim, bakış, satır, sütun
    kare: u32,
    açılış: Instant,
    sıra: Instant,
    saat_farkı: i64, // yerel saatin farkı, milisaniye
    kes: bool,
    kapat: bool,
}

/// Bir kabuk komutu çalıştırıp yazdığını döndürür.
fn kabuk(komut: &str) -> String {
    let yanıt = Command::new("sh").args(["-c", komut]).stdin(Stdio::inherit()).output();
    yanıt.map_or(String::new(), |y| String::from_utf8_lossy(&y.stdout).trim().to_string())
}

impl Uçbirim {
    fn yeni(dolap: String) -> Uçbirim {
        let (yolla, girdi) = channel();
        thread::spawn(move || {
            let mut oku = [0; 4096];
            while let Ok(n @ 1..) = io::stdin().read(&mut oku) { let _ = yolla.send(oku[..n].to_vec()); }
        });
        let fark: i64 = kabuk("date +%z").parse().unwrap_or(0); // +0300 gibi
        let saat_farkı = (fark / 100 * 60 + fark % 100) * 60000;
        Uçbirim {
            dolap, girdi, saat_farkı, olaylar: VecDeque::new(), bakış: 0, satır: 0, sütun: 0, en: 2, üst: 0, sol: 0,
            eski: (vec![], 0, 0, 0), kare: 0, açılış: Instant::now(), sıra: Instant::now(), kes: false, kapat: false,
        }
    }

    fn göster(&mut self, resim: &[u8]) {
        if self.kare % 30 == 0 {
            let boyut: Vec<i32> = kabuk("stty size").split(' ').flat_map(str::parse).collect();
            if let [satır, sütun] = boyut[..] { (self.satır, self.sütun) = (satır, sütun); }
        }
        self.kare += 1;
        let yeni = (resim.to_vec(), self.bakış, self.satır, self.sütun);
        if yeni != self.eski {
            let temizle = (yeni.1, yeni.2, yeni.3) != (self.eski.1, self.eski.2, self.eski.3);
            self.çiz(resim, temizle);
            self.eski = yeni;
        }
        thread::sleep(self.sıra.saturating_duration_since(Instant::now()));
        self.sıra = Instant::now() + Duration::from_millis(33);
        self.tuşlara_bak();
    }

    /// Sayfayı uçbirime sığdırır; bir Braille harfi 2 × 4 noktadır.
    fn çiz(&mut self, resim: &[u8], temizle: bool) {
        const BRAILLE: [[u32; 2]; 4] = [[1, 8], [2, 16], [4, 32], [64, 128]];
        let görünen = 4 * self.satır;
        let en = (2 * self.sütun).min(if self.bakış > 0 { 360 } else { görünen * 360 / 512 }).clamp(2, 360) & !1;
        let boy = 512 * en / 360;
        let üst = ((self.bakış - 1) * görünen / 2).min(boy - görünen).max(0) & !3;
        (self.en, self.üst, self.sol) = (en, üst, (self.sütun - en / 2) / 2);
        let mut artık = vec![0.0; en as usize];
        let mut çıktı = String::from(if temizle { "\x1b[0m\x1b[2J" } else { "" });
        çıktı += "\x1b[38;2;30;28;26;48;2;244;240;230m";
        for v0 in (üst..boy.min(üst + görünen)).step_by(4) {
            let mut harfler = vec![0x2800; en as usize / 2];
            for v in v0..boy.min(v0 + 4) {
                let mut sağa = 0.0;
                for u in 0..en {
                    // noktaya düşen mürekkebin payı; yuvarlama artığı sağa ve aşağı devredilir
                    let (mut dolu, mut alan) = (0, 0);
                    for y in v * 360 / en..(v + 1) * 360 / en {
                        for x in u * 360 / en..(u + 1) * 360 / en {
                            dolu += resim[(y * 48 + x / 8) as usize] >> (x % 8) & 1;
                            alan += 1;
                        }
                    }
                    let mut pay = dolu as f64 / alan as f64 + sağa + artık[u as usize];
                    if pay >= 0.5 {
                        harfler[u as usize / 2] |= BRAILLE[v as usize % 4][u as usize % 2];
                        pay -= 1.0;
                    }
                    sağa = pay / 2.0;
                    artık[u as usize] = sağa;
                }
            }
            let yazı: String = harfler.into_iter().flat_map(char::from_u32).collect();
            çıktı += &format!("\x1b[{};{}H{yazı}", (v0 - üst) / 4 + 1, self.sol + 1);
        }
        print!("{çıktı}");
        let _ = io::stdout().flush();
    }

    fn tuşlara_bak(&mut self) {
        let Ok(girdi) = self.girdi.try_recv() else { return };
        let metin = String::from_utf8_lossy(&girdi);
        let mut kalan = &metin[..];
        while let Some(ilk) = kalan.chars().next() {
            let mut boy = ilk.len_utf8();
            if kalan.starts_with("\x1b[") {
                boy = kalan[2..].find(|h: char| h.is_ascii_alphabetic() || h == '~').map_or(kalan.len(), |i| i + 3);
            }
            let (t, devamı) = kalan.split_at(boy);
            kalan = devamı;
            match t {
                "\x11" => self.kapat = true,
                "\x04" => self.kes = true,
                "\x1b[6~" => self.bakış += 1,
                "\x1b[5~" => self.bakış = (self.bakış - 1).max(0),
                "\x1b[D" => self.bas(1),
                "\x1b[C" => self.bas(2),
                "\x1b[A" => self.bas(3),
                "\x1b[B" => self.bas(4),
                "\x1b[15~" => self.bas(5),
                "\x1b[3~" => self.bas(127),
                "\x7f" => self.bas(8),
                "\r" => self.bas(10),
                _ if t.starts_with("\x1b[<") => self.fare(&t[3..]),
                _ if t.len() > 1 && ilk == '\x1b' => {}
                _ if ilk < '\x1b' && !"\x08\t\n".contains(ilk) => self.olaylar.push_back(7 << 24 | ilk as i32 + 96),
                _ => self.bas(match ilk { // Windows-1254'te Türkçenin altı harfi dışında ilk 256 kod aynıdır
                    'Ğ' => 0xd0, 'İ' => 0xdd, 'Ş' => 0xde, 'ğ' => 0xf0, 'ı' => 0xfd, 'ş' => 0xfe,
                    '\0'..='ÿ' => ilk as i32,
                    _ => '?' as i32,
                }),
            }
        }
    }

    /// Uçbirim tuşun kalktığını bildirmez; bir kare sonra kalkmış sayılır.
    fn bas(&mut self, harf: i32) {
        self.olaylar.extend([1 << 24 | harf, 0, 2 << 24 | harf]);
    }

    /// Farenin yazısı: düğme; sütun; satır, sonra bastıysa M, kalktıysa m.
    fn fare(&mut self, t: &str) {
        let sayılar: Vec<i32> = t.trim_end_matches(['m', 'M']).split(';').flat_map(str::parse::<u16>).map(i32::from).collect();
        let &[düğme @ ..64, x, y] = &sayılar[..] else { return };
        let x = (((x - 1 - self.sol) * 2 + 1) * 360 / self.en).clamp(0, 359);
        let y = (((y - 1) * 4 + 2 + self.üst) * 360 / self.en).clamp(0, 511);
        let tür = if t.ends_with('m') { 5 } else { 3 + (düğme >> 5 & 1) };
        self.olaylar.push_back(tür << 24 | x << 12 | y);
    }
}

// ---------------------------------------------------------------- başlangıç

fn görüntü(yol: &str) -> Vec<u8> {
    fs::read(yol).unwrap_or_else(|hata| { eprintln!("{yol}: {hata}"); std::process::exit(1) })
}

fn crc32(veri: impl IntoIterator<Item = u8>) -> u32 {
    let tablo: Vec<u32> = (0..256)
        .map(|i| (0..8).fold(i, |c, _| c >> 1 ^ if c & 1 != 0 { 0xEDB88320 } else { 0 }))
        .collect();
    !veri.into_iter().fold(!0, |c, b| tablo[((c ^ b as u32) & 255) as usize] ^ c >> 8)
}

fn uyum(yol: &str, sınır: u64) {
    let mut m = Makine::yeni(&görüntü(yol), Aygıtlar::default());
    let neden = if m.yürüt(sınır) { "durdu" } else { "doldu" };
    let (bellek, yazmaç) = (crc32(m.m.0), crc32(m.r.iter().flat_map(|v| v.to_le_bytes())));
    println!("{neden} {} {bellek:08x} {yazmaç:08x} {} {}", m.sayaç, m.pc, m.f);
}

fn başsız(yol: &str, kare: i32, çıktı: &str) {
    let mut m = Makine::yeni(&görüntü(yol), Aygıtlar { son_kare: kare, ..Default::default() });
    m.yürüt(u64::MAX);
    let mut pbm = b"P4\n360 512\n".to_vec();
    for satır in m.aygıtlar.resim.chunks(48) {
        pbm.extend(satır[..45].iter().map(|b| b.reverse_bits())); // PBM'de en soldaki nokta en yüksek bittir
    }
    fs::write(çıktı, pbm).unwrap();
}

fn uçbirimde(yol: &str) {
    let dolap = format!("{yol}.dolap");
    let saklanan = fs::read(&dolap).unwrap_or_default();
    let görüntü = görüntü(yol);
    let eski = kabuk("stty -g; stty raw -echo");
    print!("\x1b[?1049h\x1b[?25l\x1b[?1002;1006h");
    let mut m = Makine::yeni(&görüntü, Aygıtlar { uç: Some(Uçbirim::yeni(dolap)), saklanan, ..Default::default() });
    loop {
        let mut sürüyor = !m.yürüt(1000000);
        let uç = m.aygıtlar.uç.as_mut().unwrap();
        uç.tuşlara_bak();
        if uç.kapat { break; }
        if std::mem::take(&mut uç.kes) { sürüyor = m.kes(1); }
        if !sürüyor { break; }
    }
    print!("\x1b[0m\x1b[?1002;1006l\x1b[?25h\x1b[?1049l");
    kabuk(&format!("stty {eski}"));
}

fn main() {
    let d: Vec<String> = env::args().skip(1).collect();
    match &d.iter().map(String::as_str).collect::<Vec<_>>()[..] {
        ["--uyum", çiftler @ ..] => for ç in çiftler.chunks(2) { uyum(ç[0], ç[1].parse().unwrap()) },
        [yol, "--kare", kare, "--cikti", çıktı] => başsız(yol, kare.parse().unwrap(), çıktı),
        [yol] => uçbirimde(yol),
        _ => eprintln!("kullanım: makine görüntü.img [--kare N --cikti ekran.pbm]"),
    }
}
