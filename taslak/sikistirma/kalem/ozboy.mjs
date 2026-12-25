// Özellik kodunun gerçek boyu ve her parçanın çıkarılınca kazandırdığı
import { Derleyici, dök } from '/home/user/murekkep/js/derleyici.js';
const S = `iş f(t, p, son, l, karma, d, s)
    satır = p; önceki = p - 1; @EŞ@eş = 0; öz = 0@@; @T2@iz = l@@
    döngü p < son
        t['D'] = t['D'] << 3 | s
        @KB@t['B'] += 1@@
        @KB@eğer s: t['B'] = 0@@
        eğer s < 3
            @FW@t['S'] = 0@@
            @IM@eğer s: t['I'] = t['I'] << 8 | d@@
        yoksa
            eğer değil t['S']: @H@t['V'] = t['U']; t['U'] = 0@@; @IM@t['I'] <<= 8@@
            @FW@t['S'] = (t['S'] + (d | 32)) * karma@@
        @H@t['U'] = (t['U'] + d) * karma@@
        @H1@t['V'] = (t['V'] + d) * karma@@
        @S1@t['1'] = s@@
        @S2@t['2'] = t['D'] << 26@@
        @S6@t['6'] = t['D'] << 14@@
        @IM1@t['J'] = t['I'] << 24@@
        @IM2@t['K'] = t['I'] << 16@@
        @C4@t['4'] = d >> 4@@
        eğer d == '"': t['K'] ^= 2
        eğer d == '#': t['K'] |= 1
        @DER@eğer d == '(' veya d == '[': t['L'] += 1@@
        @DER@eğer d == ')' veya d == ']': t['L'] -= 1@@
        @T2@iz[0] = iz[0] << 8 | d@@
        @T2@iz = l + (d << 8 | t['b']) * 4@@
        @T2@t['T'] = iz[0] << 24@@
        @EŞ@öz = (öz + d) * karma << 6@@
        @EŞ@a = l + (öz >>> 16) * 4@@
        @EŞ@eğer eş{0} == d: eş += 1 yoksa: eş = a[0]@@
        @EŞ@a[0] = p@@
        @EŞ@t['G'] = eş{0}@@
        p += 1
        eğer d == 10: önceki = satır; satır = p; t['K'] = 256@DER@; t['L'] = 0@@
        @ÜST@t['Ü'] = önceki{p - satır}@@
        @ÜST2@t['Ü'] = önceki{p - satır} << 8 | önceki{p - satır + 1}@@
`;
const kur = (at) => { let m = S; for (const a of at) m = m.replace(new RegExp(`@${a}@.*?@@`, 'g'), ''); m = m.replace(/@[^@\n]+@(.*?)@@/g, '$1').split('\n').filter((x) => x.trim()).join('\n').replace(/: *; */g, ': ').replace(/(eğer değil t\['S'\]): *$/m, '$1: geç').replace(/; *$/gm, ''); const d = new Derleyici({ kod: 0x20, veri: 0x7000, genel: 0x4000 }); d.derle('#: x\n' + m + '\n'); if (d.Hata) { console.log(m, d.Hata); return NaN; } return d.Kod; };
const t = kur(['ÜST2']); console.log('toplam (çerçeveyle)', t);
for (const a of ['KB', 'FW', 'IM', 'H', 'H1', 'S1', 'S2', 'S6', 'IM1', 'IM2', 'C4', 'DER', 'T2', 'EŞ', 'ÜST']) console.log(a, t - kur(['ÜST2', a]));
console.log('ÜST2 farkı', kur(['ÜST']) - t);
