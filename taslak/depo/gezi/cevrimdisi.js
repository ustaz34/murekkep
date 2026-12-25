// Çevrimdışı: sayfa bir kez açıldıktan sonra internet olmadan da açılır.
//
// Dosyalar açılışta saklanır ve hep saklanandan verilir. Site yenilenince bu dosyanın sürümü
// (dosyaların özeti) değişir; tarayıcı yenisini arkada indirir, bir sonraki açılışta o görünür.
const SÜRÜM = 'murekkep-1a5535eb355a', DOSYALAR = ['murekkep.pdf', './', 'rontgen.html', 'ikon-180.png', 'ikon-192.png', 'ikon-512.png', 'manifest.webmanifest'];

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
    return await d.match(aranan, { ignoreSearch: true }) ?? fetch(e.request);
  })());
});
