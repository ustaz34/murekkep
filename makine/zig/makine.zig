//! Mürekkep makinesi, Zig ile. Tarifi belgeler/makine.md dosyasındadır.
//!
//!     zig build-exe -O ReleaseFast makine.zig
//!     ./makine ham.img                                uçbirimde çalıştırır
//!     ./makine ham.img --kare 60 --cikti ekran.pbm    60 kare yürütür, ekranı yazar
//!     ./makine --uyum sinama.img 4000                 uyum sınaması (testler/uyum/OKU.md)
//!
//! Uçbirimde Ctrl-Q kapatır, Ctrl-D çalışan işi keser; PgDn yaklaşıp aşağı iner, PgUp geri çıkar.
//! (Zig'de adlar yalnızca İngiliz harfleriyle yazılabildiğinden, ç, ğ, ı, ö, ş, ü içermeyen sözcükler seçildi.)
const std = @import("std");
const File = std.Io.File;

// ---------------------------------------------------------------- makine

const bellek = 1 << 23;

// Bir komut; düşük bitteki alan önce yazılır.
const Komut = packed struct(u32) { no: u5, bos: u2, sayi: bool, a: u8, b: u8, c: u8 };

// Bir sayının düşük bitleri. Zig'de her boyda tamsayı vardır: u23 belleğin bir baytını, u21 bir
// sözcüğünü gösterir. Taşan adres kendiliğinden başa döner, maskeye gerek kalmaz.
fn alt(comptime T: type, v: i32) T {
    return @truncate(@as(u32, @bitCast(v)));
}

// İstenen uzunluğun, "yer"den belleğin sonuna kadar olan kısmı; eksiyse 0.
fn kalan(istenen: i32, yer: u23) usize {
    return @intCast(@max(0, @min(istenen, bellek - @as(i32, yer))));
}

