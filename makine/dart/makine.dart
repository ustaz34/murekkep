// Mürekkep makinesi, Dart ile. Tarifi belgeler/makine.md dosyasındadır.
//
//     dart makine.dart ham.img                                uçbirimde çalıştırır
//     dart makine.dart ham.img --kare 60 --cikti ekran.pbm    60 kare yürütür, ekranı yazar
//     dart makine.dart --uyum sinama.img 4000                 uyum sınaması (testler/uyum/OKU.md)
//
// Uçbirimde Ctrl-Q kapatır, Ctrl-D çalışan işi keser; PgDn yaklaşıp aşağı iner, PgUp geri çıkar.
// (Dart'ta adlar yalnızca İngiliz harfleriyle yazılabildiğinden, ç, ğ, ı, ö, ş, ü içermeyen sözcükler seçildi.)
import 'dart:convert';
import 'dart:io';
import 'dart:math';
import 'dart:typed_data';

// ---------------------------------------------------------------- makine

const bellek = 1 << 23, sonBayt = bellek - 1, sonKelime = bellek ~/ 4 - 1;

class Makine {
  final m = Uint8List(bellek);
  late final w = m.buffer.asInt32List();              // aynı bellek, sözcük sözcük
  final r = Int32List(65536);                         // yazmaçlar; taşan bitleri dizinin kendisi atar
  final deste = <(int, int)>[];                       // dönüş yığını: (pc, f)
  int pc = 0, f = 0, toplam = 0;                      // pc sözcük sayar; toplam: yürütülen komutlar
  bool durdu = false;
  final Sessiz alet;                                  // aygıtlar

  Makine(String yol, this.alet) {
    m.setAll(0, File(yol).readAsBytesSync());
  }

  /// 4 adresinde yazılı işe geçer; orada 0 yazıyorsa makine durur.
  void kes(int neden) {
    durdu = w[1] == 0;
    if (durdu) return;
    deste.clear();
    pc = w[1] & 65535;
    f = 0;
    r[0] = neden;
  }

  /// En çok n komut yürütür.
  void ilerle(int n) {
    final Makine(:m, :w, :r) = this;                  // yerel adlar daha hızlıdır
    for (; n > 0 && !durdu; n--) {
      final k = w[pc], a = f + (k >> 8 & 255), b = f + (k >> 16 & 255), c = k >> 24 & 255;
      pc = pc + 1 & sonKelime;
      toplam++;
      final x = r[b], y = k & 128 != 0 ? k >> 24 : r[f + c];
      switch (k & 31) {
        case 0: c == 0 ? durdu = true : r[a] = alet.yanitla(this, c, x, r[b + 1], r[b + 2]);  // AYGIT
        case 1: r[a] = k >> 16;                                       // AL
        case 2: r[a] = w[pc]; pc = pc + 1 & sonKelime;                // UZUN
        case 3: r[a] = x + y;                                         // TOPLA
        case 4: r[a] = x - y;                                         // ÇIKAR
        case 5: r[a] = x * y;                                         // ÇARP
        case 6: r[a] = y == 0 ? 0 : x ~/ y;                           // BÖL
        case 7: r[a] = y == 0 ? 0 : x.remainder(y);                   // KALAN
        case 8: r[a] = x * y >> 16;                                   // KESİR
        case 9: r[a] = x & y;                                         // VE
        case 10: r[a] = x | y;                                        // VEYA
        case 11: r[a] = x ^ y;                                        // AYRI
        case 12: r[a] = x << (y & 31);                                // SOLA
        case 13: r[a] = x >> (y & 31);                                // SAĞA
        case 14: r[a] = x.toUnsigned(32) >> (y & 31);                 // İNDİR
        case 15: r[a] = x == y ? 1 : 0;                               // EŞİT
        case 16: r[a] = x < y ? 1 : 0;                                // KÜÇÜK
        case 17: r[a] = x <= y ? 1 : 0;                               // ENÇOK
        case 18: r[a] = m[x + y & sonBayt];                           // OKU
        case 19: m[x + y & sonBayt] = r[a];                           // YAZ
        case 20: r[a] = w[(x >> 2) + y & sonKelime];                  // OKU4
        case 21: w[(x >> 2) + y & sonKelime] = r[a];                  // YAZ4
        case 22: r[a] = w[k >> 16 & 65535];                           // GENELDEN
        case 23: w[k >> 16 & 65535] = r[a];                           // GENELE
        case 24: pc = pc + (k >> 16) & sonKelime;                     // GİT
        case 25: if (r[a] == 0) pc = pc + (k >> 16) & sonKelime;      // SIFIRSA
        case 26: if (r[a] != 0) pc = pc + (k >> 16) & sonKelime;      // DOLUYSA
        case 27 || 28:                                                // ÇAĞIR, ÇAĞIRT
          deste.add((pc, f));
          pc = (k & 31 == 27 ? k >> 16 : x) & 65535;
          f = a;
          if (deste.length > 4096 || f > 65024) kes(2);
        case 29:                                                      // DÖN
          r[f] = y;
          durdu = deste.isEmpty;
          if (durdu) return;
          final son = deste.removeLast();
          pc = son.$1;
          f = son.$2;
        case 30:                                                      // KOPYALA
          final hedef = r[a] & sonBayt, kaynak = x & sonBayt;
          m.setRange(hedef, hedef + r[f + c].clamp(0, bellek - max(hedef, kaynak)), m, kaynak);
        case 31:                                                      // DOLDUR
          final hedef = r[a] & sonBayt;
          m.fillRange(hedef, hedef + r[f + c].clamp(0, bellek - hedef), x);
      }
    }
  }
}

