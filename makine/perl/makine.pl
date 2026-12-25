#!/usr/bin/env perl
# Mürekkep makinesi, Perl ile. Tarifi belgeler/makine.md dosyasındadır.
#
#     perl makine.pl ham.img                                uçbirimde çalıştırır
#     perl makine.pl ham.img --kare 60 --cikti ekran.pbm    60 kare yürütür, ekranı yazar
#     perl makine.pl --uyum sinama.img 4000                 uyum sınaması (testler/uyum/OKU.md)
#
# Uçbirimde Ctrl-Q kapatır, Ctrl-D çalışan işi keser; PgDn yaklaşıp aşağı iner, PgUp geri çıkar.
use strict;
use warnings;
use utf8;
use integer;        # bölme sıfıra doğru keser, >> işareti korur
use Compress::Raw::Zlib ();
use Encode ();
use List::Util qw(max min);
use POSIX ();
use Time::HiRes ();

# ---------------------------------------------------------------- makine

use constant { BELLEK => 1 << 23, SONU => (1 << 23) - 1 };

my ($M, @R, @yığın);                        # bellek bir dizgi, yazmaçlar bir dizi
my ($pc, $f, $sayaç, $durdu);
my ($k, $a, $x, $y);                        # yürütülen komut; r[a]'nın yeri; r[b]; r[c] ya da sayı

# Perl'in sayıları 64 bittir: taşan bitleri atar, geriye işaretli 32 bit kalır.
sub kırp { $_[0] << 32 >> 32 }

sub oku4 { unpack 'l<', substr $M, $_[0] & SONU - 3, 4 }
sub yaz4 { substr($M, $_[0] & SONU - 3, 4) = pack 'l<', $_[1] }

sub aç {
    open my $d, '<:raw', $_[0] or die "$_[0]: $!\n";
    $M = do { local $/; <$d> };
    $M .= "\0" x (BELLEK - length $M);
    @R = (0) x 65536;
    @yığın = ();
    $pc = $f = $sayaç = $durdu = 0;
}

# 4 adresinde yazılı işe geçer; orada 0 yazıyorsa makine durur.
sub kes {
    my $iş = oku4(4);
    return if $durdu = !$iş;
    @yığın = ();
    ($pc, $f, $R[0]) = (4 * ($iş & 65535), 0, $_[0]);
}

sub atla { $pc = $pc + 4 * ($k >> 16) & SONU }

sub çağır {
    push @yığın, [$pc, $f];
    ($pc, $f) = (4 * ($_[0] & 65535), $a);
    kes(2) if @yığın > 4096 || $f > 65024;
}

sub dön {
    $R[$f] = $y;
    if (@yığın) { ($pc, $f) = @{ pop @yığın } } else { $durdu = 1 }
}

# KOPYALA ile DOLDUR'un uzunluğu r[c]'dir, belleğin sonunda kesilir.
sub boy { max 0, min $R[$f + ($k >> 24 & 255)], map { BELLEK - $_ } @_ }

sub kopyala {
    my ($hedef, $kaynak) = ($R[$a] & SONU, $x & SONU);
    my $boy = boy($hedef, $kaynak);
    substr($M, $hedef, $boy) = substr $M, $kaynak, $boy;
}

sub doldur {
    my $hedef = $R[$a] & SONU;
    my $boy = boy($hedef);
    substr($M, $hedef, $boy) = chr($x & 255) x $boy;
}

