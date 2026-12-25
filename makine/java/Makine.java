import static java.nio.charset.StandardCharsets.UTF_8;

import java.io.*;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.nio.file.*;
import java.time.*;
import java.util.*;
import java.util.regex.*;
import java.util.zip.CRC32;

/**
 * Mürekkep makinesi, Java ile. Tarifi belgeler/makine.md dosyasındadır.
 *
 * <pre>
 * java Makine.java ham.img                                uçbirimde çalıştırır
 * java Makine.java ham.img --kare 60 --cikti ekran.pbm    60 kare yürütür, ekranı yazar
 * java Makine.java --uyum sinama.img 4000                 uyum sınaması (testler/uyum/OKU.md)
 * </pre>
 *
 * Uçbirimde Ctrl-Q kapatır, Ctrl-D çalışan işi keser; PgDn yaklaşıp aşağı iner, PgUp geri çıkar.
 */
public class Makine {

    // ------------------------------------------------------------ makine

    static final int BELLEK = 1 << 23, SONU = BELLEK - 1;

    final byte[] M = new byte[BELLEK];
    final ByteBuffer W = ByteBuffer.wrap(M).order(ByteOrder.LITTLE_ENDIAN);    // aynı bellek, sözcük okumak için
    final int[] R = new int[65536];                                           // yazmaçlar
    final int[] yığın = new int[2 * 4097];
    int derinlik, pc, f;
    long sayaç;
    boolean durdu;
    final Sessiz aygıtlar;

    Makine(String görüntü, Sessiz aygıtlar) throws IOException {
        W.put(0, Files.readAllBytes(Path.of(görüntü)));
        this.aygıtlar = aygıtlar;
    }

    /** 4 adresinde yazılı işe geçer; orada 0 yazıyorsa makine durur. */
    void kes(int neden) {
        durdu = W.getInt(4) == 0;
        if (durdu) return;
        derinlik = f = 0;
        pc = (W.getInt(4) & 65535) * 4;
        R[0] = neden;
    }