// ---------------------------------------------------------------- aygıtlar

/// Ekransız çalışmanın aygıtları: olay yoktur, her kare 20 milisaniye sürer.
class Sessiz {
  int kare = 0;
  final int sonKare;
  Uint8List resim = Uint8List(0), saklanan = Uint8List(0);

  Sessiz([this.sonKare = 0]);

  int yanitla(Makine m, int no, int s0, int s1, int s2) {
    final yer = s0 & sonBayt, boy = s1.clamp(0, bellek - yer);
    switch (no) {
      case 1:
        resim = Uint8List(512 * 48)..setAll(0, m.m.sublist(yer, min(bellek, yer + 512 * 48)));
        kare++;
        m.durdu = goster();
        return saat(0);
      case 2: return saat(s0);
      case 3: return olay();
      case 5: damla(s0, s1, s2);
      case 7: if (boy > 0) sakla(m.m.sublist(yer, yer + boy));
      case 8:
        final konan = min(boy, saklanan.length);
        m.m.setRange(yer, yer + konan, saklanan);
        return konan;
      case 9: return 512;
      case 10: stderr.add([s0 & 255]);
    }
    return 0;
  }

  bool goster() => kare == sonKare;                   // true: makine dursun
  int saat(int soru) => switch (soru) { 0 => 20 * kare, 1 => 19659, 2 => 43200000 + 20 * kare, _ => 0 };
  int olay() => 0;
  void damla(int x, int y, int cap) {}
  void sakla(Uint8List veri) => saklanan = veri;
}

// ---------------------------------------------------------------- uçbirim

const braille = [[1, 8], [2, 16], [4, 32], [64, 128]];                // bir harf 2 × 4 noktadır
const tuslar = {'\x1b[D': 1, '\x1b[C': 2, '\x1b[A': 3, '\x1b[B': 4, '\x1b[15~': 5, '\x1b[3~': 127, '\x7f': 8, '\r': 10};
const farkli = {'Ğ': 0xd0, 'İ': 0xdd, 'Ş': 0xde, 'ğ': 0xf0, 'ı': 0xfd, 'ş': 0xfe};     // Windows-1254'te ilk 256 koddan ayrılanlar
final tus = RegExp(r'\x1b\[[<\d;]*[A-Za-z~]|[^]', unicode: true), fare = RegExp(r'^\x1b\[<(\d{1,4});(\d{1,4});(\d{1,4})([Mm])$');

String stty(String istek) => (Process.runSync('sh', ['-c', 'stty $istek < /dev/tty']).stdout as String).trim();

/// Ekranı Braille harfleriyle çizer; tuşları ve fareyi olaya, basılan kâğıdı SVG'ye çevirir.
class Terminal extends Sessiz {
  final String dolap;                                 // SAKLA'nın dosyası
  final ilk = Stopwatch()..start();
  final olaylar = <int>[];
  final damlalar = StringBuffer();
  int kat = 0;                                        // 0: bütün sayfa; 1, 2 …: yakından, aşağı doğru
  int en = 2, tepe = 0, sol = 0;                      // sayfanın nokta olarak eni, görünen ilk satırı; soldaki boşluk
  var eski = (0, 0, 0);
  var eskiResim = Uint8List(0);
  int sira = 0;
  bool kesildi = false, kapat = false;

