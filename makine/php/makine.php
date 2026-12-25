#!/usr/bin/env php
<?php
/* Mürekkep makinesi, PHP ile. Tarifi belgeler/makine.md dosyasındadır.
 *
 *     php makine.php ham.img                                uçbirimde çalıştırır
 *     php makine.php ham.img --kare 60 --cikti ekran.pbm    60 kare yürütür, ekranı yazar
 *     php makine.php --uyum sinama.img 4000                 uyum sınaması (testler/uyum/OKU.md)
 *
 * Uçbirimde Ctrl-Q kapatır, Ctrl-D çalışan işi keser; PgDn yaklaşıp aşağı iner, PgUp geri çıkar. */

// ---------------------------------------------------------------- makine

const BELLEK = 1 << 23, SONU = BELLEK - 1;

// PHP'nin sayıları 64 bittir. "<< 32 >> 32", taşan bitleri atıp geriye işaretli 32 biti bırakır.
class Makine
{
    public array $W;                    // bellek, işaretli sözcükler olarak
    public array $R;                    // yazmaçlar
    public array $yığın = [];
    public int $pc = 0, $f = 0, $sayaç = 0;     // pc bayt değil sözcük sayar
    public bool $durdu = false;

    function __construct(string $yol, public Başsız $aygıtlar)
    {
        $this->W = array_fill(0, BELLEK / 4, 0);
        $this->R = array_fill(0, 65536, 0);
        $this->yaz(0, is_file($yol) ? file_get_contents($yol) : throw new RuntimeException("$yol okunamadı"));
    }

    /** Bellekten bir parçayı dizgi olarak alır. */
    function oku(int $yer, int $boy): string
    {
        if ($boy <= 0) return '';
        $sözcükler = array_slice($this->W, $yer >> 2, ($yer + $boy - 1 >> 2) - ($yer >> 2) + 1);
        $dizgi = implode('', array_map(fn($p) => pack('V*', ...$p), array_chunk($sözcükler, 4096)));
        return substr($dizgi, $yer & 3, $boy);
    }

    /** Bir dizgiyi belleğe koyar. */
    function yaz(int $yer, string $veri): void
    {
        $son = $yer + strlen($veri);
        $dizgi = $this->oku($yer & ~3, $yer & 3) . $veri . $this->oku($son, -$son & 3);
        foreach ($veri === '' ? [] : unpack('V*', $dizgi) as $i => $v) $this->W[($yer >> 2) + $i - 1] = $v << 32 >> 32;
    }

    /** 4 adresinde yazılı işe geçer; orada 0 yazıyorsa makine durur. */
    function kes(int $neden): void
    {
        $this->durdu = $this->W[1] == 0;
        if ($this->durdu) return;
        $this->yığın = [];
        [$this->pc, $this->f, $this->R[0]] = [$this->W[1] & 65535, 0, $neden];
    }

