/* sw.js - internetsiz ishlash uchun oddiy xizmat ishchisi (service worker).
 *
 * Usul: "avval tarmoq, bo'lmasa xotira". Internet bor paytda doim eng yangi fayllar olinadi
 * (eski nusxa qolib ketmaydi), internet yo'q paytda oxirgi saqlangan nusxa ochiladi.
 * Foydalanuvchi ma'lumotlari bu yerda emas, brauzerning localStorage'ida saqlanadi.
 *
 * Fayl ro'yxati o'zgarsa yoki katta yangilanish bo'lsa, VERSION ni oshiring.
 */
const VERSION = '1.3.0';
const CACHE = 'moliyaviy-reja-' + VERSION;

const SHELL = [
  './',
  'index.html',
  'manifest.webmanifest',
  'css/app.css',
  'js/app.js',
  'js/calc.js',
  'js/charts.js',
  'js/defaults.js',
  'js/format.js',
  'js/group.js',
  'js/ledger.js',
  'js/native.js',
  'js/sample-data.js',
  'js/store.js',
  'js/ui.js',
  'js/years.js',
  'js/views/shared.js',
  'js/views/home.js',
  'js/views/month.js',
  'js/views/oneoff.js',
  'js/views/ledger.js',
  'js/views/plan.js',
  'js/views/goals.js',
  'js/views/debts.js',
  'js/views/settings.js',
  'js/views/year.js',
  'icons/icon.svg',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png',
  'icons/apple-touch-icon.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('moliyaviy-reja-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;       // tashqi saytlarga tegmaymiz
  if (url.pathname.includes('/excel/')) return;          // katta Excel fayllar xotiraga olinmaydi

  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.ok && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put(req, copy));
        }
        return res;
      })
      .catch(() =>
        caches.match(req, { ignoreSearch: true }).then((hit) => hit || (req.mode === 'navigate' ? caches.match('index.html') : Response.error()))
      )
  );
});