const Makine = struct {
    m: *align(4) [bellek]u8,
    r: *[65536]i32, // yazmaçlar
    deste: [4097]struct { u21, u32 } = undefined, // dönüş yığını: pc, f
    derinlik: usize = 0,
    pc: u21 = 0, // sözcük sayar
    f: u32 = 0,
    toplam: u64 = 0, // yürütülen komutlar
    durdu: bool = false,
    alet: Alet, // aygıtlar

    fn kur(init: std.process.Init, yol: []const u8, alet: Alet) !Makine {
        const kasa = init.arena.allocator();
        const m = try kasa.create(struct { m: [bellek]u8 align(4), r: [65536]i32 });
        m.* = .{ .m = @splat(0), .r = @splat(0) };
        _ = try std.Io.Dir.cwd().readFile(init.io, yol, &m.m);
        return .{ .m = &m.m, .r = &m.r, .alet = alet };
    }

    /// 4 adresinde yazılı işe geçer; orada 0 yazıyorsa makine durur.
    fn kes(self: *Makine, neden: i32) void {
        const vektor: i32 = @bitCast(self.m[4..8].*);
        self.durdu = vektor == 0;
        if (self.durdu) return;
        self.pc = alt(u16, vektor);
        self.f = 0;
        self.derinlik = 0;
        self.r[0] = neden;
    }

    /// En çok n komut yürütür.
    fn ilerle(self: *Makine, n: u64) !void {
        const m = self.m;
        const w: *[bellek / 4]i32 = @ptrCast(m); // aynı bellek, sözcük sözcük
        const son = self.toplam +| n;
        while (self.toplam < son and !self.durdu) {
            const k: Komut = @bitCast(w[self.pc]);
            self.pc +%= 1;
            self.toplam += 1;
            const r = self.r[self.f..][0..258]; // işin gördüğü yazmaçlar
            const a = &r[k.a];
            const x = r[k.b];
            const y = if (k.sayi) @as(i8, @bitCast(k.c)) else r[k.c];
            const u = @as(u16, k.c) << 8 | k.b;
            const uzak = alt(u21, @as(i16, @bitCast(u))); // atlanacak yol
            switch (k.no) {
                0 => if (k.c == 0) { //                                                AYGIT
                    self.durdu = true;
                } else {
                    a.* = try self.alet.yanitla(self, k.c, x, r[@as(usize, k.b) + 1], r[@as(usize, k.b) + 2]);
                },
                1 => a.* = @as(i16, @bitCast(u)), //                                   AL
                2 => { //                                                              UZUN
                    a.* = w[self.pc];
                    self.pc +%= 1;
                },
                3 => a.* = x +% y, //                                                  TOPLA
                4 => a.* = x -% y, //                                                  ÇIKAR
                5 => a.* = x *% y, //                                                  ÇARP
                6 => a.* = if (y == 0) 0 else @truncate(@divTrunc(@as(i64, x), y)), // BÖL
                7 => a.* = if (y == 0) 0 else @truncate(@rem(@as(i64, x), y)), //      KALAN
                8 => a.* = @truncate(@as(i64, x) * y >> 16), //                        KESİR
                9 => a.* = x & y, //                                                   VE
                10 => a.* = x | y, //                                                  VEYA
                11 => a.* = x ^ y, //                                                  AYRI
                12 => a.* = x << alt(u5, y), //                                        SOLA
                13 => a.* = x >> alt(u5, y), //                                        SAĞA
                14 => a.* = @bitCast(alt(u32, x) >> alt(u5, y)), //                    İNDİR
                15 => a.* = @intFromBool(x == y), //                                   EŞİT
                16 => a.* = @intFromBool(x < y), //                                    KÜÇÜK
                17 => a.* = @intFromBool(x <= y), //                                   ENÇOK
                18 => a.* = m[alt(u23, x +% y)], //                                    OKU
                19 => m[alt(u23, x +% y)] = alt(u8, a.*), //                           YAZ
                20 => a.* = w[alt(u21, (x >> 2) +% y)], //                             OKU4
                21 => w[alt(u21, (x >> 2) +% y)] = a.*, //                             YAZ4
                22 => a.* = w[u], //                                                   GENELDEN
                23 => w[u] = a.*, //                                                   GENELE
                24 => self.pc +%= uzak, //                                             GİT
                25 => self.pc +%= if (a.* == 0) uzak else 0, //                        SIFIRSA
                26 => self.pc +%= if (a.* != 0) uzak else 0, //                        DOLUYSA
                27, 28 => { //                                                         ÇAĞIR, ÇAĞIRT
                    self.deste[self.derinlik] = .{ self.pc, self.f };
                    self.derinlik += 1;
                    self.pc = if (k.no == 27) u else alt(u16, x);
                    self.f += k.a;
                    if (self.derinlik > 4096 or self.f > 65024) self.kes(2);
                },
                29 => { //                                                             DÖN
                    r[0] = y;
                    self.durdu = self.derinlik == 0;
                    if (self.durdu) return;
                    self.derinlik -= 1;
                    self.pc, self.f = self.deste[self.derinlik];
                },
                30 => { //                                                             KOPYALA
                    const hedef = alt(u23, a.*);
                    const kaynak = alt(u23, x);
                    const boy = kalan(r[k.c], @max(hedef, kaynak));
                    @memmove(m[hedef..][0..boy], m[kaynak..][0..boy]);
                },
                31 => { //                                                             DOLDUR
                    const hedef = alt(u23, a.*);
                    @memset(m[hedef..][0..kalan(r[k.c], hedef)], alt(u8, x));
                },
            }
        }
    }
};

// ---------------------------------------------------------------- aygıtlar

