#!/usr/bin/env ruby
# Mürekkep makinesi, Ruby ile. Tarifi belgeler/makine.md dosyasındadır.
#
#     ruby --yjit makine.rb ham.img                                uçbirimde çalıştırır
#     ruby --yjit makine.rb ham.img --kare 60 --cikti ekran.pbm    60 kare yürütür, ekranı yazar
#     ruby --yjit makine.rb --uyum sinama.img 4000                 uyum sınaması (testler/uyum/OKU.md)
#
# Uçbirimde Ctrl-Q kapatır, Ctrl-D çalışan işi keser; PgDn yaklaşıp aşağı iner, PgUp geri çıkar.
require "io/console"
require "zlib"

# ---------------------------------------------------------------- makine

BELLEK = 1 << 23
SONU = BELLEK - 1

# Taşan bitleri atar; geriye işaretli 32 bitlik sayı kalır.
def kırp(v) = (v + 0x80000000 & 0xFFFFFFFF) - 0x80000000

class Makine
  attr_accessor :durdu
  attr_reader :aygıtlar

  def initialize(görüntü, aygıtlar)
    @w = Array.new(BELLEK / 4, 0)               # bellek, işaretli sözcükler olarak
    @r = Array.new(65536, 0)                    # yazmaçlar
    @yığın = []
    @pc = @f = @sayaç = 0                       # pc bayt değil sözcük sayar
    @durdu = false
    @aygıtlar = aygıtlar
    yaz(0, görüntü)
  end

  # Bellekten bir parçayı dizgi olarak alır; bir dizgiyi belleğe koyar.
  def oku(yer, boy) = boy > 0 ? @w[yer >> 2..yer + boy - 1 >> 2].pack("l<*").byteslice(yer & 3, boy) : "".b

  def yaz(yer, veri)
    return if veri.empty?
    aralık = yer >> 2..yer + veri.bytesize - 1 >> 2
    parça = @w[aralık].pack("l<*")
    parça[yer & 3, veri.bytesize] = veri.b
    @w[aralık] = parça.unpack("l<*")
  end

  # 4 adresinde yazılı işe geçer; orada 0 yazıyorsa makine durur.
  def kes(neden)
    @durdu = @w[1] == 0
    return if @durdu
    @yığın.clear
    @pc, @f, @r[0] = @w[1] & 65535, 0, neden
  end

  # En çok n komut yürütür.
  def yürüt(n)
    w, r, yığın, pc, f, kalan = @w, @r, @yığın, @pc, @f, n
    while kalan > 0
      kalan -= 1
      k = w[pc]
      pc = pc + 1 & 0x1FFFFF
      a = f + (k >> 8 & 255)
      x = r[f + (k >> 16 & 255)]
      y = k & 128 != 0 ? k >> 24 : r[f + (k >> 24 & 255)]
      case k & 31
      when 0                                                              # AYGIT
        b, no = f + (k >> 16 & 255), k >> 24 & 255
        if no == 0 then @durdu = true
        else r[a] = kırp(@aygıtlar.yanıtla(self, no, x, r[b + 1], r[b + 2]))
        end
        break if @durdu
      when 1 then r[a] = k >> 16                                          # AL
      when 2 then r[a] = w[pc]; pc = pc + 1 & 0x1FFFFF                    # UZUN
      when 3 then r[a] = kırp(x + y)                                      # TOPLA
      when 4 then r[a] = kırp(x - y)                                      # ÇIKAR
      when 5 then r[a] = kırp(x * y)                                      # ÇARP
      when 6 then r[a] = y == 0 ? 0 : kırp((x - x.remainder(y)) / y)      # BÖL
      when 7 then r[a] = y == 0 ? 0 : x.remainder(y)                      # KALAN
      when 8 then r[a] = kırp(x * y >> 16)                                # KESİR
      when 9 then r[a] = x & y                                            # VE
      when 10 then r[a] = x | y                                           # VEYA
      when 11 then r[a] = x ^ y                                           # AYRI
      when 12 then r[a] = kırp(x << (y & 31))                             # SOLA
      when 13 then r[a] = x >> (y & 31)                                   # SAĞA
      when 14 then r[a] = kırp((x & 0xFFFFFFFF) >> (y & 31))              # İNDİR
      when 15 then r[a] = x == y ? 1 : 0                                  # EŞİT
      when 16 then r[a] = x < y ? 1 : 0                                   # KÜÇÜK
      when 17 then r[a] = x <= y ? 1 : 0                                  # ENÇOK
      when 18 then r[a] = w[(x + y & SONU) >> 2] >> 8 * (x + y & 3) & 255 # OKU
      when 19                                                             # YAZ
        yer, sola = (x + y & SONU) >> 2, 8 * (x + y & 3)
        w[yer] = kırp(w[yer] & ~(255 << sola) | (r[a] & 255) << sola)
      when 20 then r[a] = w[(x + 4 * y & SONU) >> 2]                      # OKU4
      when 21 then w[(x + 4 * y & SONU) >> 2] = r[a]                      # YAZ4
      when 22 then r[a] = w[k >> 16 & 65535]                              # GENELDEN
      when 23 then w[k >> 16 & 65535] = r[a]                              # GENELE
      when 24 then pc = pc + (k >> 16) & 0x1FFFFF                         # GİT
      when 25 then pc = pc + (k >> 16) & 0x1FFFFF if r[a] == 0            # SIFIRSA
      when 26 then pc = pc + (k >> 16) & 0x1FFFFF if r[a] != 0            # DOLUYSA
      when 27, 28                                                         # ÇAĞIR, ÇAĞIRT
        yığın.push(pc, f)
        pc, f = (k & 31 == 27 ? k >> 16 : x) & 65535, a
        if yığın.size > 2 * 4096 || f > 65024
          @pc, @f = pc, f
          kes(2)
          pc, f = @pc, @f
          break if @durdu
        end
      when 29                                                             # DÖN
        r[f] = y
        break @durdu = true if yığın.empty?
        pc, f = yığın.pop(2)
      when 30                                                             # KOPYALA
        hedef, kaynak = r[a] & SONU, x & SONU
        yaz(hedef, oku(kaynak, [r[f + (k >> 24 & 255)], BELLEK - hedef, BELLEK - kaynak].min))
      when 31                                                             # DOLDUR
        hedef = r[a] & SONU
        yaz(hedef, (x & 255).chr * [0, [r[f + (k >> 24 & 255)], BELLEK - hedef].min].max)
      end
    end
    @pc, @f, @sayaç = pc, f, @sayaç + n - kalan
  end

  def künye
    crc = [@w, @r].map { format("%08x", Zlib.crc32(_1.pack("l<*"))) }
    [@durdu ? "durdu" : "doldu", @sayaç, *crc, @pc * 4, @f].join(" ")
  end
