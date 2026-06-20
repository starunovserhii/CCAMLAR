// CCAMLR Observer Training — Service Worker
// Обеспечивает работу офлайн после первой загрузки

const CACHE = 'ccamlr-v2';
const ASSETS = [
  '/',
  '/index.html',
  '/manifest.json',
  'https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800&family=Playfair+Display:wght@700;800&display=swap'
];

// Установка — кэшируем всё необходимое
self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE).then(cache => {
      return cache.addAll(ASSETS);
    })
  );
  self.skipWaiting();
});

// Активация — удаляем старые кэши
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

// Запросы — сначала кэш, потом сеть
self.addEventListener('fetch', e => {
  // Пропускаем не-GET запросы
  if (e.request.method !== 'GET') return;

  // Для изображений Unsplash — только сеть
  if (e.request.url.includes('unsplash.com')) {
    e.respondWith(
      fetch(e.request).catch(() => new Response('', { status: 404 }))
    );
    return;
  }

  e.respondWith(
    caches.match(e.request).then(cached => {
      if (cached) return cached;
      return fetch(e.request).then(response => {
        // Кэшируем успешные ответы
        if (response.ok) {
          const clone = response.clone();
          caches.open(CACHE).then(cache => cache.put(e.request, clone));
        }
        return response;
      }).catch(() => {
        // Офлайн — возвращаем главную страницу
        return caches.match('/index.html');
      });
    })
  );
});