    /** En çok $n komut yürütür. */
    function yürüt(int $n): void
    {
        $W = &$this->W;
        $R = &$this->R;
        $yığın = &$this->yığın;
        [$pc, $f] = [$this->pc, $this->f];
        for ($i = 0; $i < $n && !$this->durdu; $i++) {
            $k = $W[$pc];
            $pc = $pc + 1 & 0x1FFFFF;
            $a = $f + ($k >> 8 & 255);
            $x = $R[$f + ($k >> 16 & 255)];
            $y = $k & 128 ? $k >> 24 : $R[$f + ($k >> 24 & 255)];
            switch ($k & 31) {
                case 0:                                                                 // AYGIT
                    [$b, $no] = [$f + ($k >> 16 & 255), $k >> 24 & 255];
                    if ($no == 0) $this->durdu = true;
                    else $R[$a] = $this->aygıtlar->yanıtla($this, $no, $x, $R[$b + 1], $R[$b + 2]) << 32 >> 32;
                    break;
                case 1: $R[$a] = $k >> 16; break;                                       // AL
                case 2: $R[$a] = $W[$pc]; $pc = $pc + 1 & 0x1FFFFF; break;              // UZUN
                case 3: $R[$a] = $x + $y << 32 >> 32; break;                            // TOPLA
                case 4: $R[$a] = $x - $y << 32 >> 32; break;                            // ÇIKAR
                case 5: $R[$a] = $x * $y << 32 >> 32; break;                            // ÇARP
                case 6: $R[$a] = $y ? intdiv($x, $y) << 32 >> 32 : 0; break;            // BÖL
                case 7: $R[$a] = $y ? $x % $y : 0; break;                               // KALAN
                case 8: $R[$a] = $x * $y >> 16 << 32 >> 32; break;                      // KESİR
                case 9: $R[$a] = $x & $y; break;                                        // VE
                case 10: $R[$a] = $x | $y; break;                                       // VEYA
                case 11: $R[$a] = $x ^ $y; break;                                       // AYRI
                case 12: $R[$a] = $x << ($y & 31) << 32 >> 32; break;                   // SOLA
                case 13: $R[$a] = $x >> ($y & 31); break;                               // SAĞA
                case 14: $R[$a] = ($x & 0xFFFFFFFF) >> ($y & 31) << 32 >> 32; break;    // İNDİR
                case 15: $R[$a] = $x == $y ? 1 : 0; break;                              // EŞİT
                case 16: $R[$a] = $x < $y ? 1 : 0; break;                               // KÜÇÜK
                case 17: $R[$a] = $x <= $y ? 1 : 0; break;                              // ENÇOK
                case 18:                                                                // OKU
                    $yer = $x + $y & SONU;
                    $R[$a] = $W[$yer >> 2] >> ($yer & 3) * 8 & 255;
                    break;
                case 19:                                                                // YAZ
                    [$yer, $sola] = [$x + $y & SONU, ($x + $y & 3) * 8];
                    $W[$yer >> 2] = ($W[$yer >> 2] & ~(255 << $sola) | ($R[$a] & 255) << $sola) << 32 >> 32;
                    break;
                case 20: $R[$a] = $W[($x + 4 * $y & SONU) >> 2]; break;                 // OKU4
                case 21: $W[($x + 4 * $y & SONU) >> 2] = $R[$a]; break;                 // YAZ4
                case 22: $R[$a] = $W[$k >> 16 & 65535]; break;                          // GENELDEN
                case 23: $W[$k >> 16 & 65535] = $R[$a]; break;                          // GENELE
                case 24: $pc = $pc + ($k >> 16) & 0x1FFFFF; break;                      // GİT
                case 25: if ($R[$a] == 0) $pc = $pc + ($k >> 16) & 0x1FFFFF; break;     // SIFIRSA
                case 26: if ($R[$a] != 0) $pc = $pc + ($k >> 16) & 0x1FFFFF; break;     // DOLUYSA
                case 27: case 28:                                                       // ÇAĞIR, ÇAĞIRT
                    array_push($yığın, $pc, $f);
                    $pc = (($k & 31) == 27 ? $k >> 16 : $x) & 65535;
                    $f = $a;
                    if (count($yığın) > 2 * 4096 || $f > 65024) {
                        [$this->pc, $this->f] = [$pc, $f];
                        $this->kes(2);
                        [$pc, $f] = [$this->pc, $this->f];
                    }
                    break;
                case 29:                                                                // DÖN
                    $R[$f] = $y;
                    if (!$yığın) $this->durdu = true;
                    else {
                        $f = array_pop($yığın);
                        $pc = array_pop($yığın);
                    }
                    break;
                case 30:                                                                // KOPYALA
                    [$hedef, $kaynak] = [$R[$a] & SONU, $x & SONU];
                    $boy = min($R[$f + ($k >> 24 & 255)], BELLEK - $hedef, BELLEK - $kaynak);
                    $this->yaz($hedef, $this->oku($kaynak, $boy));
                    break;
                case 31:                                                                // DOLDUR
                    $hedef = $R[$a] & SONU;
                    $this->yaz($hedef, str_repeat(chr($x & 255), max(0, min($R[$f + ($k >> 24 & 255)], BELLEK - $hedef))));
            }
        }
        [$this->pc, $this->f] = [$pc, $f];
        $this->sayaç += $i;
    }
}