    /** En çok "sınır" komut yürütür. */
    void yürüt(long sınır) {
        for (; sınır > 0 && !durdu; sınır--) {
            int k = W.getInt(pc);
            pc = pc + 4 & SONU;
            sayaç++;
            int a = f + (k >> 8 & 255), b = f + (k >> 16 & 255), c = k >>> 24, n = k >> 16;
            int x = R[b], y = (k & 128) != 0 ? k >> 24 : R[f + c];
            switch (k & 31) {
                case 0 -> {                                                                 // AYGIT
                    if (c == 0) durdu = true;
                    else R[a] = aygıtlar.yanıtla(this, c, x, R[b + 1], R[b + 2]);
                }
                case 1 -> R[a] = n;                                                         // AL
                case 2 -> { R[a] = W.getInt(pc); pc = pc + 4 & SONU; }                      // UZUN
                case 3 -> R[a] = x + y;                                                     // TOPLA
                case 4 -> R[a] = x - y;                                                     // ÇIKAR
                case 5 -> R[a] = x * y;                                                     // ÇARP
                case 6 -> R[a] = y == 0 ? 0 : x / y;                                        // BÖL
                case 7 -> R[a] = y == 0 ? 0 : x % y;                                        // KALAN
                case 8 -> R[a] = (int) ((long) x * y >> 16);                                // KESİR
                case 9 -> R[a] = x & y;                                                     // VE
                case 10 -> R[a] = x | y;                                                    // VEYA
                case 11 -> R[a] = x ^ y;                                                    // AYRI
                case 12 -> R[a] = x << y;                                                   // SOLA
                case 13 -> R[a] = x >> y;                                                   // SAĞA
                case 14 -> R[a] = x >>> y;                                                  // İNDİR
                case 15 -> R[a] = x == y ? 1 : 0;                                           // EŞİT
                case 16 -> R[a] = x < y ? 1 : 0;                                            // KÜÇÜK
                case 17 -> R[a] = x <= y ? 1 : 0;                                           // ENÇOK
                case 18 -> R[a] = M[x + y & SONU] & 255;                                    // OKU
                case 19 -> M[x + y & SONU] = (byte) R[a];                                   // YAZ
                case 20 -> R[a] = W.getInt(x + 4 * y & SONU - 3);                           // OKU4
                case 21 -> W.putInt(x + 4 * y & SONU - 3, R[a]);                            // YAZ4
                case 22 -> R[a] = W.getInt((k >>> 16) * 4);                                 // GENELDEN
                case 23 -> W.putInt((k >>> 16) * 4, R[a]);                                  // GENELE
                case 24 -> pc = pc + 4 * n & SONU;                                          // GİT
                case 25 -> { if (R[a] == 0) pc = pc + 4 * n & SONU; }                       // SIFIRSA
                case 26 -> { if (R[a] != 0) pc = pc + 4 * n & SONU; }                       // DOLUYSA
                case 27, 28 -> {                                                            // ÇAĞIR, ÇAĞIRT
                    yığın[2 * derinlik] = pc;
                    yığın[2 * derinlik++ + 1] = f;
                    pc = ((k & 31) == 27 ? k >>> 16 : x & 65535) * 4;
                    f = a;
                    if (derinlik > 4096 || f > 65024) kes(2);
                }
                case 29 -> {                                                                // DÖN
                    R[f] = y;
                    if (derinlik == 0) durdu = true;
                    else {
                        pc = yığın[2 * --derinlik];
                        f = yığın[2 * derinlik + 1];
                    }
                }
                case 30 -> {                                                                // KOPYALA
                    int hedef = R[a] & SONU, kaynak = x & SONU;
                    int boy = Math.min(R[f + c], BELLEK - Math.max(hedef, kaynak));
                    if (boy > 0) System.arraycopy(M, kaynak, M, hedef, boy);
                }
                case 31 -> {                                                                // DOLDUR
                    int hedef = R[a] & SONU, boy = Math.min(R[f + c], BELLEK - hedef);
                    if (boy > 0) Arrays.fill(M, hedef, hedef + boy, (byte) x);
                }
            }
        }
    }

    // ------------------------------------------------------------ aygıtlar

    // Java her sınıfa bir dosya ayırdığından, sınıf adları Türkçeye özgü harf içermeyen sözcüklerdir.

    /** Ekransız çalışmanın aygıtları: olay yoktur, her kare 20 milisaniye sürer. */
    static class Sessiz {
        int kare, sonKare;
        byte[] resim = {}, saklanan = {};

        int yanıtla(Makine m, int no, int s0, int s1, int s2) {
            int yer = s0 & SONU, boy = Math.max(0, Math.min(s1, BELLEK - yer));
            switch (no) {
                case 1 -> {
                    resim = Arrays.copyOf(Arrays.copyOfRange(m.M, yer, Math.min(BELLEK, yer + 512 * 48)), 512 * 48);
                    kare++;
                    m.durdu = göster();
                    return saat(0);
                }
                case 2 -> { return saat(s0); }
                case 3 -> { return olay(); }
                case 5 -> damla(s0, s1, s2);
                case 7 -> { if (boy > 0) sakla(Arrays.copyOfRange(m.M, yer, yer + boy)); }
                case 8 -> {
                    boy = Math.min(boy, saklanan.length);
                    System.arraycopy(saklanan, 0, m.M, yer, boy);
                    return boy;
                }
                case 9 -> { return 512; }
                case 10 -> System.err.write(s0);
            }
            return 0;
        }

        boolean göster() { return kare == sonKare; }                          // true: makine dursun
        int olay() { return 0; }
        void damla(int x, int y, int çap) {}
        void sakla(byte[] veri) { saklanan = veri; }
        int saat(int soru) {
            return switch (soru) { case 0 -> 20 * kare; case 1 -> 19659; case 2 -> 43200000 + 20 * kare; default -> 0; };
        }
    }