my @KOMUTLAR = (
    sub { $k >> 24 ? $R[$a] = kırp(yanıtla($k >> 24 & 255, @R[map { $f + ($k >> 16 & 255) + $_ } 0 .. 2])) : ($durdu = 1) }, # AYGIT
    sub { $R[$a] = $k >> 16 },                                      # AL
    sub { $R[$a] = oku4($pc); $pc = $pc + 4 & SONU },               # UZUN
    sub { $R[$a] = $x + $y << 32 >> 32 },                           # TOPLA
    sub { $R[$a] = $x - $y << 32 >> 32 },                           # ÇIKAR
    sub { $R[$a] = $x * $y << 32 >> 32 },                           # ÇARP
    sub { $R[$a] = $y && kırp($x / $y) },                           # BÖL
    sub { $R[$a] = $y && $x % $y },                                 # KALAN
    sub { $R[$a] = kırp($x * $y >> 16) },                           # KESİR
    sub { $R[$a] = $x & $y },                                       # VE
    sub { $R[$a] = $x | $y },                                       # VEYA
    sub { $R[$a] = $x ^ $y },                                       # AYRI
    sub { $R[$a] = kırp($x << ($y & 31)) },                         # SOLA
    sub { $R[$a] = $x >> ($y & 31) },                               # SAĞA
    sub { $R[$a] = kırp(($x & 0xFFFFFFFF) >> ($y & 31)) },          # İNDİR
    sub { $R[$a] = 0 + ($x == $y) },                                # EŞİT
    sub { $R[$a] = 0 + ($x < $y) },                                 # KÜÇÜK
    sub { $R[$a] = 0 + ($x <= $y) },                                # ENÇOK
    sub { $R[$a] = vec $M, $x + $y & SONU, 8 },                     # OKU
    sub { vec($M, $x + $y & SONU, 8) = $R[$a] & 255 },              # YAZ
    sub { $R[$a] = oku4($x + 4 * $y) },                             # OKU4
    sub { yaz4($x + 4 * $y, $R[$a]) },                              # YAZ4
    sub { $R[$a] = oku4(4 * ($k >> 16 & 65535)) },                  # GENELDEN
    sub { yaz4(4 * ($k >> 16 & 65535), $R[$a]) },                   # GENELE
    \&atla,                                                         # GİT
    sub { atla() if !$R[$a] },                                      # SIFIRSA
    sub { atla() if $R[$a] },                                       # DOLUYSA
    sub { çağır($k >> 16) },                                        # ÇAĞIR
    sub { çağır($x) },                                              # ÇAĞIRT
    \&dön, \&kopyala, \&doldur,                                     # DÖN, KOPYALA, DOLDUR
);

# En çok "sınır" komut yürütür.
sub yürüt {
    my $sınır = $sayaç + $_[0];
    while ($sayaç < $sınır && !$durdu) {
        $k = unpack 'l<', substr $M, $pc, 4;
        $pc = $pc + 4 & SONU;
        $sayaç++;
        $a = $f + ($k >> 8 & 255);
        $x = $R[$f + ($k >> 16 & 255)];
        $y = $k & 128 ? $k >> 24 : $R[$f + ($k >> 24 & 255)];
        $KOMUTLAR[$k & 31]();
    }
}

# ---------------------------------------------------------------- aygıtlar

my $canlı;                                  # gerçek saatle, okurla mı çalışıyor; yoksa her kare 20 ms sürer
my ($kare, $son_kare, $resim, $saklanan) = (0, 0, '', '');
my ($açılış, @olaylar, @damlalar, $dolap);

