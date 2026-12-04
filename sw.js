// خليلي - Service Worker: يخلي التطبيق يشتغل أوفلاين ويعرض الإشعارات
const CACHE = 'khalil-final-v1';
const SHELL = [
  './', './index.html', './css/index.css', './js/app.js', './js/calc.js', './js/cities.js', './js/i18n.js',
  './data/adhkar.js', './data/seerah.js', './data/hadiths.json',
  './assets/chime.mp3', './assets/scene-dawn.webp', './assets/scene-day.webp', './assets/scene-dusk.webp',
  './assets/avatar_brother_1.png', './assets/avatar_brother_2.png', './assets/avatar_sister_1.png', './assets/avatar_sister_2.png',
  './assets/icon-192.png', './assets/icon-512.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  // ملفات التطبيق: من الكاش أولاً. أي حاجة تانية (زي القرآن): من الشبكة.
  if (url.origin === self.location.origin) {
    e.respondWith(
      caches.match(e.request).then((hit) => hit || fetch(e.request).then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copy));
        return res;
      })),
    );
  }
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil((async () => {
    const list = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    if (list.length) return list[0].focus();
    return self.clients.openWindow('./index.html');
  })());
});