  Terminal(this.dolap) {
    if (File(dolap).existsSync()) saklanan = File(dolap).readAsBytesSync();
  }

  @override
  bool goster() {
    final yeni = stdout.hasTerminal ? (kat, stdout.terminalLines, stdout.terminalColumns) : (kat, 24, 80);
    var degisti = yeni != eski;
    for (var i = 0; !degisti && i < resim.length; i++) degisti = resim[i] != eskiResim[i];
    if (degisti) ciz(yeni.$2, yeni.$3, yeni != eski);
    eski = yeni;
    eskiResim = resim;
    sleep(Duration(milliseconds: max(0, sira - ilk.elapsedMilliseconds)));
    sira = ilk.elapsedMilliseconds + 33;
    dinle();
    return kesildi || kapat;                          // ilerle hemen bitsin, "terminalde" gereğini yapsın
  }

  @override
  int saat(int soru) {
    final an = DateTime.now(), yerel = an.millisecondsSinceEpoch + an.timeZoneOffset.inMilliseconds;
    return switch (soru) { 0 => ilk.elapsedMilliseconds, 1 => yerel ~/ 86400000, 2 => yerel % 86400000, _ => 0 };
  }

  @override
  int olay() => olaylar.isEmpty ? 0 : olaylar.removeAt(0);

  @override
  void sakla(Uint8List veri) => File(dolap).writeAsBytesSync(saklanan = veri);

  /// Matbaanın damlaları birikir; kâğıt çıkınca hepsi bir SVG dosyası olur.
  @override
  void damla(int x, int y, int cap) {
    if (cap != 0) {
      damlalar.writeln('<circle cx="$x" cy="$y" r="${cap.abs() / 2}"${cap < 0 ? ' fill="#fff"' : ''}/>');
      return;
    }
    File('$dolap-${DateTime.now().millisecondsSinceEpoch ~/ 1000}.svg').writeAsStringSync(
        '<svg xmlns="http://www.w3.org/2000/svg" width="${x / 100}mm" height="${y / 100}mm" viewBox="0 0 $x $y">\n$damlalar</svg>\n');
    damlalar.clear();
  }

  /// Sayfayı uçbirime sığdırıp çizer.
  void ciz(int dikey, int yatay, bool temizle) {
    en = max(2, min(min(360, 2 * yatay), kat > 0 ? 360 : 4 * dikey * 360 ~/ 512) & -2);
    final boy = 512 * en ~/ 360;
    tepe = max(0, min((kat - 1) * 2 * dikey, boy - 4 * dikey)) & -4;
    sol = (yatay - en ~/ 2) ~/ 2;
    final kalan = Float64List(en);
    final metin = StringBuffer(temizle ? '\x1b[0m\x1b[2J' : '')..write('\x1b[38;2;30;28;26;48;2;244;240;230m');
    for (var v0 = tepe; v0 < min(boy, tepe + 4 * dikey); v0 += 4) {
      final harfler = Uint16List(en ~/ 2)..fillRange(0, en ~/ 2, 0x2800);
      for (var v = v0; v < min(boy, v0 + 4); v++) {
        var devir = 0.0;
        for (var u = 0; u < en; u++) {
          // noktaya düşen mürekkebin payı; yuvarlama artığı sağa ve aşağı devredilir
          var dolu = 0, alan = 0;
          for (var y = v * 360 ~/ en; y < (v + 1) * 360 ~/ en; y++)
            for (var x = u * 360 ~/ en; x < (u + 1) * 360 ~/ en; x++, alan++) dolu += resim[y * 48 + (x >> 3)] >> (x & 7) & 1;
          var pay = dolu / alan + devir + kalan[u];
          if (pay >= 0.5) {
            harfler[u >> 1] |= braille[v & 3][u & 1];
            pay--;
          }
          devir = kalan[u] = pay / 2;
        }
      }
      metin.write('\x1b[${(v0 - tepe) ~/ 4 + 1};${sol + 1}H${String.fromCharCodes(harfler)}');
    }
    stdout.write(metin);
  }