/// Makinenin dış dünyası. Terminal yoksa olay da yoktur, her kare 20 milisaniye sürer.
const Alet = struct {
    init: std.process.Init,
    terminal: ?*Terminal = null,
    kare: i32 = 0,
    son_kare: i32 = 0,
    resim: [512 * 48]u8 = @splat(0),
    saklanan: []const u8 = "",
    damlalar: std.ArrayList(u8) = .empty,

    fn yanitla(self: *Alet, m: *Makine, no: u8, s0: i32, s1: i32, s2: i32) !i32 {
        const yer = alt(u23, s0);
        const boy = kalan(s1, yer);
        switch (no) {
            1 => {
                const konan = kalan(self.resim.len, yer);
                @memcpy(self.resim[0..konan], m.m[yer..][0..konan]);
                @memset(self.resim[konan..], 0);
                self.kare += 1;
                if (self.kare == self.son_kare) m.durdu = true;
                if (self.terminal) |t| {
                    try t.goster(&self.resim);
                    m.durdu = t.kesildi or t.kapat; // ilerle hemen bitsin, "terminalde" gereğini yapsın
                }
                return self.saat(0);
            },
            2 => return self.saat(s0),
            3 => return if (self.terminal) |t| t.olaylar.popFront() orelse 0 else 0,
            5 => try self.damla(s0, s1, s2),
            7 => if (boy > 0) {
                self.saklanan = try self.init.arena.allocator().dupe(u8, m.m[yer..][0..boy]);
                if (self.terminal) |t| try yaz(self.init.io, t.dolap, self.saklanan);
            },
            8 => {
                const konan = @min(boy, self.saklanan.len);
                @memcpy(m.m[yer..][0..konan], self.saklanan[0..konan]);
                return @intCast(konan);
            },
            9 => return 512,
            10 => try File.stderr().writeStreamingAll(self.init.io, &.{alt(u8, s0)}),
            else => {},
        }
        return 0;
    }

    fn saat(self: *Alet, soru: i32) i32 {
        const t = self.terminal orelse return switch (soru) {
            0 => 20 * self.kare,
            1 => 19659,
            2 => 43200000 + 20 * self.kare,
            else => 0,
        };
        const yerel = std.Io.Clock.real.now(self.init.io).toMilliseconds() + t.saat_dilimi;
        return @intCast(switch (soru) {
            0 => t.simdi() - t.ilk,
            1 => @divFloor(yerel, 86400000),
            2 => @mod(yerel, 86400000),
            else => 0,
        });
    }

    /// Matbaanın damlaları birikir; kâğıt çıkınca hepsi bir SVG dosyası olur.
    fn damla(self: *Alet, x: i32, y: i32, cap: i32) !void {
        const t = self.terminal orelse return;
        const gpa = self.init.gpa;
        if (cap != 0) {
            const renk = if (cap < 0) " fill=\"#fff\"" else "";
            return self.damlalar.print(gpa, "<circle cx=\"{d}\" cy=\"{d}\" r=\"{d}\"{s}/>\n", .{ x, y, yuzde(cap) * 50, renk });
        }
        const ad = try std.fmt.allocPrint(gpa, "{s}-{d}.svg", .{ t.dolap, std.Io.Clock.real.now(self.init.io).toSeconds() });
        defer gpa.free(ad);
        const kapak = "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"{d}mm\" height=\"{d}mm\" viewBox=\"0 0 {d} {d}\">\n{s}</svg>\n";
        const svg = try std.fmt.allocPrint(gpa, kapak, .{ yuzde(x), yuzde(y), x, y, self.damlalar.items });
        defer gpa.free(svg);
        try yaz(self.init.io, ad, svg);
        self.damlalar.clearRetainingCapacity();
    }
};

fn yuzde(v: i32) f64 {
    return @abs(@as(f64, @floatFromInt(v))) / 100;
}

fn yaz(io: std.Io, yol: []const u8, veri: []const u8) !void {
    try std.Io.Dir.cwd().writeFile(io, .{ .sub_path = yol, .data = veri });
}

// ---------------------------------------------------------------- uçbirim

const BRAILLE = [4][2]u21{ .{ 1, 8 }, .{ 2, 16 }, .{ 4, 32 }, .{ 64, 128 } }; // bir harf 2 × 4 noktadır
const tuslar = std.StaticStringMap(i32).initComptime(.{
    .{ "\x1b[D", 1 }, .{ "\x1b[C", 2 }, .{ "\x1b[A", 3 }, .{ "\x1b[B", 4 }, .{ "\x1b[15~", 5 }, .{ "\x1b[3~", 127 }, .{ "\x7f", 8 }, .{ "\r", 10 },
});

