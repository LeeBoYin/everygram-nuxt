// Published instead of `worker.js` when `SERVICE_WORKER=off`: removes the
// worker and its files from every device that has them.
self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (event) => {
    event.waitUntil(
        (async () => {
            const names = await caches.keys();
            await Promise.all(
                names
                    .filter((name) => name.startsWith('everygram-'))
                    .map((name) => caches.delete(name)),
            );
            await self.registration.unregister();
        })(),
    );
});
