// Mürekkep makinesi, C# ile. Tarifi belgeler/makine.md dosyasındadır.
//
//     dotnet build -c Release -o derli Makine.csproj
//     derli/Makine ham.img                                uçbirimde çalıştırır
//     derli/Makine ham.img --kare 60 --cikti ekran.pbm    60 kare yürütür, ekranı yazar
//     derli/Makine --uyum sinama.img 4000                 uyum sınaması (testler/uyum/OKU.md)
//
// Uçbirimde Ctrl-Q kapatır, Ctrl-D çalışan işi keser; PgDn yaklaşıp aşağı iner, PgUp geri çıkar.
using System.Collections.Concurrent;
using System.Diagnostics;
using System.Runtime.InteropServices;
using System.Text;
using System.Text.RegularExpressions;
using Microsoft.Win32.SafeHandles;

// ---------------------------------------------------------------- makine

class Makine
{
    public const int BELLEK = 1 << 23, SONU = BELLEK - 1, SÖZCÜK = BELLEK / 4 - 1;

    public readonly byte[] M = new byte[BELLEK];
    public readonly int[] R = new int[65536];                                   // yazmaçlar
    readonly Stack<(int pc, int f)> yığın = new();
    public int pc, f;                                                           // pc sözcük sayar
    public long sayaç;
    public bool durdu;
    public readonly Başsız aygıtlar;

    public Makine(string görüntü, Başsız aygıtlar)
    {
        File.ReadAllBytes(görüntü).CopyTo(M, 0);
        this.aygıtlar = aygıtlar;
    }

    /// 4 adresinde yazılı işe geçer; orada 0 yazıyorsa makine durur.
    public void Kes(int neden)
    {
        int iş = BitConverter.ToInt32(M, 4);
        durdu = iş == 0;
        if (durdu) return;
        yığın.Clear();
        (pc, f, R[0]) = (iş & 65535, 0, neden);
    }

    /// En çok "sınır" komut yürütür.
    public void Yürüt(long sınır)
    {
        var W = MemoryMarshal.Cast<byte, int>(M);                               // aynı bellek, sözcük sözcük
        for (; sınır > 0 && !durdu; sınır--)
        {
            int k = W[pc], b = f + (k >> 16 & 255), c = k >>> 24, n = k >> 16;
            pc = pc + 1 & SÖZCÜK;
            sayaç++;
            ref int a = ref R[f + (k >> 8 & 255)];
            int x = R[b], y = (k & 128) != 0 ? k >> 24 : R[f + c];
            switch (k & 31)
            {
                case 0:                                                         // AYGIT
                    if (c == 0) durdu = true;
                    else a = aygıtlar.Yanıtla(this, c, x, R[b + 1], R[b + 2]);
                    break;
                case 1: a = n; break;                                           // AL
                case 2: a = W[pc]; pc = pc + 1 & SÖZCÜK; break;                 // UZUN
                case 3: a = x + y; break;                                       // TOPLA
                case 4: a = x - y; break;                                       // ÇIKAR
                case 5: a = x * y; break;                                       // ÇARP
                case 6: a = y == 0 ? 0 : (int)((long)x / y); break;             // BÖL
                case 7: a = y == 0 ? 0 : (int)((long)x % y); break;             // KALAN
                case 8: a = (int)((long)x * y >> 16); break;                    // KESİR
                case 9: a = x & y; break;                                       // VE
                case 10: a = x | y; break;                                      // VEYA
                case 11: a = x ^ y; break;                                      // AYRI
                case 12: a = x << y; break;                                     // SOLA
                case 13: a = x >> y; break;                                     // SAĞA
                case 14: a = x >>> y; break;                                    // İNDİR
                case 15: a = x == y ? 1 : 0; break;                             // EŞİT
                case 16: a = x < y ? 1 : 0; break;                              // KÜÇÜK
                case 17: a = x <= y ? 1 : 0; break;                             // ENÇOK
                case 18: a = M[x + y & SONU]; break;                            // OKU
                case 19: M[x + y & SONU] = (byte)a; break;                      // YAZ
                case 20: a = W[(x >> 2) + y & SÖZCÜK]; break;                   // OKU4
                case 21: W[(x >> 2) + y & SÖZCÜK] = a; break;                   // YAZ4
                case 22: a = W[k >>> 16]; break;                                // GENELDEN
                case 23: W[k >>> 16] = a; break;                                // GENELE
                case 24: pc = pc + n & SÖZCÜK; break;                           // GİT
                case 25: if (a == 0) pc = pc + n & SÖZCÜK; break;               // SIFIRSA
                case 26: if (a != 0) pc = pc + n & SÖZCÜK; break;               // DOLUYSA
                case 27:                                                        // ÇAĞIR
                case 28:                                                        // ÇAĞIRT
                    yığın.Push((pc, f));
                    pc = (k & 31) == 27 ? k >>> 16 : x & 65535;
                    f += k >> 8 & 255;
                    if (yığın.Count > 4096 || f > 65024) Kes(2);
                    break;
                case 29:                                                        // DÖN
                    R[f] = y;
                    if (yığın.TryPop(out var dönüş)) (pc, f) = dönüş;
                    else durdu = true;
                    break;
                case 30:                                                        // KOPYALA
                    int hedef = a & SONU, kaynak = x & SONU;
                    Array.Copy(M, kaynak, M, hedef, Math.Clamp(R[f + c], 0, BELLEK - Math.Max(hedef, kaynak)));
                    break;
                case 31:                                                        // DOLDUR
                    hedef = a & SONU;
                    M.AsSpan(hedef, Math.Clamp(R[f + c], 0, BELLEK - hedef)).Fill((byte)x);
                    break;
            }
        }
    }
}