/// Ekranı Braille harfleriyle çizer, tuşları ve fareyi olaya çevirir.
const Terminal = struct {
    io: std.Io,
    gpa: std.mem.Allocator,
    dolap: []const u8, // SAKLA'nın dosyası
    olaylar: std.Deque(i32) = .empty,
    kat: i32 = 0, // 0: bütün sayfa; 1, 2 …: yakından, aşağı doğru
    en: i32 = 2, // sayfanın nokta olarak eni, görünen ilk satırı; soldaki boşluk
    tepe: i32 = 0,
    sol: i32 = 0,
    eski: [3]i32 = @splat(-1), // ekranda duran: kat, uçbirimin boyu, eni
    eski_resim: [512 * 48]u8 = undefined,
    ilk: i64 = 0,
    sira: i64 = 0,
    saat_dilimi: i64 = 0, // yerel saatin farkı, milisaniye
    kesildi: bool = false,
    kapat: bool = false,

    fn simdi(self: *Terminal) i64 {
        return std.Io.Clock.awake.now(self.io).toMilliseconds();
    }

    fn goster(self: *Terminal, resim: *const [512 * 48]u8) !void {
        var boyut: std.posix.winsize = undefined;
        _ = std.posix.system.ioctl(1, std.posix.T.IOCGWINSZ, @intFromPtr(&boyut));
        const yeni = [3]i32{ self.kat, boyut.row, boyut.col };
        const temizle = !std.mem.eql(i32, &yeni, &self.eski);
        if (temizle or !std.mem.eql(u8, resim, &self.eski_resim)) try self.ciz(resim, boyut.row, boyut.col, temizle);
        self.eski = yeni;
        self.eski_resim = resim.*;
        try self.io.sleep(.fromMilliseconds(@max(0, self.sira - self.simdi())), .awake);
        self.sira = self.simdi() + 33;
        try self.dinle();
    }

    /// Sayfayı uçbirime sığdırıp çizer.
    fn ciz(self: *Terminal, resim: *const [512 * 48]u8, dikey: i32, yatay: i32, temizle: bool) !void {
        const en: i32 = @max(2, @min(360, 2 * yatay, if (self.kat > 0) 360 else @divTrunc(4 * dikey * 360, 512)) & -2);
        const boy = @divTrunc(512 * en, 360);
        self.en = en;
        self.tepe = @max(0, @min((self.kat - 1) * 2 * dikey, boy - 4 * dikey) & -4);
        self.sol = @divTrunc(yatay - @divTrunc(en, 2), 2);
        var artan: [360]f64 = @splat(0);
        var metin: std.ArrayList(u8) = .empty;
        defer metin.deinit(self.gpa);
        if (temizle) try metin.appendSlice(self.gpa, "\x1b[0m\x1b[2J");
        try metin.appendSlice(self.gpa, "\x1b[38;2;30;28;26;48;2;244;240;230m");
        var v = self.tepe;
        while (v < @min(boy, self.tepe + 4 * dikey)) {
            var harfler: [180]u21 = @splat(0x2800);
            for (BRAILLE) |noktalar| {
                if (v == boy) break;
                var devir: f64 = 0;
                for (0..@intCast(en)) |u| {
                    // noktaya düşen mürekkebin payı; yuvarlama artığı sağa ve aşağı devredilir
                    var dolu: f64 = 0;
                    var alan: f64 = 0;
                    for (nokta(v, en)..nokta(v + 1, en)) |y| {
                        for (nokta(@intCast(u), en)..nokta(@intCast(u + 1), en)) |x| {
                            dolu += @floatFromInt(resim[y * 48 + x / 8] >> @truncate(x) & 1);
                            alan += 1;
                        }
                    }
                    var pay = dolu / alan + devir + artan[u];
                    if (pay >= 0.5) {
                        harfler[u / 2] |= noktalar[u % 2];
                        pay -= 1;
                    }
                    devir = pay / 2;
                    artan[u] = devir;
                }
                v += 1;
            }
            try metin.print(self.gpa, "\x1b[{d};{d}H", .{ @divTrunc(v - self.tepe + 3, 4), self.sol + 1 });
            for (harfler[0..@intCast(@divTrunc(en, 2))]) |harf| try metin.print(self.gpa, "{u}", .{harf});
        }
        try File.stdout().writeStreamingAll(self.io, metin.items);
    }

    // Uçbirimdeki noktanın sayfadaki yeri
    fn nokta(v: i32, en: i32) usize {
        return @intCast(@divTrunc(v * 360, en));
    }

    fn dinle(self: *Terminal) !void {
        var bekleyen = [1]std.posix.pollfd{.{ .fd = 0, .events = std.posix.POLL.IN, .revents = 0 }};
        if (try std.posix.poll(&bekleyen, 0) == 0) return;
        var tampon: [4096]u8 = undefined;
        var girdi: []const u8 = tampon[0..try std.posix.read(0, &tampon)];
        while (girdi.len > 0) {
            const ilk = girdi[0];
            var boy: usize = @min(girdi.len, std.unicode.utf8ByteSequenceLength(ilk) catch 1);
            if (std.mem.startsWith(u8, girdi, "\x1b[")) {
                boy = 2;
                while (boy < girdi.len and !std.ascii.isAlphabetic(girdi[boy]) and girdi[boy] != '~') boy += 1;
                boy = @min(boy + 1, girdi.len);
            }
            const t = girdi[0..boy];
            girdi = girdi[boy..];
            if (std.mem.eql(u8, t, "\x1b[6~")) {
                self.kat += 1;
            } else if (std.mem.eql(u8, t, "\x1b[5~")) {
                self.kat = @max(0, self.kat - 1);
            } else if (tuslar.get(t)) |harf| {
                try self.bas(harf);
            } else if (std.mem.startsWith(u8, t, "\x1b[<") and t.len > 3) {
                self.fare(t[3..]) catch {}; // bozuk dizi
            } else if (ilk == 0x1b and boy > 1) {
                continue; // bilinmeyen tuş
            } else switch (ilk) {
                0x11 => self.kapat = true,
                0x04 => self.kesildi = true,
                0x08...0x0a, 0x1b...0x7e => try self.bas(ilk),
                0...0x03, 0x05...0x07, 0x0b...0x10, 0x12...0x1a => try self.olaylar.pushBack(self.gpa, 7 << 24 | @as(i32, ilk) + 96),
                else => {
                    const kod = if (std.unicode.utf8ValidateSlice(t)) try std.unicode.utf8Decode(t) else '?';
                    try self.bas(switch (kod) { // Windows-1254'te Türkçenin altı harfi dışında ilk 256 kod aynıdır
                        'Ğ' => 0xd0,
                        'İ' => 0xdd,
                        'Ş' => 0xde,
                        'ğ' => 0xf0,
                        'ı' => 0xfd,
                        'ş' => 0xfe,
                        0...255 => kod,
                        else => '?',
                    });
                },
            }
        }
    }

    /// Uçbirim tuşun kalktığını bildirmez; bir kare sonra kalkmış sayılır.
    fn bas(self: *Terminal, harf: i32) !void {
        try self.olaylar.pushBackSlice(self.gpa, &.{ 1 << 24 | harf, 0, 2 << 24 | harf });
    }

    /// Farenin yazısı: düğme; sütun; satır, sonra bastıysa M, kalktıysa m.
    fn fare(self: *Terminal, t: []const u8) !void {
        var parcalar = std.mem.splitScalar(u8, t[0 .. t.len - 1], ';');
        var s: [3]i32 = undefined;
        for (&s) |*v| v.* = try std.fmt.parseInt(u15, parcalar.next() orelse return, 10);
        const x = std.math.clamp(@divTrunc(((s[1] - 1 - self.sol) * 2 + 1) * 360, self.en), 0, 359);
        const y = std.math.clamp(@divTrunc(((s[2] - 1) * 4 + 2 + self.tepe) * 360, self.en), 0, 511);
        const tur = if (t[t.len - 1] == 'm') 5 else 3 + (s[0] >> 5 & 1);
        if (s[0] < 64) try self.olaylar.pushBack(self.gpa, tur << 24 | x << 12 | y);
    }
};