// ---------------------------------------------------------------- aygıtlar

/** Ekransız çalışmanın aygıtları: olay yoktur, her kare 20 milisaniye sürer. */
class Başsız
{
    public int $kare = 0;
    public string $resim = '', $saklanan = '';

    function __construct(public int $sonKare = 0) {}

    function yanıtla(Makine $m, int $no, int $s0, int $s1, int $s2): int
    {
        $yer = $s0 & SONU;
        $boy = max(0, min($s1, BELLEK - $yer));
        switch ($no) {
            case 1:
                $this->kare++;
                $this->resim = str_pad($m->oku($yer, min(512 * 48, BELLEK - $yer)), 512 * 48, "\0");
                $m->durdu = $this->göster();
                return $this->saat()[0];
            case 2: return $this->saat()[$s0] ?? 0;
            case 3: return $this->olay();
            case 5: $this->damla($s0, $s1, $s2); break;
            case 7: if ($boy) $this->sakla($m->oku($yer, $boy)); break;
            case 8:
                $konan = substr($this->saklanan, 0, $boy);
                $m->yaz($yer, $konan);
                return strlen($konan);
            case 9: return 512;
            case 10: fwrite(STDERR, chr($s0 & 255));
        }
        return 0;
    }

    function göster(): bool { return $this->kare == $this->sonKare; }           // true: makine dursun
    function saat(): array { return [20 * $this->kare, 19659, 43200000 + 20 * $this->kare]; }
    function olay(): int { return 0; }
    function damla(int $x, int $y, int $çap): void {}
    function sakla(string $veri): void { $this->saklanan = $veri; }
}

// ---------------------------------------------------------------- uçbirim

/** Ekranı Braille harfleriyle çizer; tuşları ve fareyi olaya, basılan kâğıdı SVG'ye çevirir. */
class Uçbirim extends Başsız
{
    const TUŞLAR = ["\e[D" => 1, "\e[C" => 2, "\e[A" => 3, "\e[B" => 4, "\e[15~" => 5, "\e[3~" => 127, "\x7f" => 8, "\r" => 10];
    const BRAILLE = [[1, 8], [2, 16], [4, 32], [64, 128]];      // bir harf 2 × 4 noktadır

    public bool $kes = false, $kapat = false;
    private array $olaylar = [], $eski = [[]];
    private string $damlalar = '', $boyut = '';
    private int $bakış = 0;                     // 0: bütün sayfa; 1, 2 …: yakından, aşağı doğru
    private int $en = 2, $üst = 0, $sol = 0;    // sayfanın nokta olarak eni, görünen ilk satırı; soldaki boşluk
    private float $açılış, $sıra;
    private int $saatFarkı;

    function __construct(private string $dolap)
    {
        if (file_exists($dolap)) $this->saklanan = file_get_contents($dolap);
        $this->açılış = $this->sıra = microtime(true);
        $this->saatFarkı = (new DateTime(shell_exec('date +%Y-%m-%dT%H:%M:%S%z')))->getOffset();
    }

    function göster(): bool
    {
        if ($this->kare % 30 == 1) $this->boyut = shell_exec('stty size');
        $yeni = [$this->resim, $this->bakış, $this->boyut];
        if ($yeni != $this->eski) $this->çiz(array_slice($yeni, 1) != array_slice($this->eski, 1));
        $this->eski = $yeni;
        usleep(max(0, (int) (1e6 * ($this->sıra - microtime(true)))));
        $this->sıra = microtime(true) + 1 / 30;
        $this->tuşlaraBak();
        return $this->kes || $this->kapat;      // yürüt hemen bitsin, "uçbirimde" gereğini yapsın
    }