// ---------------------------------------------------------------- aygıtlar

/// Ekransız çalışmanın aygıtları: olay yoktur, her kare 20 milisaniye sürer.
class Başsız
{
    public int kare, sonKare;
    public byte[] resim = [], saklanan = [];

    public int Yanıtla(Makine m, int no, int s0, int s1, int s2)
    {
        var kalan = m.M.AsSpan(s0 & Makine.SONU);                               // s₀ adresinden belleğin sonuna
        var bölge = kalan[..Math.Clamp(s1, 0, kalan.Length)];
        switch (no)
        {
            case 1:
                resim = new byte[512 * 48];
                kalan[..Math.Min(kalan.Length, resim.Length)].CopyTo(resim);
                kare++;
                m.durdu = Göster();
                return Saat(0);
            case 2: return Saat(s0);
            case 3: return Olay();
            case 5: Damla(s0, s1, s2); break;
            case 7: if (bölge.Length > 0) Sakla(bölge.ToArray()); break;
            case 8:
                int boy = Math.Min(bölge.Length, saklanan.Length);
                saklanan.AsSpan(0, boy).CopyTo(bölge);
                return boy;
            case 9: return 512;
            case 10: using (var günlük = Console.OpenStandardError()) günlük.WriteByte((byte)s0); break;
        }
        return 0;
    }

    protected virtual bool Göster() => kare == sonKare;                         // true: makine dursun
    protected virtual int Saat(int soru) => soru switch { 0 => 20 * kare, 1 => 19659, 2 => 43200000 + 20 * kare, _ => 0 };
    protected virtual int Olay() => 0;
    protected virtual void Damla(int x, int y, int çap) { }
    protected virtual void Sakla(byte[] veri) => saklanan = veri;
}

// ---------------------------------------------------------------- uçbirim

