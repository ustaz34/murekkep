// Ses telefon hoparlöründen duyulacak kadar gür, kırpılmayacak kadar da kısık mı?
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sistemiDerle, Başsız } from '../araclar/ortak.mjs';

const d = sistemiDerle({ sessiz: true });
const tepe = (bölüm, senaryo) => {
  const b = new Başsız(d).bölümeGit(bölüm);
  b.sesKaydı = true;
  b.senaryo(senaryo);
  return b.sesler.reduce((t, p) => p.reduce((x, y) => Math.max(x, Math.abs(y)), t), 0) / 32768;
};

test('mangala taşı duyulur', () => {
  const t = tepe(5, 'bekle 200; tuş aşağı; tuş giriş; bekle 300');
  assert.ok(t > 0.15 && t < 1, `tepe ${t}`);
});

test('hezarfen rüzgârı duyulur', () => {
  const t = tepe(4, 'bekle 60; tuş giriş; bekle 60; tuş giriş; bekle 300');
  assert.ok(t > 0.12 && t < 1, `tepe ${t}`);
});

test('sazende duyulur', () => {
  const t = tepe(3, 'bekle 300');
  assert.ok(t > 0.2 && t < 1, `tepe ${t}`);
});
