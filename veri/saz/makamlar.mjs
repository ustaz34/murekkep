// Makamların kayıtları, taksim kalıpları ve çalgılar. Bu tablolar saz.kalem'in başındakilerin
// aynısıdır (sina.mjs karşılaştırır). Kuramı OKU.md, dayandığı kaynakları KAYNAKLAR.md anlatır.
//
// Her makam on metindir:
//
//   0  adı
//   1  yapısı, her biri bir harf: durağın yeri (rast perdesinden koma), güçlünün derecesi, tiz
//      durağın derecesi, ikinci dem telinin kaba duraktan uzaklığı (koma), planı (0 çıkıcı,
//      1 inici-çıkıcı, 2 inici), sonra asma karar dereceleri.
//      Koma harfi: harfin kodu − 48 ('0' 0, '9' 9, '<' 12, 'A' 17, 'F' 22, 'O' 31)
//   2  aralıkları: durağın dört perde altından on bir perde üstüne kadar, komşu perdeler arası;
//      koma harfiyle (4 bakiye, 5 küçük mücenneb, 8 büyük mücenneb, 9 tanini, '<' artık ikili)
//   3  çıkarken, 4  inerken icrada değişen perdeler: derece, işaret, yarım koma
//   5  geçkide değişen perdeler, aynı yazımla
//   6  açılış, 7  makama özgü, 8  meyan, 9  karar nağmeleri
//
// Nağme yazısı
//   0 … 9 A B   durağın üstündeki perdeler (0 durak); z y x w altındakiler (z yeden)
//   D G T Q     bundan sonraki rakamları duraktan, güçlüden, tiz duraktan, asma karardan say
//   .  uzat     '  kısalt     :  kalış
//   >           sonraki perdeye bir geçitle git
//   (…)         içindeki motifi, sonraki perdeye varana dek basamak basamak kaydırarak çal
//   &           bu taksimin süsü
//   !           geçkiyi aç ya da kapa

export const ALAN = 10;

export const MAKAMLAR = [
  'Rast', '047O021', '998598599859859', '2-1', '2-26-8', '5-86+8',
  "0..z'0'12.1.0: x.yz0.1.2321.0: 0.1'2'1.0.z0.12.10:",
  "2.3'4'3.212.1.2: 4.(4543)1.2.1: 0.234.5'4'3.4: 4.54(3432)0.z.0: 2.1.0.zy.x.yz0:",
  "4.567.6'7'8.7: 7.8.9.8(8987)5.7: 7.A98.7.65.4:",
  '4.(4543)0.z.0: 7.65.43.2.1.21.0z0: 2.32.1.0.zyz.0:',

  'Uşşak', '936F0112z', '985985994998599', '1-2', '1-4', '4-85+8',
  "0.z'0'1.21.0: z0.1.0.1'2'1.0z.0: w.xyz0.1.210:",
  "0.12.3'2'1.21: 3.2123.21.0z: 2.3.45.4323: 3.(3432)0.z0:",
  "3.456.5'6'5.43: 6.7.6545.4.3: 3.45(5654)2.3:",
  '3.21.0.z.0: 5.4.(4321)0.z0: 1.2.1.0.yz0:',

  'Hüseynî', '947O1223', '985985998599499', '1-1', '1-25-8', '4-85+8',
  "4.3'4'5.654: 0.4.5.6'5'4.34: 4.5.6.7.65.4:",
  "4.32.3'4'3.2: 4.5(5654)2.3: 5.43.21.2: 4.(4543)0.z0:",
  "4.5.67.6'7'8.7: 7.9.8.7(7876)4: 7.8.765.4.5.4:",
  '5.43.2.1.0z0: 7.(7654)2.1.0.z0: 4.32.1.21.0z.0:',

  'Hicaz', '937F121', '98595<598599499', '', '1+12-15-8', '5+26+8',
  "3.2'3'4.323: 0.1.23.4'3'2.3: 3.4.5.43.2.3:",
  "3.(3432)0.1.2: 2.3.2.1.21.0: 3.4.5'4'3.212: 3.21.0.z.y.z0:",
  "4.56.7.6'7'8.7: 7.6.54.3(4543)2.3: 7.9.8.7.6.5.43:",
  '3.2.1.0z0: 5.43.2.1.21.0z.0: 4.(4321)0.z.0:',

  'Nihavend', '047O1235', '95<594994999499', '6+8', '', '5+26+8',
  "4.5'4'3.234: 0.z'0'1.2.10: 0.123.4.5'4'3.4:",
  '4.32.1.2: 3.4.5.4323: 4.(4543)0.z0: 2.1.0.z.yx.z0:',
  "4.56.7.6'7'8.7: 7.9.8.7(7876)4: 7.8.9.8.7.65.4:",
  '4.32.1.0z0: 5.4.(4321)0.z.0: 3.2.1.2.1.0z0:',

  'Kürdî', '937F022', '949949994994999', '1+1', '1+1', '4-85+8',
  "0.z'0'1.21.0: z0.12.1.0z0: 0.23.2'1'2.10:",
  "2.3'4'3.21.2: 3.(3432)0.1.0: 3.45.4323: 2.1.0.z.yz0:",
  "3.456.5'6'7.6: 7.8.7.6(6765)3: 6.7.65.43.:",
  '3.2.1.0z0: 5.43.2.1.21.0z.0: 4.(4321)0.z0:',

  'Segâh', 'A27O022y', '859859895<55989', 'z+7', '4-86-6', '3-34+8',
  "0.z'0'1.21.0: 2.1.0z0.1210: yz0.12.1.0z0:",
  "2.3'4'3.212: 0.12.34.3.2: 4.32.1.2.1.0z0: 1.0.zy.z0:",
  "2.345.4'5'6.5: 7.67.8.7.654: 5.7.6.5.(5432)2:",
  '2.1.0z0: 5.4.32.1.0z0: 2.32.1.21.0z.0:',

  'Saba', '926r0211', '9859855<595<55<', '1-23+44+2', '1-43+44+2', '3+4',
  "0.z'0'1.2.32: 2.3'2'1.012: z0.12.3.2.12:",
  '2.3.2.101: 2.(3432)0.1.2: 4.3.2.12: 5.4.3.2.32:',
  "2.345.4'5'6.5.6: 6.7.6.5.(5654)2: 6.5.43.2.32:",
  '2.1.0z0: 4.3.2.1.0z.0: 3.2.1.21.0z0:',

  'Hüzzam', 'A25O122y', '8598595<5985985', 'z+73+34+1', '3+27-8', '3+44-8',
  "0.1.2.3'2'1.2: 2.3'4'3.2.12.32: 0.z'0'1.2.32.1.0:",
  "2.(3432)0.1.0: 2.34.5.4.3.2: 3.2.1.2.1.0z0: 2.1.0.z.y.z0:",
  "2.8.7.65.6'5'4.5: 5.6.7.6.(6765)2: 5.4'5'6.54.3.2:",
  '2.!3.2!1.0z0: 5.4.3.2.1.0z0: 5.!4.3.2!1.21.0z0:',

  'Hicazkâr', '047O2434', '95<55<595<55<59', '5+16-1', '1+12-15+16-2', '5-36-68+89-8',
  "7.8'7'6.78.7: 7.9.8.7.6'7'8.7: 7.6.5.4.56.7:",
  "7.6.54.3.4: 4.(4543)0.z0: 4.5.4.32.3: 4.32.1.0.z0:",
  "7.89.A'9'8.7: 9.8.7.6'7'8.7: 7.A98.7.65.4:",
  '4.32.1.0z0: 7.(7654)2.1.0.z0: 5.4.3.2.1.21.0z0:',
];

