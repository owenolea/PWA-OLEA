/**
 * scanjrs — Service Worker
 * Estrategias: Cache First para recursos locales, Network First para recursos CDN.
 * Versión optimizada con menor cantidad de líneas.
 */

const CACHE_NAME = 'relevamiento-v6';

const LOCAL_ASSETS = [
  './',
  './index.html',
  './style.css',
  './app.js',
  './manifest.json',
  './js/storage.js',
  './js/map.js',
  './js/geolocation.js',
  './js/ocr.js',
  './icon-192.png',
  './icon-512.png'
];

const OFFLINE_HTML = `
<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>scanjrs — Offline</title>
  <style>
    body {
      background: #0a0f1c;
      color: #e8eaf0;
      font-family: system-ui, -apple-system, sans-serif;
      display: flex;
      align-items: center;
      justify-content: center;
      min-height: 100vh;
      margin: 0;
      padding: 20px;
    }
    .card {
      background: #0e1528;
      border: 1px solid #1e2d50;
      border-top: 3px solid #f5c518;
      padding: 32px;
      border-radius: 12px;
      max-width: 400px;
      text-align: center;
      box-shadow: 0 10px 30px rgba(0, 0, 0, 0.4);
    }
    h1 {
      color: #f5c518;
      font-size: 24px;
      margin: 0 0 16px 0;
    }
    p {
      font-size: 14px;
      line-height: 1.5;
      color: #a0aec0;
      margin: 0 0 24px 0;
    }
    button {
      background: #f5c518;
      color: #0a0f1c;
      border: none;
      padding: 10px 20px;
      border-radius: 8px;
      cursor: pointer;
      font-weight: bold;
      font-size: 14px;
      transition: background 0.2s;
    }
    button:hover {
      background: #fbe063;
    }
  </style>
</head>
<body>
  <div class="card">
    <h1>SIN CONEXIÓN</h1>
    <p>El dispositivo no tiene conexión a Internet. Las funciones locales de escaneo OCR e historial siguen operativas, pero necesita red para cargar mapas y descargar modelos de lenguaje por primera vez.</p>
    <button onclick="window.location.reload()">REINTENTAR ENLACE</button>
  </div>
</body>
</html>
`;

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return cache.addAll(LOCAL_ASSETS);
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys.map(function (key) {
          if (key !== CACHE_NAME) {
            return caches.delete(key);
          }
        })
      );
    })
  );
  self.clients.claim();
});

self.addEventListener('fetch', function (event) {
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);
  const isLocal = url.origin === self.location.origin;

  if (isLocal) {
    // Cache First para recursos locales
    event.respondWith(
      caches.match(event.request).then(function (cached) {
        if (cached) return cached;
        return fetch(event.request).then(function (res) {
          if (res && res.status === 200) {
            const clone = res.clone();
            caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone));
          }
          return res;
        }).catch(function () {
          if (event.request.mode === 'navigate') {
            return new Response(OFFLINE_HTML, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
          }
          return new Response('No disponible offline', { status: 503 });
        });
      })
    );
  } else {
    // Network First para recursos CDNs externos
    event.respondWith(
      fetch(event.request).then(function (res) {
        if (res && res.status === 200) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone));
        }
        return res;
      }).catch(function () {
        return caches.match(event.request).then(function (cached) {
          if (cached) return cached;
          if (event.request.mode === 'navigate') {
            return new Response(OFFLINE_HTML, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
          }
          return new Response('No disponible offline', { status: 503 });
        });
      })
    );
  }
});
