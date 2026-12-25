// Tuhaf metinlerle Okuma: node tuhaf.mjs
import { pathToFileURL } from 'node:url';
const kok = '/tmp/claude-0/s/919849602988/scratchpad/kilavuz-denetim/agac';
const O = await import(pathToFileURL(kok + '/araclar/ortak.mjs'));
const { bayta } = await import(pathToFileURL(kok + '/js/harfler.js'));
const { metin } = O.sistemiDerle({ sessiz: true, ekMetin: 'iş dene()\n    oku("deneme")\n    döngü i = 0 .. 30: kare()\n' });
const d = O.derleYaDaHata(metin.replace(/^(kapak|çevir|içindekiler)\(.*\)\n/gm, '') + 'döngü: Boş = Taban; dene()\n');
const G = (b, ad) => b.makine.sözcük[d.derleyici.simgeler.get(ad).değer];
const uzun = 'Kâğıt sabırlıdır, mürekkep kalıcıdır; ikisi bir araya gelince söz uçmaz. ';
const M = {
  bos: '', tekSatir: 'Merhaba', yalnizEsit: '=', esitBosluk: '= \n', bosluklar: '    \n    \n\n     \n', satirlar: '\n\n\n\n',
  denetim: '= Tuhaf\n\n\x01\x02\x03 bir\x05 iki\n\n\tsekme\n\n\x01\n', cr: '= Eski\r\n\r\nSatır bir\r\nSatır iki\r\n\r\n    # Prog\r\n    daire(180, 256, 90)\r\n',
  uzunSozcuk: '= Uzun\n\n' + 'ğ'.repeat(700) + ' son\n', uzunPar: '= Uzun Paragraf\n\n' + uzun.repeat(200) + '\n',
  cokBolum: Array.from({ length: 60 }, (_, i) => `= Bölüm ${i + 1}\n\nBu ${i + 1}. bölüm.\n`).join('\n'),
  uzunProg: '= Uzun Program\n\n    # Uzun\n' + Array.from({ length: 60 }, (_, i) => `    daire(180, ${i * 8}, ${i})\n`).join('') + '\nArdından bir satır.\n',
  uzunAd: '= ' + 'Pek Uzun Bir Bölüm Adı '.repeat(20) + '\n\nMetin.\n', kareProg: '= P\n\n    #\n    daire(180, 256, 90)\n\n    # \n    yaz 1\n',
  yanlisProg: '= Yanlış\n\n    # Yanlış\n    daire(180, 256\n\nMetin.\n', boslukluSatir: '= A \n   \nBir   iki    üç\n   dört\n \nBeş\n', vurgu: '= V\n\n*eğik _kalın* ikisi_ * _ ** __ *kapanmamış\n\nÖteki paragraf.\n',
};
const secilen = process.argv[2];
for (const [ad, m] of Object.entries(M)) {
  if (secilen && ad !== secilen) continue;
  const b = new O.Başsız(d, { saklanan: O.dolapYap({ deneme: bayta(m) }) });
  try {
    b.senaryo('bekle 200'); b.çek(`g/tuhaf-${ad}1.png`, 1);
    b.senaryo('dokun 326 130; bekle 100'); b.çek(`g/tuhaf-${ad}2.png`, 1);
    b.senaryo('tuş çık; bekle 5; tuş sağ; bekle 100; tuş aşağı; tuş aşağı; tuş giriş; bekle 100; tuş sol; bekle 100');
    console.log(ad.padEnd(14), 'iyi; en ağır kare', Math.round(Math.max(...b.komutlar.slice(1)) / 1000), 'bin');
  } catch (e) { console.log(ad.padEnd(14), 'KÖTÜ', e.message); }
}
