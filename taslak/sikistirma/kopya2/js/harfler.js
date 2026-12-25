// Windows-1254 (Türkçe) ile Unicode arasında çeviri. Mürekkep'in içinde her harf bir bayttır.

const ÜST = '€\x81‚ƒ„…†‡ˆ‰Š‹Œ\x8d\x8e\x8f\x90‘’“”•–—˜™š›œ\x9d\x9eŸ' +
  '\xa0¡¢£¤¥¦§¨©ª«¬\xad®¯°±²³´µ¶·¸¹º»¼½¾¿ÀÁÂÃÄÅÆÇÈÉÊËÌÍÎÏĞÑÒÓÔÕÖ×ØÙÚÛÜİŞßàáâãäåæçèéêëìíîïğñòóôõö÷øùúûüışÿ';

const kodlar = new Map();
[...ÜST].forEach((h, i) => kodlar.set(h.codePointAt(0), 128 + i));

export function bayta(metin) {
  const b = [];
  metin = metin.normalize('NFC');
  for (const h of metin) {
    const k = h.codePointAt(0);
    if (k < 128) b.push(k);
    else if (kodlar.has(k)) b.push(kodlar.get(k));
    else {
      const satır = metin.split('\n').find((s) => s.includes(h));
      throw new Error(`Windows-1254'te olmayan harf: ${h} (U+${k.toString(16)}), şu satırda: ${satır.trim()}`);
    }
  }
  return Uint8Array.from(b);
}

export function metne(baytlar) {
  let s = '';
  for (const b of baytlar) s += b < 128 ? String.fromCharCode(b) : ÜST[b - 128];
  return s;
}

export function harfKodu(harf) {
  const k = harf.codePointAt(0);
  if (k < 128) return k;
  return kodlar.get(k) ?? 0;
}
