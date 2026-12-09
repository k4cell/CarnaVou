// O service worker de segurança do Angular (a cópia de @angular/service-worker/safety-worker.js), no
// lugar do ngsw-worker.js do endereço antigo: o celular de quem abriu ou instalou o CarnaVou pelo
// github.io troca o service worker antigo por este, que apaga a cópia guardada do app e se desliga.
// Daí em diante, o endereço antigo abre o index.html/404.html daqui, que manda para o carnavou.app.

/**
 * @license
 * Copyright Google LLC All Rights Reserved.
 *
 * Use of this source code is governed by an MIT-style license that can be
 * found in the LICENSE file at https://angular.dev/license
 */

// tslint:disable:no-console

self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());

  event.waitUntil(
    self.registration.unregister().then(() => {
      console.log('NGSW Safety Worker - unregistered old service worker');
    }),
  );

  event.waitUntil(
    caches.keys().then((cacheNames) => {
      const ngswCacheNames = cacheNames.filter((name) => /^ngsw:/.test(name));
      return Promise.all(ngswCacheNames.map((name) => caches.delete(name)));
    }),
  );
});