    // ------------------------------------------------------------ uçbirim

    /** Ekranı Braille harfleriyle çizer; tuşları ve fareyi olaya, basılan kâğıdı SVG'ye çevirir. */
    static class Terminal extends Sessiz {
        static final PrintStream ÇIKTI = new PrintStream(new FileOutputStream(FileDescriptor.out), false, UTF_8);
        static final int[][] BRAILLE = {{1, 8}, {2, 16}, {4, 32}, {64, 128}};    // bir harf 2 × 4 noktadır
        static final Pattern TUŞ = Pattern.compile("\u001b\\[[<\\d;]*[A-Za-z~]|[\\s\\S]");
        static final Pattern FARE = Pattern.compile("\u001b\\[<(\\d{1,4});(\\d{1,4});(\\d{1,4})([Mm])");
        static final Map<String, Integer> ÖZEL = Map.of("\u001b[D", 1, "\u001b[C", 2, "\u001b[A", 3, "\u001b[B", 4,
                "\u001b[15~", 5, "\u001b[3~", 127, "\u007f", 8, "\r", 10);

        final Path dolap;                               // SAKLA'nın dosyası
        final long açılış = System.nanoTime();
        final Deque<Integer> olaylar = new ArrayDeque<>();
        final StringBuilder damlalar = new StringBuilder();
        int bakış;                                      // 0: bütün sayfa; 1, 2 …: yakından, aşağı doğru
        int satır, sütun;                               // uçbirimin boyu, eni
        int en = 2, üst, sol;                           // sayfanın nokta olarak eni, görünen ilk satırı; soldaki boşluk
        List<Integer> eskiGörünüş;
        byte[] eskiResim;
        long sıradaki;
        boolean kes, kapat;

        Terminal(String yol) throws IOException {
            dolap = Path.of(yol + ".dolap");
            if (Files.exists(dolap)) saklanan = Files.readAllBytes(dolap);
        }

        static String stty(String... istek) {
            try {
                var komut = new ArrayList<>(List.of("stty"));
                komut.addAll(List.of(istek));
                var iş = new ProcessBuilder(komut).redirectInput(ProcessBuilder.Redirect.INHERIT).start();
                return new String(iş.getInputStream().readAllBytes(), UTF_8).trim();
            } catch (IOException e) { throw new UncheckedIOException(e); }
        }

        @Override boolean göster() {
            if (kare % 30 == 1) {
                String[] boyut = stty("size").split(" ");
                if (boyut.length == 2) {
                    satır = Integer.parseInt(boyut[0]);
                    sütun = Integer.parseInt(boyut[1]);
                }
            }
            var görünüş = List.of(bakış, satır, sütun);
            boolean yeni = !görünüş.equals(eskiGörünüş);
            if (yeni || !Arrays.equals(resim, eskiResim)) çiz(yeni);
            eskiGörünüş = görünüş;
            eskiResim = resim;
            try { Thread.sleep(Math.max(0, sıradaki - System.currentTimeMillis())); } catch (InterruptedException e) { kapat = true; }
            sıradaki = System.currentTimeMillis() + 33;
            tuşlaraBak();
            return kes || kapat;                        // yürüt hemen bitsin, "uçbirimde" gereğini yapsın
        }

        @Override int saat(int soru) {
            return switch (soru) {
                case 0 -> (int) ((System.nanoTime() - açılış) / 1000000);
                case 1 -> (int) LocalDate.now().toEpochDay();
                case 2 -> (int) (LocalTime.now().toNanoOfDay() / 1000000);
                default -> 0;
            };
        }

        @Override int olay() { return olaylar.isEmpty() ? 0 : olaylar.remove(); }

        @Override void sakla(byte[] veri) {
            saklanan = veri;
            yaz(dolap, veri);
        }