end

# ---------------------------------------------------------------- aygıtlar

# Ekransız çalışmanın aygıtları: olay yoktur, her kare 20 milisaniye sürer.
class Başsız
  attr_reader :resim

  def initialize(son_kare = nil)
    @son_kare, @kare, @saklanan = son_kare, 0, "".b
  end

  def yanıtla(m, no, s0, s1, s2)
    yer = s0 & SONU
    boy = [0, [s1, BELLEK - yer].min].max
    case no
    when 1
      @kare += 1
      @resim = m.oku(yer, [512 * 48, BELLEK - yer].min).ljust(512 * 48, "\0")
      m.durdu = göster
      return saat[0]
    when 2 then return s0.between?(0, 2) ? saat[s0] : 0
    when 3 then return olay
    when 5 then damla(s0, s1, s2)
    when 7 then sakla(m.oku(yer, boy)) if boy > 0
    when 8
      konan = @saklanan.byteslice(0, boy)
      m.yaz(yer, konan)
      return konan.bytesize
    when 9 then return 512
    when 10 then $stderr.print((s0 & 255).chr)
    end
    0
  end

  def göster = @kare == @son_kare               # true: makine dursun
  def saat = [20 * @kare, 19659, 43200000 + 20 * @kare]
  def olay = 0
  def damla(x, y, çap) = nil
  def sakla(veri) = @saklanan = veri