/// Ekranı Braille harfleriyle çizer; tuşları ve fareyi olaya, basılan kâğıdı SVG'ye çevirir.
class Uçbirim : Başsız
{
    static readonly int[,] BRAILLE = { { 1, 8 }, { 2, 16 }, { 4, 32 }, { 64, 128 } };       // bir harf 2 × 4 noktadır
    static readonly Regex TUŞ = new(@"\x1b\[[<\d;]*[A-Za-z~]|[\s\S]"), FARE = new(@"^\x1b\[<(\d{1,4});(\d{1,4});(\d{1,4})([Mm])$");
    static readonly Dictionary<string, int> ÖZEL = new()
    {
        ["\x1b[D"] = 1, ["\x1b[C"] = 2, ["\x1b[A"] = 3, ["\x1b[B"] = 4, ["\x1b[15~"] = 5, ["\x1b[3~"] = 127, ["\x7f"] = 8, ["\r"] = 10,
    };

    // Console sınıfı uçbirimin ayarlarını kendine göre değiştirir; girdiyle çıktı bu yüzden dosya olarak açılır.
    static readonly FileStream tuşlar = new(new SafeFileHandle(0, false), FileAccess.Read, 1);
    static readonly FileStream çıktı = new(new SafeFileHandle(1, false), FileAccess.Write, 1);

    readonly string dolap;                              // SAKLA'nın dosyası
    readonly Stopwatch açılış = Stopwatch.StartNew();
    readonly ConcurrentQueue<string> girdi = new();
    readonly Queue<int> olaylar = new();
    readonly StringBuilder damlalar = new();
    int bakış;                                          // 0: bütün sayfa; 1, 2 …: yakından, aşağı doğru
    int satır, sütun;                                   // uçbirimin boyu, eni
    int en = 2, üst, sol;                               // sayfanın nokta olarak eni, görünen ilk satırı; soldaki boşluk
    (int, int, int) eskiGörünüş;
    byte[] eskiResim = [];
    long sıradaki;
    public bool kes, kapat;

    public Uçbirim(string dolap)
    {
        this.dolap = dolap;
        if (File.Exists(dolap)) saklanan = File.ReadAllBytes(dolap);
        new Thread(() =>
        {
            var klavye = new StreamReader(tuşlar);
            var harfler = new char[4096];
            for (int n; (n = klavye.Read(harfler)) > 0;) girdi.Enqueue(new string(harfler, 0, n));
        })
        { IsBackground = true }.Start();
    }

    public static void Yaz(string yazı) => çıktı.Write(Encoding.UTF8.GetBytes(yazı));

    public static string Stty(string istek)
    {
        using var iş = Process.Start(new ProcessStartInfo("stty", istek) { RedirectStandardOutput = true })!;
        return iş.StandardOutput.ReadToEnd().Trim();
    }

    protected override bool Göster()
    {
        if (kare % 30 == 1 && Stty("size").Split(' ') is [var b, var e]) (satır, sütun) = (int.Parse(b), int.Parse(e));
        var görünüş = (bakış, satır, sütun);
        if (görünüş != eskiGörünüş || !resim.AsSpan().SequenceEqual(eskiResim)) Çiz(görünüş != eskiGörünüş);
        (eskiGörünüş, eskiResim) = (görünüş, resim);
        Thread.Sleep((int)Math.Max(0, sıradaki - açılış.ElapsedMilliseconds));
        sıradaki = açılış.ElapsedMilliseconds + 33;
        TuşlaraBak();
        return kes || kapat;                            // Yürüt hemen bitsin, "Uçbirimde" gereğini yapsın
    }

    protected override int Saat(int soru) => soru switch
    {
        0 => (int)açılış.ElapsedMilliseconds,
        1 => (int)(DateTime.Now - DateTime.UnixEpoch).TotalDays,
        2 => (int)DateTime.Now.TimeOfDay.TotalMilliseconds,
        _ => 0,
    };

    protected override int Olay() => olaylar.TryDequeue(out int olay) ? olay : 0;

    protected override void Sakla(byte[] veri) => File.WriteAllBytes(dolap, saklanan = veri);

