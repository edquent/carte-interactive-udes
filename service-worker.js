const CACHE_NAME = 'carte-udes-v4';

const FILES_TO_CACHE = [
  './',
  './index.html',
  './manifest.json',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
  './assets/icons/house-solid-full.svg',
  './assets/icons/location-crosshairs-solid-full.svg',
  './assets/icons/street-view-solid-full.svg',
  './geojson/Ponctuels.geojson',
  './geojson/Points mesurés.geojson',
  './geojson/Position moyenne.geojson',
  './geojson/Repère de référence.geojson',
  './geojson/Linéaires.geojson',
  './geojson/Surfaciques.geojson',
  './geojson/CEP50.geojson',
  './geojson/2DRMS.geojson',
  './geojson/Distribution directionnelle.geojson'
];

self.addEventListener('install', event => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);

      // Mise en cache des ressources essentielles.
      await cache.addAll(FILES_TO_CACHE);

      // Lecture de la liste des tuiles.
      const response = await fetch('./tile-list.json');
      const tilePaths = await response.json();

      // Préchargement de toutes les tuiles PNG.
      await cache.addAll(tilePaths);

      await self.skipWaiting();
    })()
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys.filter(key => key !== CACHE_NAME)
          .map(key => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const request = event.request;

  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  if (url.origin !== self.location.origin) return;

  event.respondWith(
    caches.match(request).then(cached => {
      if (cached) return cached;

      return fetch(request).then(response => {
        if (response.ok) {
          const copy = response.clone();

          caches.open(CACHE_NAME)
            .then(cache => cache.put(request, copy));
        }

        return response;
      });
    })
  );
});