// ---------------------------------------------------------------- başlangıç

fn uyum(init: std.process.Init, yol: []const u8, sinir: u64) !void {
    var m = try Makine.kur(init, yol, .{ .init = init });
    try m.ilerle(sinir);
    var tampon: [256]u8 = undefined;
    const crc32 = std.hash.Crc32.hash;
    try File.stdout().writeStreamingAll(init.io, try std.fmt.bufPrint(&tampon, "{s} {d} {x:0>8} {x:0>8} {d} {d}\n", .{
        if (m.durdu) "durdu" else "doldu", m.toplam, crc32(m.m), crc32(std.mem.sliceAsBytes(m.r)), @as(u32, m.pc) * 4, m.f,
    }));
    _ = init.arena.reset(.retain_capacity);
}

fn sessizce(init: std.process.Init, yol: []const u8, kare: i32, cikan: []const u8) !void {
    var m = try Makine.kur(init, yol, .{ .init = init, .son_kare = kare });
    try m.ilerle(std.math.maxInt(u64));
    var pbm: [11 + 512 * 45]u8 = undefined;
    @memcpy(pbm[0..11], "P4\n360 512\n");
    for (pbm[11..], 0..) |*bayt, i| bayt.* = @bitReverse(m.alet.resim[i / 45 * 48 + i % 45]); // PBM'de en soldaki nokta en yüksek bittir
    try yaz(init.io, cikan, &pbm);
}

