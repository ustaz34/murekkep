// Çevrimdışı: sayfa bir kez açıldıktan sonra internet olmadan da açılır.
//
// Dosyalar açılışta saklanır ve hep saklanandan verilir; yazdırılacak kâğıt büyükçedir, ancak
// istenince indirilip saklanır. Site yenilenince bu dosyanın sürümü (dosyaların özeti) değişir;
// tarayıcı yenisini arkada indirir, bir sonraki açılışta o görünür.
const SÜRÜM = 'murekkep-fdf469174f33', DOSYALAR = ['./', 'ikon-180.png', 'ikon-192.png', 'ikon-512.png', 'manifest.webmanifest'], İSTENİNCE = ['murekkep.pdf'];

self.addEventListener('install', (e) => e.waitUntil((async () => {
  const d = await caches.open(SÜRÜM);
  await d.addAll(DOSYALAR.map((a) => new Request(a, { cache: 'reload' })));
  await self.skipWaiting();
})()));

self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const ad of await caches.keys()) if (ad.startsWith('murekkep-') && ad !== SÜRÜM) await caches.delete(ad);
  await self.clients.claim();
})()));

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== self.location.origin) return;
  e.respondWith((async () => {
    const d = await caches.open(SÜRÜM), aranan = e.request.url.replace(/index\.html(?=$|[?#])/, '');
    const saklanan = await d.match(aranan, { ignoreSearch: true });
    if (saklanan) return saklanan;
    const yanıt = await fetch(e.request);
    if (yanıt.status === 200 && İSTENİNCE.some((ad) => aranan.endsWith(`/${ad}`))) e.waitUntil(d.put(aranan, yanıt.clone()));
    return yanıt;
  })());
});