    /// Matbaanın damlaları birikir; kâğıt çıkınca hepsi bir SVG dosyası olur.
    protected override void Damla(int x, int y, int çap)
    {
        if (çap != 0)
        {
            damlalar.Append($"<circle cx=\"{x}\" cy=\"{y}\" r=\"{Math.Abs(çap) / 2.0}\"{(çap < 0 ? " fill=\"#fff\"" : "")}/>\n");
            return;
        }
        File.WriteAllText($"{dolap}-{DateTimeOffset.Now.ToUnixTimeSeconds()}.svg", $"""
            <svg xmlns="http://www.w3.org/2000/svg" width="{x / 100.0}mm" height="{y / 100.0}mm" viewBox="0 0 {x} {y}">
            {damlalar}</svg>

            """);
        damlalar.Clear();
    }

    /// Sayfayı uçbirime sığdırıp çizer.
    void Çiz(bool temizle)
    {
        en = Math.Max(2, Math.Min(360, Math.Min(2 * sütun, bakış > 0 ? 360 : 4 * satır * 360 / 512)) & -2);
        int boy = 512 * en / 360;
        üst = Math.Max(0, Math.Min((bakış - 1) * 2 * satır, boy - 4 * satır)) & -4;
        sol = (sütun - en / 2) / 2;
        var artık = new double[en];
        var yazı = new StringBuilder(temizle ? "\x1b[0m\x1b[2J" : "").Append("\x1b[38;2;30;28;26;48;2;244;240;230m");
        for (int v0 = üst; v0 < Math.Min(boy, üst + 4 * satır); v0 += 4)
        {
            var harfler = Enumerable.Repeat('\u2800', en / 2).ToArray();
            for (int v = v0; v < Math.Min(boy, v0 + 4); v++)
            {
                double sağa = 0;
                for (int u = 0; u < en; u++)
                {
                    // noktaya düşen mürekkebin payı; yuvarlama artığı sağa ve aşağı devredilir
                    int dolu = 0, alan = 0;
                    for (int y = v * 360 / en; y < (v + 1) * 360 / en; y++)
                        for (int x = u * 360 / en; x < (u + 1) * 360 / en; x++, alan++) dolu += resim[y * 48 + x / 8] >> (x & 7) & 1;
                    double pay = (double)dolu / alan + sağa + artık[u];
                    if (pay >= 0.5)
                    {
                        harfler[u / 2] |= (char)BRAILLE[v & 3, u & 1];
                        pay--;
                    }
                    sağa = artık[u] = pay / 2;
                }
            }
            yazı.Append($"\x1b[{(v0 - üst) / 4 + 1};{sol + 1}H").Append(harfler);
        }
        Yaz(yazı.ToString());
    }

    public void TuşlaraBak()
    {
        if (!girdi.TryDequeue(out var yeni)) return;
        foreach (var t in TUŞ.Matches(yeni).Select(b => b.Value))
        {
            char ilk = t[0];
            if (t == "\x11") kapat = true;
            else if (t == "\x04") kes = true;
            else if (t == "\x1b[6~") bakış++;
            else if (t == "\x1b[5~") bakış = Math.Max(0, bakış - 1);
            else if (ÖZEL.TryGetValue(t, out int özel)) Bas(özel);
            else if (t.Length > 1) Fare(FARE.Match(t));
            else if (ilk < 27 && !"\b\t\n".Contains(ilk)) olaylar.Enqueue(7 << 24 | ilk + 96);
            else
            {
                int i = "ĞİŞğış".IndexOf(ilk);          // Windows-1254'te bu altısı dışında ilk 256 kod aynıdır
                Bas(i >= 0 ? "ÐÝÞðýþ"[i] : ilk < 256 ? ilk : '?');
            }
        }
    }

    /// Uçbirim tuşun kalktığını bildirmez; bir kare sonra kalkmış sayılır.
    void Bas(int harf)
    {
        foreach (int olay in new[] { 1 << 24 | harf, 0, 2 << 24 | harf }) olaylar.Enqueue(olay);
    }

    /// Farenin yazısı: düğme; sütun; satır, sonra bastıysa M, kalktıysa m.
    void Fare(Match p)
    {
        if (!p.Success || int.Parse(p.Groups[1].Value) is var düğme && düğme > 63) return;
        int x = ((int.Parse(p.Groups[2].Value) - 1 - sol) * 2 + 1) * 360 / en;
        int y = ((int.Parse(p.Groups[3].Value) - 1) * 4 + 2 + üst) * 360 / en;
        int tür = p.Groups[4].Value == "m" ? 5 : 3 + (düğme >> 5 & 1);
        olaylar.Enqueue(tür << 24 | Math.Clamp(x, 0, 359) << 12 | Math.Clamp(y, 0, 511));
    }
}

