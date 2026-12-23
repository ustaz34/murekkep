// Hattat'ın Kalem ile yazılmış hâli (kaynak/hat.kalem), ilk örneğiyle (veri/hat/hat.mjs) nokta nokta
// aynı yazıyı mı yazıyor?
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { sistemiDerle, Başsız } from '../araclar/ortak.mjs';
import { hatYukle, hatCiz } from '../veri/hat/hat.mjs';

hatYukle(readFileSync(new URL('../veri/hat/hat.txt', import.meta.url), 'utf8'));

const yazılar = [
  ['Mürekkep', 20, 80, 40], ['İçindekiler', 20, 140, 20], ['Yağız şoför çabucak güvendi', 10, 190, 14],
  ['ABCÇDEFGĞHIİJKLMN', 4, 250, 11], ['OÖPRSŞTUÜVYZQWX', 4, 290, 11], ['0123456789 .,:;!?()-—', 4, 330, 12],
  ['Hezarfen', 24, 400, 32], ['sağa taşan uzun bir yazı', 200, 470, 24], ['Aşk', 150, 420, 56],
];

test('hat, ilk örneğiyle aynı noktaları boyar', () => {
  const b = new Başsız(sistemiDerle({ sessiz: true, uygulama: 'sınama', ekMetin: `
iş sınama()
    sil()
${yazılar.map(([m, x, y, boy]) => `    hat("${m}", ${x}, ${y}, ${boy})`).join('\n')}
    aygıt(1, EKRAN)
    sil()
    hat_yaz("Mürekkep", 20, 80, 40, 0, 500)
    aygıt(1, EKRAN)
    hat_yaz("Mürekkep", 20, 80, 40, 500, 900)
    döngü kare(): geç` }));
  const tuval = () => ({ en: 360, boy: 512, satir: 48, veri: new Uint8Array(24576) });
  const aynıMı = (t, ad) => {
    // tuvalin sağında kalan 24 nokta ekranda görünmez, karşılaştırılmaz
    const e = b.makine.bayt.slice(0xC0000, 0xC0000 + 24576);
    for (let i = 0; i < 24576; i++) if (i % 48 < 45) assert.equal(e[i], t.veri[i], `${ad}: ${i / 48 | 0}. satır`);
  };
  b.kareYürüt();
  let t = tuval();
  for (const [m, x, y, boy] of yazılar) hatCiz(t, m, x, y, boy);
  aynıMı(t, 'bütün yazılar');
  b.kareYürüt();
  t = tuval(); hatCiz(t, 'Mürekkep', 20, 80, 40, 0, 0, 500);
  aynıMı(t, 'yarım yazı');
  b.kareYürüt();
  hatCiz(t, 'Mürekkep', 20, 80, 40, 0, 0, 900, 500);
  aynıMı(t, 'kaldığı yerden');
});
