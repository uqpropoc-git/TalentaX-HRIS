/**
 * ============================================================================
 * TALENTAX HRIS - SERVICE WORKER (PWA & TWA APK READY)
 * ============================================================================
 * Strategi:
 * - App Shell (HTML, CSS, JS, Manifest, Icons): Network-First dengan fallback cache
 *   agar update di GitHub Pages langsung aktif saat online, namun tetap cepat.
 * - API Google Apps Script (script.google.com) & request POST: Network-Only
 *   (tidak pernah di-cache agar absensi, GPS, cuti & payroll selalu real-time).
 */

var CACHE_NAME = 'talentax-hris-v2.0.1';
var APP_SHELL = [
  './',
  './index.html',
  './style.css',
  './app.js',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return cache.addAll(APP_SHELL);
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
  var req = event.request;

  // Jangan pernah cache request selain GET (misal POST ke GAS)
  if (req.method !== 'GET') return;

  var url = new URL(req.url);

  // Bypass API GAS, Google Drive/lh3, dan peta tile OpenStreetMap
  if (
    url.hostname.indexOf('script.google.com') !== -1 ||
    url.hostname.indexOf('script.googleusercontent.com') !== -1 ||
    url.hostname.indexOf('tile.openstreetmap.org') !== -1
  ) {
    return;
  }

  // Untuk navigasi & aset lokal: Network-First
  if (url.origin === self.location.origin) {
    event.respondWith(
      fetch(req)
        .then(function (networkResponse) {
          if (networkResponse && networkResponse.status === 200) {
            var clone = networkResponse.clone();
            caches.open(CACHE_NAME).then(function (cache) {
              cache.put(req, clone);
            });
          }
          return networkResponse;
        })
        .catch(function () {
          return caches.match(req).then(function (cached) {
            return cached || caches.match('./index.html');
          });
        })
    );
  }
});