// Her makamda geçerli nağmeler; plandaki Z Q G M N Y harfleri sırasıyla:
// zemin, asma karar, güçlü, meyan, geçkili meyan, dönüş
export const NAĞMELER = [
  'D0.>2.1.0: D0&.>3.1.0: D2.>z.0:',
  'G0.>Q1.0: Q0.&2.1.0: D0>Q2.1.0:',
  "D0>G0.1'0'z.0: G0.&.1.0: D0.>G1.0:",
  "G0.>T0.1'2'1.0: T0.&z.0: T0.2.1>z.0: T0.1.2.1>G0:",
  '!T0.>G1.2.1.0: !G0.12.1>3.2.1.0: !T0.1.0>G0.1.0:',
  'T0.>G1.0: T2.1.0>G0.z.0: T0.1.0>G0>Q0:',
];

// Taksimin planları, her seyir için ikişer: çıkıcı, inici-çıkıcı, inici.
// a açılış, c makama özgü, m meyan, r karar nağmesi. Boşluk soluktur; bitişik yazılan nağmeler
// birbirine bağlanır.
export const PLANLAR = [
  'a Zc Q cG Gc Q cM mm N YQ c Zc r', 'a cZ c Qc G cG Mm M NY Gc Q cZ r',
  'a Gc c QZ cG Gm m Mm N Yc Q cQ r', 'a cG Q cZ c GM m Mm NY cG cQ Z r',
  'a mc Gm m Mm N Y Gc cQ Zc c r', 'am c Gc M mM mN Yc Q cG Zc r',
];

// Geçitlerin hücreleri: gidiş yönünde basamak sayısı; z bir geri
export const HÜCRELER = '0 0 00 0z0 012 02 021 0121 10';

// Bir perdenin çevresinde dolanan küçük motifler; her taksim birini süs edinir.
export const SÜSLER = '10z0 z010 1210 z01210 210z0 0z0';

// Çalgıların gövdesi: 48 titreşim kipinin genliği, 108 Hz'den başlayarak sekizde bir sekizli
// arayla (A 0 dB, sonraki her harf 1,5 dB aşağısı): tanbur, ud
export const GÖVDELER = [
  'WWXXSHHQTNOJJEJAEMIJHBABEADBACALLHIGHCEILECQMPPM',
  'ogIVTNEACLEMAAGNGCBNSQJJIPLKLEDJMPLQNMQOQLRPNOIM',
];

// Perdelerin icradaki yeri (rast perdesinden koma) ve adı; en yakınının adı söylenir. Segâhla
// hisar kitaptakinden bir koma aşağıda, sabâ ise hicazdan ayrı durur: böyle çalınırlar.
// Sonuncusu yalnızca bitiş işaretidir.
export const PERDELER = [
  -31, 'kaba çargâh', -22, 'yegâh', -17, 'kaba hisar', -13, 'aşîran', -9, 'acemaşîran', -5, 'ırak',
  0, 'rast', 5, 'zirgüle', 9, 'dügâh', 13, 'kürdî', 16, 'segâh', 22, 'çargâh', 26, 'hicaz',
  29, 'sabâ', 31, 'nevâ', 36, 'hisar', 39, 'dik hisar', 40, 'hüseynî', 44, 'acem', 48, 'eviç',
  53, 'gerdâniye', 58, 'şehnaz', 62, 'muhayyer', 66, 'sünbüle', 70, 'tiz segâh', 75, 'tiz çargâh',
  80, 'tiz hicaz', 84, 'tiz nevâ', 93, 'tiz hüseynî', 999, '',
];
