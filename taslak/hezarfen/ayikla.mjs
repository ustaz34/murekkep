import { sistemiDerle, Başsız } from '/home/user/murekkep/araclar/ortak.mjs';
const R = 65536;
const d = sistemiDerle({ sessiz: true, ek: ['istanbul', 'hezarfen'].map((a) => `yeni/${a}.kalem`), uygulama: 'sına', ekMetin: `
iş sına()
    dünya_kur()
    An = 0; Odak = 420; Orta = 232; Kuş_yatışı = 0; Kuş_eğimi = 0
    Kuş_x = ${3150 * R}; Kuş_y = ${-720 * R}; Kuş_yönü = 1230
    Kuş_z = zemin(Kuş_x, Kuş_y) + 7.2
    sahne()
    yaz "göz {Kuş_z >> 16}"
    döngü a = Düğümler .. Düğüm_sonu - ÜSTTE adım YANDA
        eğer a[YERİ] <= Kuş_x ve (a + YANDA)[YERİ] > Kuş_x ve a[YERİ + 1] <= Kuş_y ve (a + ÜSTTE)[YERİ + 1] > Kuş_y
            yaz "hücre {a[YERİ] >> 16} {a[YERİ + 1] >> 16} yüzü {a[YÜZÜ]}"
            döngü i = 0 .. 4
                b = a + [0, YANDA, ÜSTTE + YANDA, ÜSTTE][i]
                yaz "  köşe {b[2] >> 16} {b[3] >> 16} {b[4] >> 16} yük {b[8] >> 16} kod {b[KODU]}"
    aygıt(1, EKRAN)
    döngü kare(): geç
` });
const b = new Başsız(d, { sesliGünlük: true }); while (!b.adres) b.kareYürüt();
b.çek('is/ay.png', 1);
const { metne } = await import('/home/user/murekkep/js/harfler.js');
console.log(b.makine.bayt.length, metne(b.günlük).slice(-900));