        /** Matbaanın damlaları birikir; kâğıt çıkınca hepsi bir SVG dosyası olur. */
        @Override void damla(int x, int y, int çap) {
            if (çap != 0) {
                damlalar.append("<circle cx=\"" + x + "\" cy=\"" + y + "\" r=\"" + Math.abs(çap) / 2.0 + "\""
                        + (çap < 0 ? " fill=\"#fff\"" : "") + "/>\n");
                return;
            }
            yaz(Path.of(dolap + "-" + Instant.now().getEpochSecond() + ".svg"), """
                    <svg xmlns="http://www.w3.org/2000/svg" width="%smm" height="%smm" viewBox="0 0 %d %d">
                    %s</svg>
                    """.formatted(x / 100.0, y / 100.0, x, y, damlalar).getBytes(UTF_8));
            damlalar.setLength(0);
        }

        static void yaz(Path yol, byte[] veri) {
            try { Files.write(yol, veri); } catch (IOException e) { System.err.println(e); }
        }

        /** Sayfayı uçbirime sığdırıp çizer. */
        void çiz(boolean temizle) {
            en = Math.max(2, Math.min(360, Math.min(2 * sütun, bakış > 0 ? 360 : 4 * satır * 360 / 512)) & -2);
            int boy = 512 * en / 360;
            üst = Math.max(0, Math.min((bakış - 1) * 2 * satır, boy - 4 * satır)) & -4;
            sol = (sütun - en / 2) / 2;
            var artık = new double[en];
            var çıktı = new StringBuilder(temizle ? "\u001b[0m\u001b[2J" : "").append("\u001b[38;2;30;28;26;48;2;244;240;230m");
            for (int v0 = üst; v0 < Math.min(boy, üst + 4 * satır); v0 += 4) {
                var harfler = new char[en / 2];
                Arrays.fill(harfler, '\u2800');
                for (int v = v0; v < Math.min(boy, v0 + 4); v++) {
                    double sağa = 0;
                    for (int u = 0; u < en; u++) {
                        // noktaya düşen mürekkebin payı; yuvarlama artığı sağa ve aşağı devredilir
                        int dolu = 0, alan = 0;
                        for (int y = v * 360 / en; y < (v + 1) * 360 / en; y++)
                            for (int x = u * 360 / en; x < (u + 1) * 360 / en; x++, alan++) dolu += resim[y * 48 + x / 8] >> (x & 7) & 1;
                        double pay = (double) dolu / alan + sağa + artık[u];
                        if (pay >= 0.5) {
                            harfler[u / 2] |= BRAILLE[v & 3][u & 1];
                            pay--;
                        }
                        sağa = artık[u] = pay / 2;
                    }
                }
                çıktı.append("\u001b[%d;%dH".formatted((v0 - üst) / 4 + 1, sol + 1)).append(harfler);
            }
            ÇIKTI.print(çıktı);
            ÇIKTI.flush();
        }

        void tuşlaraBak() {
            String girdi;
            try { girdi = new String(System.in.readNBytes(System.in.available()), UTF_8); } catch (IOException e) { return; }
            for (var bulunan : (Iterable<MatchResult>) TUŞ.matcher(girdi).results()::iterator) {
                String t = bulunan.group();
                char ilk = t.charAt(0);
                switch (t) {
                    case "\u0011" -> kapat = true;
                    case "\u0004" -> kes = true;
                    case "\u001b[6~" -> bakış++;
                    case "\u001b[5~" -> bakış = Math.max(0, bakış - 1);
                    default -> {
                        var p = FARE.matcher(t);
                        if (p.matches()) fare(p);
                        else if (ÖZEL.containsKey(t)) bas(ÖZEL.get(t));
                        else if (t.length() > 1) {}
                        else if (ilk < 27 && "\b\t\n".indexOf(ilk) < 0) olaylar.add(7 << 24 | ilk + 96);
                        else {      // Windows-1254'te Türkçenin altı harfi dışında ilk 256 kod aynıdır
                            int i = "ĞİŞğış".indexOf(ilk);
                            bas(i >= 0 ? "ÐÝÞðýþ".charAt(i) : ilk < 256 ? ilk : '?');
                        }
                    }
                }
            }
        }