end

# ---------------------------------------------------------------- uçbirim

# Ekranı Braille harfleriyle çizer; tuşları ve fareyi olaya, basılan kâğıdı SVG'ye çevirir.
class Uçbirim < Başsız
  TUŞLAR = { "\e[D" => 1, "\e[C" => 2, "\e[A" => 3, "\e[B" => 4, "\e[15~" => 5, "\e[3~" => 127, "\x7f" => 8, "\r" => 10 }
  BRAILLE = [[1, 8], [2, 16], [4, 32], [64, 128]]       # bir harf 2 × 4 noktadır
  attr_accessor :kes
  attr_reader :kapat

  def initialize(dolap)
    super()
    @dolap = dolap                              # SAKLA'nın dosyası
    @saklanan = File.binread(dolap) if File.exist?(dolap)
    @açılış = @sıra = şimdi
    @olaylar, @damlalar = [], []
    @bakış = 0                                  # 0: bütün sayfa; 1, 2 …: yakından, aşağı doğru
  end

  def şimdi = Process.clock_gettime(Process::CLOCK_MONOTONIC)

  def göster
    boyut = $stdout.winsize
    çiz(*boyut) if [@resim, @bakış, boyut] != @eski
    @eski = [@resim, @bakış, boyut]
    sleep([0, @sıra - şimdi].max)
    @sıra = şimdi + 1 / 30r
    tuşlara_bak
    @kes || @kapat                              # yürüt hemen bitsin, "uçbirimde" gereğini yapsın
  end

  def saat
    yerel = Time.now.then { ((_1.to_r + _1.utc_offset) * 1000).to_i }
    [((şimdi - @açılış) * 1000).to_i, *yerel.divmod(86400000)]
  end

  def olay = @olaylar.shift || 0

  def damla(x, y, çap)
    if çap != 0
      @damlalar << %(<circle cx="#{x}" cy="#{y}" r="#{çap.abs / 2.0}"#{' fill="#fff"' if çap < 0}/>\n)
    else
      File.write("#{@dolap}-#{Time.now.to_i}.svg", <<~SVG)
        <svg xmlns="http://www.w3.org/2000/svg" width="#{x / 100.0}mm" height="#{y / 100.0}mm" viewBox="0 0 #{x} #{y}">
        #{@damlalar.join}</svg>
      SVG
      @damlalar.clear
    end
  end

  def sakla(veri) = File.binwrite(@dolap, @saklanan = veri)

  def çiz(satır, sütun)
    @en = [360, 2 * sütun, @bakış > 0 ? 360 : 4 * satır * 360 / 512].min & -2
    boy = 512 * @en / 360
    @üst = [0, [(@bakış - 1) * 2 * satır, boy - 4 * satır].min].max & -4
    @sol = (sütun - @en / 2) / 2
    satırlar = @resim.unpack("b384" * 512)      # her satır 0 ve 1'lerden bir yazı
    artık = [0.0] * @en
    çıktı = [@eski&.drop(1) == [@bakış, [satır, sütun]] ? "" : "\e[0m\e[2J", "\e[38;2;30;28;26;48;2;244;240;230m"]
    (@üst...[boy, @üst + 4 * satır].min).step(4) do |v0|
      harfler = [0x2800] * (@en / 2)
      (v0...[boy, v0 + 4].min).each do |v|
        altındaki, sağa = satırlar[v * 360 / @en...(v + 1) * 360 / @en], 0.0
        @en.times do |u|
          # noktaya düşen mürekkebin payı; yuvarlama artığı sağa ve aşağı devredilir
          aralık = u * 360 / @en...(u + 1) * 360 / @en
          pay = altındaki.sum { _1[aralık].count("1") }.fdiv(aralık.size * altındaki.size) + sağa + artık[u]
          if pay >= 0.5
            harfler[u / 2] |= BRAILLE[v % 4][u % 2]
            pay -= 1
          end
          sağa = artık[u] = pay / 2
        end
      end
      çıktı << "\e[#{(v0 - @üst) / 4 + 1};#{@sol + 1}H" << harfler.pack("U*")
    end
    $stdout.print(*çıktı)
    $stdout.flush
  end

  def tuşlara_bak
    girdi = $stdin.read_nonblock(4096, exception: false)
    return unless girdi.is_a?(String)
    girdi.force_encoding("UTF-8").scrub("").scan(/\e\[[<\d;]*[A-Za-z~]|./m) do |t|
      case t
      when "\x11" then @kapat = true
      when "\x04" then @kes = true
      when "\e[6~" then @bakış += 1
      when "\e[5~" then @bakış = [0, @bakış - 1].max
      when *TUŞLAR.keys then bas(TUŞLAR[t])
      when /\e\[<(\d+);(\d+);(\d+)(.)/          # fare: düğme; sütun; satır, sonra bastıysa M, kalktıysa m
        x = ((($2.to_i - 1 - @sol) * 2 + 1) * 360 / @en).clamp(0, 359)
        y = ((($3.to_i - 1) * 4 + 2 + @üst) * 360 / @en).clamp(0, 511)
        tür = $4 == "m" ? 5 : 3 + $1.to_i[5]
        @olaylar << (tür << 24 | x << 12 | y) if $1.to_i < 64
      when /\e./ then nil
      when "\x01".."\x07", "\x0b".."\x1a" then @olaylar << (7 << 24 | t.ord + 96)
      else bas(t.encode("Windows-1254", undef: :replace).getbyte(0))
      end
    end
  end

  # Uçbirim tuşun kalktığını bildirmez; bir kare sonra kalkmış sayılır.
  def bas(harf) = @olaylar.push(1 << 24 | harf, 0, 2 << 24 | harf)
end

# ---------------------------------------------------------------- başlangıç

def uyum(yol, sınır)
  m = Makine.new(File.binread(yol), Başsız.new)
  m.yürüt(sınır)
  puts m.künye
end

def başsız(yol, kare, çıktı)
  m = Makine.new(File.binread(yol), Başsız.new(kare))
  m.yürüt(1 << 20) until m.durdu
  # PBM'de en soldaki nokta baytın en yüksek bitidir
  File.binwrite(çıktı, "P4\n360 512\n" + [m.aygıtlar.resim.unpack1("b*")].pack("B*").unpack("a45x3" * 512).join)
end

def uçbirimde(yol)
  u = Uçbirim.new("#{yol}.dolap")
  m = Makine.new(File.binread(yol), u)
  print "\e[?1049h\e[?25l\e[?1002;1006hKâğıttaki kaynak derleniyor…"
  $stdin.raw do
    until m.durdu
      m.yürüt(50000)
      u.tuşlara_bak
      m.kes(1) if u.kes
      break if u.kapat
      u.kes = false
    end
  end
ensure
  print "\e[0m\e[?1002;1006l\e[?25h\e[?1049l"
end

case ARGV
in ["--uyum", *çiftler] then çiftler.each_slice(2) { |yol, sınır| uyum(yol, sınır.to_i) }
in [yol, "--kare", kare, "--cikti", çıktı] then başsız(yol, kare.to_i, çıktı)
in [yol] then uçbirimde(yol)
else abort "kullanım: ruby makine.rb görüntü.img [--kare N --cikti ekran.pbm]"
end
