import { derle, Okur, yanyana, kare, KÂTİP } from './okur.mjs';
const d = derle({ uygulama: 'göster', ekMetin: `
iş göster()
    sayfa("simgeler")
    döngü i = 1 .. 32
        x = 14 + (i - 1) % 8 * 43
        y = 40 + (i - 1) / 8 * 44
        yazı(Daktilo, 0)
        konum(x, y); yaz i,
        yazı(Defter, 0)
        harf_bas(i, x + 16, y)
        yazı(Daktilo, 0)
        harf_bas(i, x + 16, y + 20)
    döngü i = 0 .. 9
        yazı(Defter, 0)
        harf_bas(152 + i, 14 + i * 38, 240)
    döngü i = 128 .. 192
        yazı(Defter, 0)
        harf_bas(i, 14 + (i & 15) * 21, 280 + (i - 128 >> 4) * 20)
        yazı(Daktilo, 0)
        harf_bas(i, 14 + (i & 15) * 21, 380 + (i - 128 >> 4) * 20)
    döngü kare(): geç` });
const o = new Okur(d); o.bekle(3); yanyana('simgeler', [kare(o, 4)]);