sub yanıtla {
    my ($no, $s0, $s1, $s2) = @_;
    my $yer = $s0 & SONU;
    my $boy = max 0, min $s1, BELLEK - $yer;
    if ($no == 1) {
        $kare++;
        $resim = substr($M, $yer, 512 * 48);
        $resim .= "\0" x (512 * 48 - length $resim);
        $durdu = $canlı ? göster() : $kare == $son_kare;
        return (saat())[0];
    }
    if ($no == 2) { return $s0 >= 0 && $s0 < 3 ? (saat())[$s0] : 0 }
    if ($no == 3) { return shift @olaylar // 0 }
    if ($no == 5) { damla($s0, $s1, $s2) if $canlı }
    if ($no == 7 && $boy) {
        $saklanan = substr $M, $yer, $boy;
        dosyaya($dolap, $saklanan) if $canlı;
    }
    if ($no == 8) {
        $boy = min $boy, length $saklanan;
        substr($M, $yer, $boy) = substr $saklanan, 0, $boy;
        return $boy;
    }
    if ($no == 9) { return 512 }
    if ($no == 10) { print STDERR chr($s0 & 255) }
    return 0;
}

sub saat {
    return (20 * $kare, 19659, 43200000 + 20 * $kare) if !$canlı;
    no integer;
    my $şimdi = Time::HiRes::time();
    my ($yön, $saat, $dakika) = POSIX::strftime('%z', localtime) =~ /(.)(..)(..)/;
    my $yerel = int(1000 * ($şimdi + "${yön}1" * ($saat * 60 + $dakika) * 60));
    return (int(1000 * ($şimdi - $açılış)), int($yerel / 86400000), $yerel % 86400000);
}

# Matbaanın damlaları birikir; kâğıt çıkınca hepsi bir SVG dosyası olur.
sub damla {
    no integer;
    my ($x, $y, $çap) = @_;
    if ($çap) {
        push @damlalar, sprintf qq(<circle cx="$x" cy="$y" r="%g"%s/>\n), abs($çap) / 2, $çap < 0 ? ' fill="#fff"' : '';
        return;
    }
    dosyaya($dolap . '-' . time . '.svg', sprintf(qq(<svg xmlns="http://www.w3.org/2000/svg" width="%gmm" height="%gmm" viewBox="0 0 $x $y">\n),
        $x / 100, $y / 100) . join('', @damlalar) . "</svg>\n");
    @damlalar = ();
}

sub dosyaya {
    open my $d, '>:raw', $_[0] or die "$_[0]: $!\n";
    print $d $_[1];
}

# ---------------------------------------------------------------- uçbirim

my %TUŞLAR = ("\e[D" => 1, "\e[C" => 2, "\e[A" => 3, "\e[B" => 4, "\e[15~" => 5, "\e[3~" => 127, "\x7f" => 8, "\r" => 10);
my @BRAILLE = ([1, 8], [2, 16], [4, 32], [64, 128]);        # bir harf 2 × 4 noktadır
my $bakış = 0;                              # 0: bütün sayfa; 1, 2 …: yakından, aşağı doğru
my ($en, $üst, $sol) = (2, 0, 0);           # sayfanın nokta olarak eni, görünen ilk satırı; soldaki boşluk
my ($boyut, $eski_resim, $eski_görünüş, $sıradaki) = ('', '', '', 0);
my ($kes, $kapat);

sub göster {
    chomp($boyut = `stty size`) if $kare % 30 == 1;
    my $görünüş = "$bakış $boyut";
    çiz($görünüş ne $eski_görünüş) if $resim ne $eski_resim || $görünüş ne $eski_görünüş;
    ($eski_resim, $eski_görünüş) = ($resim, $görünüş);
    { no integer; Time::HiRes::sleep(max 0, $sıradaki - Time::HiRes::time()); $sıradaki = Time::HiRes::time() + 1 / 30; }
    tuşlara_bak();
    return $kes || $kapat;                  # yürüt hemen bitsin, "uçbirimde" gereğini yapsın
}

# Sayfayı uçbirime sığdırıp çizer.
sub çiz {
    my ($satır, $sütun) = split ' ', $boyut;
    $en = max 2, min(360, 2 * $sütun, $bakış ? 360 : 4 * $satır * 360 / 512) & -2;
    my $boy = 512 * $en / 360;
    $üst = max(0, min(($bakış - 1) * 2 * $satır, $boy - 4 * $satır)) & -4;
    $sol = ($sütun - $en / 2) / 2;
    my @satırlar = unpack '(b384)512', $resim;              # her satır 0 ve 1'lerden bir yazı
    my @artık = (0) x $en;
    my $çıktı = ($_[0] ? "\e[0m\e[2J" : '') . "\e[38;2;30;28;26;48;2;244;240;230m";
    for (my $v0 = $üst; $v0 < min $boy, $üst + 4 * $satır; $v0 += 4) {
        my @harfler = (0x2800) x ($en / 2);
        for my $v ($v0 .. min($boy, $v0 + 4) - 1) {
            my ($y, $h, $sağa) = ($v * 360 / $en, ($v + 1) * 360 / $en - $v * 360 / $en, 0);
            my @dolular = grep { /1/ } @satırlar[$y .. $y + $h - 1];
            for my $u (0 .. $en - 1) {
                # noktaya düşen mürekkebin payı; yuvarlama artığı sağa ve aşağı devredilir
                my ($x, $g, $dolu) = ($u * 360 / $en, ($u + 1) * 360 / $en - $u * 360 / $en, 0);
                $dolu += substr($_, $x, $g) =~ tr/1// for @dolular;
                no integer;
                my $pay = $dolu / ($g * $h) + $sağa + $artık[$u];
                if ($pay >= 0.5) {
                    $harfler[$u >> 1] |= $BRAILLE[$v & 3][$u & 1];
                    $pay--;
                }
                $sağa = $artık[$u] = $pay / 2;
            }
        }
        $çıktı .= sprintf "\e[%d;%dH%s", ($v0 - $üst) / 4 + 1, $sol + 1, pack 'U*', @harfler;
    }
    print $çıktı;
}

sub tuşlara_bak {
    vec(my $gelen = '', 0, 1) = 1;
    return if !select $gelen, undef, undef, 0;
    sysread STDIN, my $girdi, 4096;
    for my $t (Encode::decode('UTF-8', $girdi) =~ /\e\[[<\d;]*[A-Za-z~]|./gs) {
        if ($t eq "\x11") { $kapat = 1 }
        elsif ($t eq "\x04") { $kes = 1 }
        elsif ($t eq "\e[6~") { $bakış++ }
        elsif ($t eq "\e[5~") { $bakış = max 0, $bakış - 1 }
        elsif ($TUŞLAR{$t}) { bas($TUŞLAR{$t}) }
        elsif ($t =~ /^\e\[<(\d+);(\d+);(\d+)(.)/) {        # fare: düğme; sütun; satır, sonra bastıysa M, kalktıysa m
            my $x = max 0, min 359, (($2 - 1 - $sol) * 2 + 1) * 360 / $en;
            my $y = max 0, min 511, (($3 - 1) * 4 + 2 + $üst) * 360 / $en;
            push @olaylar, ($4 eq 'm' ? 5 : 3 + ($1 >> 5 & 1)) << 24 | $x << 12 | $y if $1 < 64;
        }
        elsif ($t =~ /^\e./) { next }
        elsif ($t =~ /[\x01-\x07\x0b-\x1a]/) { push @olaylar, 7 << 24 | ord($t) + 96 }
        else { bas(ord Encode::encode('cp1254', $t)) }
    }
}

# Uçbirim tuşun kalktığını bildirmez; bir kare sonra kalkmış sayılır.
sub bas { push @olaylar, 1 << 24 | $_[0], 0, 2 << 24 | $_[0] }

# ---------------------------------------------------------------- başlangıç

sub uyum {
    my ($yol, $sınır) = @_;
    aç($yol);
    ($kare, $saklanan) = (0, '');
    yürüt($sınır);
    printf "%s %d %08x %08x %d %d\n", $durdu ? 'durdu' : 'doldu', $sayaç,
        (map { Compress::Raw::Zlib::crc32($_) } $M, pack 'l<*', @R), $pc, $f;
}

sub başsız {
    my ($yol, $çıktı) = @_;
    aç($yol);
    yürüt(1 << 20) while !$durdu;
    # PBM'de en soldaki nokta baytın en yüksek bitidir
    dosyaya($çıktı, "P4\n360 512\n" . join '', unpack '(a45x3)512', pack 'B*', unpack 'b*', $resim);
}

sub uçbirimde {
    my $yol = shift;
    aç($yol);
    ($canlı, $açılış, $dolap) = (1, Time::HiRes::time(), "$yol.dolap");
    if (open my $d, '<:raw', $dolap) { local $/; $saklanan = <$d> // '' }
    chomp(my $eski = `stty -g`);
    system 'stty raw -echo';
    $| = 1;
    print "\e[?1049h\e[?25l\e[?1002;1006hKâğıttaki kaynak derleniyor…";
    while (!$durdu) {
        yürüt(50000);
        tuşlara_bak();
        kes(1) if $kes;
        last if $kapat;
        $kes = 0;
    }
    print "\e[0m\e[?1002;1006l\e[?25h\e[?1049l";
    system "stty $eski";
}

binmode STDOUT, ':utf8';
binmode STDERR, ':raw';
if (@ARGV > 2 && $ARGV[0] eq '--uyum') { shift; uyum(splice @ARGV, 0, 2) while @ARGV }
elsif (@ARGV == 5 && $ARGV[1] eq '--kare' && $ARGV[3] eq '--cikti') { $son_kare = $ARGV[2]; başsız(@ARGV[0, 4]) }
elsif (@ARGV == 1) { uçbirimde(@ARGV) }
else { die "kullanım: perl makine.pl görüntü.img [--kare N --cikti ekran.pbm]\n" }