fn terminalde(init: std.process.Init, yol: []const u8) !void {
    const io = init.io;
    const kasa = init.arena.allocator();
    var t = Terminal{ .io = io, .gpa = init.gpa, .dolap = try std.mem.concat(kasa, u8, &.{ yol, ".dolap" }) };
    var m = try Makine.kur(init, yol, .{ .init = init, .terminal = &t });
    defer t.olaylar.deinit(init.gpa);
    defer m.alet.damlalar.deinit(init.gpa);
    m.alet.saklanan = std.Io.Dir.cwd().readFileAlloc(io, t.dolap, kasa, .unlimited) catch "";
    t.ilk = t.simdi();
    if (std.process.run(kasa, io, .{ .argv = &.{ "date", "+%z" } })) |tarih| { // +0300 gibi
        const fark = std.fmt.parseInt(i64, std.mem.trim(u8, tarih.stdout, "\n"), 10) catch 0;
        t.saat_dilimi = (@divTrunc(fark, 100) * 60 + @rem(fark, 100)) * 60000;
    } else |_| {}

    const eski = try std.posix.tcgetattr(0);
    defer std.posix.tcsetattr(0, .FLUSH, eski) catch {};
    var ham = eski;
    ham.iflag = .{};
    ham.oflag.OPOST = false;
    ham.lflag = .{};
    try std.posix.tcsetattr(0, .FLUSH, ham);
    try File.stdout().writeStreamingAll(io, "\x1b[?1049h\x1b[?25l\x1b[?1002;1006h");
    defer File.stdout().writeStreamingAll(io, "\x1b[0m\x1b[?1002;1006l\x1b[?25h\x1b[?1049l") catch {};
    while (!m.durdu) {
        try m.ilerle(1000000);
        try t.dinle();
        if (t.kesildi) m.kes(1);
        if (t.kapat) break;
        t.kesildi = false;
    }
}

pub fn main(init: std.process.Init) !void {
    const d = try init.minimal.args.toSlice(init.gpa);
    defer init.gpa.free(d);
    if (d.len > 3 and std.mem.eql(u8, d[1], "--uyum")) {
        var i: usize = 2;
        while (i + 1 < d.len) : (i += 2) try uyum(init, d[i], try std.fmt.parseInt(u64, d[i + 1], 10));
    } else if (d.len == 6 and std.mem.eql(u8, d[2], "--kare") and std.mem.eql(u8, d[4], "--cikti")) {
        try sessizce(init, d[1], try std.fmt.parseInt(i32, d[3], 10), d[5]);
    } else if (d.len == 2) {
        try terminalde(init, d[1]);
    } else {
        std.debug.print("kullanım: makine görüntü.img [--kare N --cikti ekran.pbm]\n", .{});
    }
}
