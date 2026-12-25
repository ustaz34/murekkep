import { join } from 'node:path';
import { KÖK, sistemiDerle, Başsız } from '/home/user/murekkep/araclar/ortak.mjs';
const d = sistemiDerle({ ek: [join(KÖK, 'kaynak/saz.kalem')], uygulama: 'bak', ekMetin: `
iş bak()
    döngü k = 0 .. 2
        yazı(Defter, k * KALIN)
        döngü m = 0 .. 10
            makam_kur(Makamlar + m * ALAN * 4)
            döngü d = -4 .. 11
                a = perde_adı(İnen[d])
                eğer en(a) > 60 ve (k == 0 veya d == 0 veya d == Güçlü): yaz "{Makam[0]:metin} {d} {a:metin} {en(a)} ",
    döngü kare(): geç
`, sessiz: true });
const b = new Başsız(d, { sesliGünlük: true }); b.senaryo('bekle 3'); console.error();
b.çek('/tmp/claude-0/s/919849602988/scratchpad/sazende/cek/g.png', 2);