// ---------------------------------------------------------------- başlangıç

static class Başlangıç
{
    static uint Crc32(ReadOnlySpan<byte> veri)
    {
        var tablo = new uint[256];
        for (uint i = 0; i < 256; i++)
        {
            tablo[i] = i;
            for (int j = 0; j < 8; j++) tablo[i] = tablo[i] >> 1 ^ ((tablo[i] & 1) != 0 ? 0xEDB88320 : 0);
        }
        uint c = ~0u;
        foreach (byte b in veri) c = tablo[(byte)(c ^ b)] ^ c >> 8;
        return ~c;
    }

    static void Uyum(string yol, long sınır)
    {
        var m = new Makine(yol, new Başsız());
        m.Yürüt(sınır);
        uint bellek = Crc32(m.M), yazmaç = Crc32(MemoryMarshal.AsBytes<int>(m.R));
        Console.WriteLine($"{(m.durdu ? "durdu" : "doldu")} {m.sayaç} {bellek:x8} {yazmaç:x8} {m.pc * 4} {m.f}");
    }

    static void Ekransız(string yol, int kare, string çıktı)
    {
        var m = new Makine(yol, new Başsız { sonKare = kare });
        m.Yürüt(long.MaxValue);
        int Ters(byte b) => Enumerable.Range(0, 8).Sum(i => (b >> i & 1) << 7 - i);           // PBM'de en soldaki nokta en yüksek bittir
        var noktalar = m.aygıtlar.resim.Where((_, i) => i % 48 < 45).Select(b => (byte)Ters(b));
        File.WriteAllBytes(çıktı, [.. "P4\n360 512\n"u8, .. noktalar]);
    }

    static void Uçbirimde(string yol)
    {
        var u = new Uçbirim(yol + ".dolap");
        var m = new Makine(yol, u);
        string eski = Uçbirim.Stty("-g");
        Uçbirim.Stty("raw -echo");
        Uçbirim.Yaz("\x1b[?1049h\x1b[?25l\x1b[?1002;1006h");
        while (!m.durdu)
        {
            m.Yürüt(1000000);
            u.TuşlaraBak();
            if (u.kes) m.Kes(1);
            if (u.kapat) break;
            u.kes = false;
        }
        Uçbirim.Yaz("\x1b[0m\x1b[?1002;1006l\x1b[?25h\x1b[?1049l");
        Uçbirim.Stty(eski);
    }

    static void Main(string[] d)
    {
        if (d is ["--uyum", .. var çiftler]) foreach (var ç in çiftler.Chunk(2)) Uyum(ç[0], long.Parse(ç[1]));
        else if (d is [var yol, "--kare", var kare, "--cikti", var çıktı]) Ekransız(yol, int.Parse(kare), çıktı);
        else if (d is [var görüntü]) Uçbirimde(görüntü);
        else Console.Error.WriteLine("kullanım: Makine görüntü.img [--kare N --cikti ekran.pbm]");
    }
}
