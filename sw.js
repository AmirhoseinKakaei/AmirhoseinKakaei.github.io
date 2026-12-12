self.addEventListener('install', event => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const cacheNames = await caches.keys();
    await Promise.all(cacheNames.map(name => caches.delete(name)));
    await self.registration.unregister();

    const clients = await self.clients.matchAll({
      type: 'window',
      includeUncontrolled: true
    });

    await Promise.all(clients.map(client => {
      const url = new URL(client.url);
      url.searchParams.set('fresh', String(Date.now()));
      return client.navigate(url.href).catch(() => {});
    }));
  })());
});