  void dinle() {
    final girdi = <int>[];
    for (int bayt; (bayt = stdin.readByteSync()) >= 0;) girdi.add(bayt);
    for (final t in tus.allMatches(utf8.decode(girdi, allowMalformed: true)).map((b) => b[0]!)) {
      final kod = t.runes.first;
      if (t == '\x11') kapat = true;
      else if (t == '\x04') kesildi = true;
      else if (t == '\x1b[6~') kat++;
      else if (t == '\x1b[5~') kat = max(0, kat - 1);
      else if (tuslar[t] case final harf?) bas(harf);
      else if (fare.firstMatch(t) case final p?) parmak(p);
      else if (t.runes.length > 1) continue;                          // bilinmeyen tuş
      else if (kod < 27 && !'\b\t\n'.contains(t)) olaylar.add(7 << 24 | kod + 96);
      else bas(farkli[t] ?? (kod < 256 ? kod : 63));
    }
  }

  /// Uçbirim tuşun kalktığını bildirmez; bir kare sonra kalkmış sayılır.
  void bas(int harf) => olaylar.addAll([1 << 24 | harf, 0, 2 << 24 | harf]);

  /// Farenin yazısı: düğme; sütun; satır, sonra bastıysa M, kalktıysa m.
  void parmak(Match p) {
    final [dugme, x, y] = [for (var i = 1; i < 4; i++) int.parse(p[i]!)];
    final yatay = (((x - 1 - sol) * 2 + 1) * 360 ~/ en).clamp(0, 359), dikey = (((y - 1) * 4 + 2 + tepe) * 360 ~/ en).clamp(0, 511);
    if (dugme < 64) olaylar.add((p[4] == 'm' ? 5 : 3 + (dugme >> 5 & 1)) << 24 | yatay << 12 | dikey);
  }
}

// ---------------------------------------------------------------- başlangıç

String crc32(TypedData dizi) {
  final tablo = Uint32List(256);
  for (var i = 0; i < 256; i++) tablo[i] = Iterable<int>.generate(8).fold(i, (c, _) => c >> 1 ^ (c & 1) * 0xEDB88320);
  var c = 0xFFFFFFFF;
  for (final bayt in dizi.buffer.asUint8List()) c = tablo[(c ^ bayt) & 255] ^ c >> 8;
  return (c ^ 0xFFFFFFFF).toRadixString(16).padLeft(8, '0');
}

void uyum(String yol, int sinir) {
  final m = Makine(yol, Sessiz())..ilerle(sinir);
  print([m.durdu ? 'durdu' : 'doldu', m.toplam, crc32(m.m), crc32(m.r), m.pc * 4, m.f].join(' '));
}

void sessizce(String yol, int kare, String cikan) {
  final m = Makine(yol, Sessiz(kare))..ilerle(1 << 62);
  int ters(int b) => Iterable<int>.generate(8).fold(0, (t, i) => t | (b >> i & 1) << 7 - i);        // PBM'de en soldaki nokta en yüksek bittir
  File(cikan).writeAsBytesSync([
    ...ascii.encode('P4\n360 512\n'),
    for (var i = 0; i < 512 * 48; i++) if (i % 48 < 45) ters(m.alet.resim[i]),
  ]);
}

Future<void> terminalde(String yol) async {
  final t = Terminal('$yol.dolap'), m = Makine(yol, t), eski = stty('-g');
  stty('raw -echo min 0 time 0');
  stdout.write('\x1b[?1049h\x1b[?25l\x1b[?1002;1006h');
  while (!m.durdu) {
    m.ilerle(1000000);
    t.dinle();
    if (t.kesildi) m.kes(1);
    if (t.kapat) break;
    t.kesildi = false;
  }
  stdout.write('\x1b[0m\x1b[?1002;1006l\x1b[?25h\x1b[?1049l');
  await stdout.flush();
  stty(eski);
}

void main(List<String> d) {
  switch (d) {
    case ['--uyum', ...final ciftler]: for (var i = 0; i + 1 < ciftler.length; i += 2) uyum(ciftler[i], int.parse(ciftler[i + 1]));
    case [final yol, '--kare', final kare, '--cikti', final cikan]: sessizce(yol, int.parse(kare), cikan);
    case [final yol]: terminalde(yol);
    default: stderr.writeln('kullanım: dart makine.dart görüntü.img [--kare N --cikti ekran.pbm]');
  }
}