    function saat(): array
    {
        $yerel = (int) (1000 * (microtime(true) + $this->saatFarkı));
        return [(int) (1000 * (microtime(true) - $this->açılış)), intdiv($yerel, 86400000), $yerel % 86400000];
    }

    function olay(): int { return array_shift($this->olaylar) ?? 0; }

    /** Matbaanın damlaları birikir; kâğıt çıkınca hepsi bir SVG dosyası olur. */
    function damla(int $x, int $y, int $çap): void
    {
        if ($çap) {
            $this->damlalar .= sprintf("<circle cx=\"$x\" cy=\"$y\" r=\"%s\"%s/>\n", abs($çap) / 2, $çap < 0 ? ' fill="#fff"' : '');
            return;
        }
        [$en, $boy] = [$x / 100, $y / 100];
        file_put_contents("$this->dolap-" . time() . '.svg', "<svg xmlns=\"http://www.w3.org/2000/svg\" "
            . "width=\"{$en}mm\" height=\"{$boy}mm\" viewBox=\"0 0 $x $y\">\n$this->damlalar</svg>\n");
        $this->damlalar = '';
    }

    function sakla(string $veri): void { file_put_contents($this->dolap, $this->saklanan = $veri); }

    /** Sayfayı uçbirime sığdırıp çizer. */
    function çiz(bool $temizle): void
    {
        [$satır, $sütun] = array_map(intval(...), explode(' ', $this->boyut));
        $this->en = $en = max(2, min(360, 2 * $sütun, $this->bakış ? 360 : intdiv(4 * $satır * 360, 512)) & -2);
        $boy = intdiv(512 * $en, 360);
        $this->üst = $üst = max(0, min(($this->bakış - 1) * 2 * $satır, $boy - 4 * $satır)) & -4;
        $this->sol = intdiv($sütun - $en / 2, 2);
        $satırlar = array_map(fn($s) => strrev(implode('', array_map(fn($b) => sprintf('%08b', ord($b)), str_split(strrev($s))))),
            str_split($this->resim, 48));       // her satır 0 ve 1'lerden bir yazı
        $artık = array_fill(0, $en, 0.0);
        $çıktı = ($temizle ? "\e[0m\e[2J" : '') . "\e[38;2;30;28;26;48;2;244;240;230m";
        for ($v0 = $üst; $v0 < min($boy, $üst + 4 * $satır); $v0 += 4) {
            $harfler = array_fill(0, $en / 2, 0x2800);
            for ($v = $v0; $v < min($boy, $v0 + 4); $v++) {
                $y = intdiv($v * 360, $en);
                $altındaki = array_slice($satırlar, $y, intdiv(($v + 1) * 360, $en) - $y);
                $sağa = 0.0;
                for ($u = 0; $u < $en; $u++) {
                    // noktaya düşen mürekkebin payı; yuvarlama artığı sağa ve aşağı devredilir
                    $x = intdiv($u * 360, $en);
                    $g = intdiv(($u + 1) * 360, $en) - $x;
                    $dolu = 0;
                    foreach ($altındaki as $s) $dolu += substr_count($s, '1', $x, $g);
                    $pay = $dolu / ($g * count($altındaki)) + $sağa + $artık[$u];
                    if ($pay >= 0.5) {
                        $harfler[$u >> 1] |= self::BRAILLE[$v & 3][$u & 1];
                        $pay -= 1;
                    }
                    $sağa = $artık[$u] = $pay / 2;
                }
            }
            $çıktı .= sprintf("\e[%d;%dH%s", ($v0 - $üst) / 4 + 1, $this->sol + 1, implode('', array_map(mb_chr(...), $harfler)));
        }
        echo $çıktı;
    }

