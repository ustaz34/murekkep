// Komut sayacı (yalnız geliştirirken): motor.mjs'yi çözümler, her temel öbeğe sayaç ekler ve
// bir karenin Mürekkep makinesinde kabaca kaç komut süreceğini işlev işlev döker.
//   node say.mjs <acorn paketinin yolu> [kare adları]
// Maliyet modeli (üç işlenenli, bol yazmaçlı 32 bit makine):
//   işleç, kaydırma, mf (mulfix), bölme .............. 1
//   yerel değişken okuma/yazma ........................ 0 (yazmaçta); düz kopya 1
//   modül düzeyindeki değişken okuma/yazma ............ 1 (bellek)
//   dizi ögesi okuma/yazma ............................ 2 (ölçekle + eriş)
//   karşılaştırıp dallanma ............................ 1; döngü dönüşü 1
//   işlev çağrısı ..................................... bağımsız değişken sayısı + 4
//   32768'den büyük sabit ............................. 1; dizi doldurma (fill) 1
import { readFileSync, writeFileSync, mkdtempSync, copyFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const burasi = dirname(fileURLToPath(import.meta.url));
const OZ = { mf: 1, bol: 1, mutlak: 2 };                 // tek komutluk (ya da satır içi) işlevler

export async function donusturVeYukle(acornYolu, dosyalar = ['motor.mjs']) {
  const acorn = await import(pathToFileURL(join(acornYolu, 'dist', 'acorn.mjs')).href);
  const yer = mkdtempSync(join(tmpdir(), 'say-'));
  copyFileSync(join(burasi, 'dunya.mjs'), join(yer, 'dunya.mjs'));
  const adlar = [];
  for (const d of dosyalar) writeFileSync(join(yer, d), donustur(acorn, readFileSync(join(burasi, d), 'utf8'), adlar));
  globalThis.$say = new Float64Array(400);
  return { yer, adlar, mod: await import(pathToFileURL(join(yer, dosyalar[0])).href) };
}
function donustur(acorn, kaynak, adlar) {
  const agac = acorn.parse(kaynak, { ecmaVersion: 'latest', sourceType: 'module' });
  const ekler = [], genel = new Set(), sabit = new Set();
  const ekle = (yer, metin, once = 0) => ekler.push([yer, once, ekler.length, metin]);
  for (const s of agac.body) {
    const v = s.type === 'ExportNamedDeclaration' ? s.declaration : s;
    if (v?.type === 'VariableDeclaration') for (const x of v.declarations) (v.kind === 'const' ? sabit : genel).add(x.id.name);
  }
  let no = 0, yerel;
  const S = (n) => `$say[${no}]+=${n}`;
  const bellekte = (ad) => genel.has(ad) && !yerel.has(ad);
  // ifade maliyeti; koşullu parçalara kendi sayaçları eklenir
  function M(d, kosul) {
    if (!d) return 0;
    switch (d.type) {
      case 'Literal': return typeof d.value === 'number' && Math.abs(d.value) > 32768 ? 1 : 0;
      case 'Identifier': return bellekte(d.name) ? 1 : 0;
      case 'MemberExpression':
        if (!d.computed) return d.property.name === 'length' || d.object.type === 'Identifier' && /^[A-Z]$/.test(d.object.name) ? 1 : 1;
        return M(d.property) + (d.object.type === 'Identifier' ? 0 : M(d.object)) + (d.property.type === 'Literal' ? 1 : 2);
      case 'UnaryExpression': return M(d.argument) + (d.operator === '!' || d.argument.type === 'Literal' ? 0 : 1);
      case 'UpdateExpression': return d.argument.type === 'Identifier' ? (bellekte(d.argument.name) ? 3 : 1) : 2 * M(d.argument) + 1;
      case 'BinaryExpression': {
        if (d.operator === '|' && d.right.type === 'Literal' && d.right.value === 0) return M(d.left);
        return M(d.left) + M(d.right) + 1;
      }
      case 'LogicalExpression': { sar(d.right, M(d.right, true) + basit(d.right)); return M(d.left, true) + basit(d.left); }
      case 'ConditionalExpression': {
        sar(d.consequent, M(d.consequent) + 1); sar(d.alternate, M(d.alternate) + 1);
        return M(d.test, true) + basit(d.test);
      }
      case 'AssignmentExpression': {
        let m = M(d.right);
        const h = d.left;
        if (h.type === 'Identifier') {
          if (d.operator !== '=') m += 1 + (bellekte(h.name) ? 2 : 0);
          else if (bellekte(h.name)) m += 1;
          else if (/Literal|Identifier/.test(d.right.type)) m += 1;
        } else m += M(h) + (d.operator !== '=' ? 3 : 0);
        return m;
      }
      case 'CallExpression': {
        let m = 0;
        for (const a of d.arguments) m += M(a);
        const f = d.callee;
        if (f.type === 'MemberExpression') {
          if (f.property.name === 'imul') return m + 1;
          if (f.property.name === 'charCodeAt') return m + 2;
          if (f.property.name === 'fill') return m + 1;
          return m + 1;
        }
        return m + (OZ[f.name] ?? d.arguments.length + 4);
      }
      case 'SequenceExpression': return d.expressions.reduce((t, e) => t + M(e), 0);
      default: return 0;
    }
  }
  const basit = (t) => (t.type === 'BinaryExpression' && /^[<>=!]/.test(t.operator) || t.type === 'LogicalExpression' ? 0 : 1);
  function sar(d, n) { ekle(d.start, `(${S(n)},`, 0); ekle(d.end, ')', 1); }
  function gövde(d, n) {                                 // deyimi { sayaç; deyim } yap
    if (d.type === 'BlockStatement') { ekle(d.start + 1, S(n) + ';'); d.body.forEach(D); }
    else { ekle(d.start, `{${S(n)};`); D(d); ekle(d.end, '}', 2); }
  }
  function V(v) { let m = 0; for (const x of v.declarations) if (x.init) { yerel.add(x.id.name); m += M(x.init) + (/Literal|Identifier/.test(x.init.type) ? 1 : 0); } else yerel.add(x.id.name); return m; }
  function D(d) {
    switch (d.type) {
      case 'VariableDeclaration': { const n = V(d); if (n) ekle(d.start, S(n) + ';'); break; }
      case 'ExpressionStatement': { const n = M(d.expression); if (n) ekle(d.start, S(n) + ';'); break; }
      case 'ReturnStatement': { const n = M(d.argument); if (n) ekle(d.start, S(n) + ';'); break; }
      case 'IfStatement': ekle(d.start, S(M(d.test, true) + basit(d.test)) + ';'); gövde(d.consequent, 0); if (d.alternate) gövde(d.alternate, 0); break;
      case 'WhileStatement': gövde(d.body, M(d.test, true) + basit(d.test)); break;
      case 'DoWhileStatement': gövde(d.body, M(d.test, true) + basit(d.test)); break;
      case 'ForStatement': {
        const a = d.init ? (d.init.type === 'VariableDeclaration' ? V(d.init) : M(d.init)) : 0;
        ekle(d.start, S(a + 1) + ';');
        gövde(d.body, (d.test ? M(d.test, true) + basit(d.test) : 0) + (d.update ? M(d.update) : 0) + (d.test ? 0 : 1)); break;
      }
      case 'BlockStatement': d.body.forEach(D); break;
      default: break;
    }
  }
  for (const s of agac.body) {
    const f = s.type === 'ExportNamedDeclaration' ? s.declaration : s;
    if (f?.type !== 'FunctionDeclaration') continue;
    no = adlar.length; adlar.push(f.id.name);
    yerel = new Set(f.params.map((p) => p.name));
    (function topla(d) { if (!d || typeof d !== 'object') return; if (d.type === 'VariableDeclarator') yerel.add(d.id.name); for (const k in d) if (typeof d[k] === 'object') topla(d[k]); })(f.body);
    if (f.id.name in OZ) continue;
    gövde(f.body, 1);
  }
  ekler.sort((a, b) => b[0] - a[0] || b[1] - a[1] || b[2] - a[2]);
  let c = kaynak;
  for (const [y, , , m] of ekler) c = c.slice(0, y) + m + c.slice(y);
  return c;
}
