// Bağlayıcı: birbirini "import" ile çağıran küçük modülleri tek bir betiğe dizer.
//
//   bağla('okuyucu/ana.js')  →  çalıştırılacak tek parça JavaScript
//
// Kod küçültülmez, açıklamalar atılmaz: sayfanın kaynağına bakan, depodaki kodun aynısını okur.
// Her modül kendi adını taşıyan bir işin içine alınır; "import" satırları o işin döndürdüğü
// adlara, "export" sözcükleri dönüş değerine çevrilir. Desteklenen biçimler depoda kullanılan
// kadardır; tanınmayan bir biçim yapımı durdurur.
import { readFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';

const İTHAL = /^import\s+(?:\*\s+as\s+([\p{L}_$][\p{L}\p{N}_$]*)|\{([^}]*)\})\s+from\s+'([^']+)';?[ \t]*(?:\/\/.*)?$/gmu;
const İHRAÇ = /^export\s+(?:async\s+)?(?:function\*?|class)\s+([\p{L}_$][\p{L}\p{N}_$]*)/gmu;
const SABİT_İHRAÇ = /^export\s+const\s+/gmu;
const TOPLU_İHRAÇ = /^export\s*\{([^}]*)\};?[ \t]*$/gmu;

const adlar = (liste) => liste.split(',').map((s) => s.trim()).filter(Boolean)
  .map((s) => s.split(/\s+as\s+/)).map(([ad, takma = ad]) => ({ ad, takma }));

// "const A = 1, B = [2, 3];" bildirimindeki adlar: [A, B]. baş: ilk adın metindeki yeri.
function sabitAdları(metin, baş) {
  const bulunan = [], AD = /[\p{L}_$][\p{L}\p{N}_$]*(?=\s*=)/uy;
  let derin = 0, sırada = true;
  for (let i = baş; i < metin.length; i++) {
    const h = metin[i];
    if (sırada && !/\s/.test(h)) {
      AD.lastIndex = i;
      const m = AD.exec(metin);
      if (!m) throw new Error(`bağlayıcı bu bildirimi tanımıyor: ${metin.slice(baş, baş + 60)}`);
      bulunan.push(m[0]);
      sırada = false;
      i += m[0].length - 1;
    } else if ("'\"`".includes(h)) { while (metin[++i] !== h) if (metin[i] === '\\') i++; }
    else if ('([{'.includes(h)) derin++;
    else if (')]}'.includes(h)) derin--;
    else if (h === ',' && !derin) sırada = true;
    else if (h === ';' && !derin) break;
  }
  return bulunan;
}

// giriş: başlangıç modülünün yolu; kök: adların göreli yazılacağı dizin;
// yerine: { 'göreli/yol.js': 'modülün yerine konacak metin' }
export function bağla(giriş, kök, yerine = {}) {
  const sıra = [], durum = new Map();
  const gez = (yol, kimden) => {
    const ad = relative(kök, yol).replaceAll('\\', '/');
    if (durum.get(ad) === 'bitti') return ad;
    if (durum.get(ad)) throw new Error(`${ad} ile ${kimden} birbirini çağırıyor`);
    durum.set(ad, 'sürüyor');
    let metin = (yerine[ad] ?? readFileSync(yol, 'utf8')).replace(/\r/g, '');
    const dışarı = [];
    metin = metin.replace(İTHAL, (_, bütün, liste, nereden) => {
      if (!nereden.startsWith('.')) throw new Error(`${ad}: dış modül çağrılamaz: ${nereden}`);
      const m = gez(resolve(dirname(yol), nereden), ad);
      const sol = bütün ?? `{ ${adlar(liste).map(({ ad: a, takma }) => (a === takma ? a : `${a}: ${takma}`)).join(', ')} }`;
      return `const ${sol} = modül['${m}'];`;
    });
    metin = metin.replace(SABİT_İHRAÇ, (m, yer, bütünü) => {
      dışarı.push(...sabitAdları(bütünü, yer + m.length).map((a) => ({ ad: a, takma: a })));
      return m.replace(/^export\s+/, '');
    });
    metin = metin.replace(TOPLU_İHRAÇ, (_, liste) => { dışarı.push(...adlar(liste)); return ''; });
    metin = metin.replace(İHRAÇ, (m, a) => { dışarı.push({ ad: a, takma: a }); return m.replace(/^export\s+/, ''); });
    const kalan = metin.match(/^(import|export)\b.*$/m);
    if (kalan) throw new Error(`${ad}: bağlayıcı bu satırı tanımıyor: ${kalan[0]}`);
    if (/<\/script|<!--/i.test(metin)) throw new Error(`${ad}: sayfaya gömülemeyecek bir metin içeriyor`);
    durum.set(ad, 'bitti');
    sıra.push({ ad, metin: metin.trim(), dışarı });
    return ad;
  };
  gez(join(kök, giriş), 'başlangıç');
  return `'use strict';\nconst modül = {};\n` + sıra.map(({ ad, metin, dışarı }) =>
    `\n// ${'='.repeat(90)}\n// ${ad}\n// ${'='.repeat(90)}\n\nmodül['${ad}'] = (() => {\n${metin}\n` +
    `return { ${dışarı.map(({ ad: a, takma }) => (a === takma ? a : `${takma}: ${a}`)).join(', ')} };\n})();\n`).join('');
}
