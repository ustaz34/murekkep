// Diller: sayfanın hangi dilde konuşacağı. Tarayıcısı Türkçe olmayana İngilizcesi gösterilir;
// köşedeki düğme ikisi arasında geçer; adresin sonundaki ?dil=en de seçer. Makinenin kendisi hep Türkçe konuşur.
import { TR, EN } from './sozler.js';
import { tercih } from './saklama.js';

const DİLLER = { tr: TR, en: EN };
let şimdiki = new URLSearchParams(location.search).get('dil') ?? tercih.al('dil');
if (!DİLLER[şimdiki]) şimdiki = (navigator.languages ?? [navigator.language]).some((d) => /^tr\b/i.test(d)) ? 'tr' : 'en';

export const dil = () => şimdiki;

export function sözcük(ad, değerler = {}) {
  const s = DİLLER[şimdiki][ad];
  if (s === undefined) throw new Error(`sözlükte yok: ${ad}`);
  return typeof s === 'string' ? s.replace(/\{([^}]+)\}/g, (_, d) => değerler[d]) : s;
}

const yerel = () => (şimdiki === 'tr' ? 'tr-TR' : 'en-US');
export const sayı = (n) => n.toLocaleString(yerel());
export const yüzde = (oran) => oran.toLocaleString(yerel(), { style: 'percent' });

// _kalın_ yazıyı <b> yapar; sözlükten başka bir yerden metin almaz.
export function süslü(metin) {
  const p = document.createDocumentFragment();
  metin.split('_').forEach((m, i) => {
    if (i & 1) p.append(Object.assign(document.createElement('b'), { textContent: m }));
    else p.append(m);
  });
  return p;
}

// data-söz: metni; data-etiket: aria-label'ı sözlükten gelen öğeler
export function sayfayıÇevir(kök = document) {
  document.documentElement.lang = şimdiki;
  document.title = sözcük('sayfa.ad');
  for (const o of kök.querySelectorAll('[data-söz]')) o.textContent = sözcük(o.dataset.söz);
  for (const o of kök.querySelectorAll('[data-etiket]')) o.setAttribute('aria-label', sözcük(o.dataset.etiket));
}

export function dilDeğiştir() {
  şimdiki = şimdiki === 'tr' ? 'en' : 'tr';
  tercih.koy('dil', şimdiki);
  // Adresteki ?dil= seçimin önüne geçmesin: yenileyince okurun son seçtiği dil kalsın.
  const a = new URL(location.href);
  if (a.searchParams.has('dil')) { a.searchParams.delete('dil'); history.replaceState(history.state, '', a); }
  sayfayıÇevir();
}