    function tuşlaraBak(): void
    {
        $gelen = [STDIN];
        if (!stream_select($gelen, $yok, $yok, 0)) return;
        preg_match_all('/\e\[[<\d;]*[A-Za-z~]|./su', fread(STDIN, 4096), $bulunan);
        foreach ($bulunan[0] as $t) {
            if ($t == "\x11") $this->kapat = true;
            elseif ($t == "\x04") $this->kes = true;
            elseif ($t == "\e[6~") $this->bakış++;
            elseif ($t == "\e[5~") $this->bakış = max(0, $this->bakış - 1);
            elseif (isset(self::TUŞLAR[$t])) $this->bas(self::TUŞLAR[$t]);
            elseif (preg_match('/^\e\[<(\d+);(\d+);(\d+)(.)/', $t, $p)) {   // fare: düğme; sütun; satır, sonra bastıysa M
                $x = max(0, min(359, intdiv((($p[2] - 1 - $this->sol) * 2 + 1) * 360, $this->en)));
                $y = max(0, min(511, intdiv((($p[3] - 1) * 4 + 2 + $this->üst) * 360, $this->en)));
                $tür = $p[4] == 'm' ? 5 : 3 + ($p[1] >> 5 & 1);
                if ($p[1] < 64) $this->olaylar[] = $tür << 24 | $x << 12 | $y;
            }
            elseif ($t[0] == "\e" && $t != "\e") continue;
            elseif ($t < "\e" && !str_contains("\x08\t\n", $t)) $this->olaylar[] = 7 << 24 | ord($t) + 96;
            else $this->bas(ord(iconv('UTF-8', 'WINDOWS-1254//TRANSLIT', $t)));
        }
    }

    /** Uçbirim tuşun kalktığını bildirmez; bir kare sonra kalkmış sayılır. */
    function bas(int $harf): void { array_push($this->olaylar, 1 << 24 | $harf, 0, 2 << 24 | $harf); }
}

// ---------------------------------------------------------------- başlangıç

function crc32sı(array $sözcükler): string
{
    $h = hash_init('crc32b');
    for ($i = 0; $i < count($sözcükler); $i += 1024) hash_update($h, pack('V*', ...array_slice($sözcükler, $i, 1024)));
    return hash_final($h);
}

function uyum(string $yol, int $sınır): void
{
    $m = new Makine($yol, new Başsız);
    $m->yürüt($sınır);
    echo implode(' ', [$m->durdu ? 'durdu' : 'doldu', $m->sayaç, crc32sı($m->W), crc32sı($m->R), $m->pc * 4, $m->f]), "\n";
}

function başsız(string $yol, int $kare, string $çıktı): void
{
    $m = new Makine($yol, new Başsız($kare));
    while (!$m->durdu) $m->yürüt(1 << 20);
    $pbm = "P4\n360 512\n";
    foreach (str_split($m->aygıtlar->resim, 48) as $satır)      // PBM'de en soldaki nokta en yüksek bittir
        foreach (str_split(substr($satır, 0, 45)) as $b) $pbm .= chr(bindec(strrev(sprintf('%08b', ord($b)))));
    file_put_contents($çıktı, $pbm);
}

function uçbirimde(string $yol): void
{
    $m = new Makine($yol, $u = new Uçbirim("$yol.dolap"));
    $eski = shell_exec('stty -g');
    shell_exec('stty raw -echo');
    echo "\e[?1049h\e[?25l\e[?1002;1006hKâğıttaki kaynak derleniyor…";
    while (!$m->durdu) {
        $m->yürüt(50000);
        $u->tuşlaraBak();
        if ($u->kes) $m->kes(1);
        if ($u->kapat) break;
        $u->kes = false;
    }
    echo "\e[0m\e[?1002;1006l\e[?25h\e[?1049l";
    shell_exec("stty $eski");
}

ini_set('memory_limit', -1);
$d = array_slice($argv, 1);
if (count($d) > 2 && $d[0] == '--uyum') foreach (array_chunk(array_slice($d, 1), 2) as [$yol, $sınır]) uyum($yol, $sınır);
elseif (count($d) == 5 && $d[1] == '--kare' && $d[3] == '--cikti') başsız($d[0], $d[2], $d[4]);
elseif (count($d) == 1) uçbirimde($d[0]);
else fwrite(STDERR, "kullanım: php makine.php görüntü.img [--kare N --cikti ekran.pbm]\n");