        /** Uçbirim tuşun kalktığını bildirmez; bir kare sonra kalkmış sayılır. */
        void bas(int harf) { olaylar.addAll(List.of(1 << 24 | harf, 0, 2 << 24 | harf)); }

        /** Farenin yazısı: düğme; sütun; satır, sonra bastıysa M, kalktıysa m. */
        void fare(Matcher p) {
            int düğme = Integer.parseInt(p.group(1));
            int x = ((Integer.parseInt(p.group(2)) - 1 - sol) * 2 + 1) * 360 / en;
            int y = ((Integer.parseInt(p.group(3)) - 1) * 4 + 2 + üst) * 360 / en;
            int tür = p.group(4).equals("m") ? 5 : 3 + (düğme >> 5 & 1);
            if (düğme < 64) olaylar.add(tür << 24 | Math.max(0, Math.min(x, 359)) << 12 | Math.max(0, Math.min(y, 511)));
        }
    }

    // ------------------------------------------------------------ başlangıç

    static String crc32(byte[] veri) {
        var c = new CRC32();
        c.update(veri);
        return "%08x".formatted(c.getValue());
    }

    static void uyum(String yol, long sınır) throws IOException {
        var m = new Makine(yol, new Sessiz());
        m.yürüt(sınır);
        var yazmaçlar = ByteBuffer.allocate(4 * 65536).order(ByteOrder.LITTLE_ENDIAN);
        yazmaçlar.asIntBuffer().put(m.R);
        System.out.println(String.join(" ", m.durdu ? "durdu" : "doldu", "" + m.sayaç,
                crc32(m.M), crc32(yazmaçlar.array()), "" + m.pc, "" + m.f));
    }

    static void başsız(String yol, int kare, String çıktı) throws IOException {
        var m = new Makine(yol, new Sessiz());
        m.aygıtlar.sonKare = kare;
        while (!m.durdu) m.yürüt(1 << 20);
        try (var d = new BufferedOutputStream(new FileOutputStream(çıktı))) {
            d.write("P4\n360 512\n".getBytes());
            for (int i = 0; i < 512 * 48; i++)
                if (i % 48 < 45) d.write(Integer.reverse(m.aygıtlar.resim[i]) >>> 24);     // en soldaki nokta en yüksek bittir
        }
    }

    static void uçbirimde(String yol) throws IOException {
        var u = new Terminal(yol);
        var m = new Makine(yol, u);
        String eski = Terminal.stty("-g");
        Terminal.stty("raw", "-echo");
        Terminal.ÇIKTI.print("\u001b[?1049h\u001b[?25l\u001b[?1002;1006h");
        while (!m.durdu) {
            m.yürüt(1000000);
            u.tuşlaraBak();
            if (u.kes) m.kes(1);
            if (u.kapat) break;
            u.kes = false;
        }
        Terminal.ÇIKTI.print("\u001b[0m\u001b[?1002;1006l\u001b[?25h\u001b[?1049l");
        Terminal.ÇIKTI.flush();
        Terminal.stty(eski);
    }

    public static void main(String[] d) throws IOException {
        if (d.length > 2 && d[0].equals("--uyum")) {
            for (int i = 1; i + 1 < d.length; i += 2) uyum(d[i], Long.parseLong(d[i + 1]));
        } else if (d.length == 5 && d[1].equals("--kare") && d[3].equals("--cikti")) {
            başsız(d[0], Integer.parseInt(d[2]), d[4]);
        } else if (d.length == 1) {
            uçbirimde(d[0]);
        } else System.err.println("kullanım: java Makine.java görüntü.img [--kare N --cikti ekran.pbm]");
    }
}
