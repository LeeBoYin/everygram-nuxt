// The service worker. The build puts `CONFIG` in front of it, see `index.ts`.
//
// - Pages of the app: from the network. Without a connection, or if the network
//   takes too long, the page stored with this version is used.
// - Code, styles and texts: stored when this version is installed.
// - Small photos: stored when they are shown.
// - Everything else is left to the browser: public pages, sign-in, data.
//
// A new version waits until the app is closed, so an open app never loses the
// files of its own version.

const APP_CACHE_PREFIX = 'everygram-app-';
const APP_CACHE = `${APP_CACHE_PREFIX}${CONFIG.buildId}`;
// also in `utils/local-data.ts`, which removes it when the user signs out
const PHOTO_CACHE = 'everygram-photos';
const MAX_PHOTOS = 500;
// client-only pages only differ in what they preload
const STORED_PAGE = CONFIG.pages[0];
const PAGE_TIMEOUT_MS = 4000;
const DOWNLOADS_AT_ONCE = 6;

const isAppPage = (pathname) =>
    CONFIG.pages.some((page) =>
        page.endsWith('/**')
            ? pathname.startsWith(page.slice(0, -2))
            : pathname === page || pathname === `${page}/`,
    );

const PHOTO_HOSTS = [
    'storage.googleapis.com',
    'firebasestorage.googleapis.com',
];
// their names are never used again for another photo
const isSmallPhoto = ({ hostname, pathname }) =>
    PHOTO_HOSTS.includes(hostname) &&
    /(\/xs|\/sm|-sm)$/.test(pathname.replaceAll('%2F', '/'));

const download = async (path, cacheMode) => {
    const response = await fetch(path, { cache: cacheMode, priority: 'low' });
    if (!response.ok) throw new Error(`${path}: ${response.status}`);
    return response;
};

const storePage = async (cache) => {
    const response = await download(STORED_PAGE, 'reload');
    const html = await response.text();
    // another version was released meanwhile: installed the next time
    if (!html.includes(CONFIG.buildId)) throw new Error('Not this version');
    await cache.put(
        STORED_PAGE,
        new Response(
            // tells the app to look for a new version, see `app-update.client.ts`
            html.replace('<head>', '<head><meta name="stored-page">'),
            { headers: { 'content-type': 'text/html;charset=utf-8' } },
        ),
    );
};

const install = async () => {
    const cache = await caches.open(APP_CACHE);
    await storePage(cache);
    const paths = [...CONFIG.assets, ...CONFIG.images, ...CONFIG.texts];
    const downloadNext = async () => {
        for (let path = paths.pop(); path; path = paths.pop()) {
            // the address of all others changes with their content
            const isImage = CONFIG.images.includes(path);
            const stored = !isImage && (await caches.match(path));
            await cache.put(
                path,
                stored ||
                    (await download(path, isImage ? 'no-cache' : 'default')),
            );
        }
    };
    await Promise.all(Array.from({ length: DOWNLOADS_AT_ONCE }, downloadNext));
};

const activate = async () => {
    const names = await caches.keys();
    await Promise.all(
        names
            .filter(
                (name) =>
                    name.startsWith(APP_CACHE_PREFIX) && name !== APP_CACHE,
            )
            .map((name) => caches.delete(name)),
    );
    await self.clients.claim();
};

// opening a cache would bring it back after it was removed
const getStored = (path, cacheName = APP_CACHE) =>
    caches.match(path, { cacheName, ignoreVary: true });

const getPage = async (request, canTimeOut) => {
    const controller = new AbortController();
    const fromNetwork = fetch(request, { signal: controller.signal }).catch(
        () => undefined,
    );
    const timeout = new Promise((resolve) => {
        if (canTimeOut) setTimeout(resolve, PAGE_TIMEOUT_MS);
    });
    const response = await Promise.race([fromNetwork, timeout]);
    if (response && response.status < 500) return response;
    const stored = await getStored(STORED_PAGE);
    if (!stored) return (await fromNetwork) || Response.error();
    // the browser would let the next request for this page wait for it
    controller.abort();
    return stored;
};

const getAsset = async (request) =>
    (await getStored(request.url)) || fetch(request);

const downloadPhoto = async (url) => {
    // an answer without CORS can't be measured, and takes megabytes of quota
    const options = { mode: 'cors', credentials: 'omit' };
    try {
        return await fetch(url, options);
    } catch {
        // the browser may have kept one that was loaded without CORS
        return fetch(url, { ...options, cache: 'reload' });
    }
};

const storePhoto = async (url, response) => {
    try {
        const cache = await caches.open(PHOTO_CACHE);
        await cache.put(url, response);
        const photos = await cache.keys();
        await Promise.all(
            photos
                .slice(0, Math.max(0, photos.length - MAX_PHOTOS))
                .map((photo) => cache.delete(photo)),
        );
    } catch {
        // no space left: the photo is shown, but not kept
    }
};

const getPhoto = async (event) => {
    const { url } = event.request;
    const stored = await getStored(url, PHOTO_CACHE);
    if (stored) return stored;
    const response = await downloadPhoto(url);
    if (response.ok) {
        event.waitUntil(storePhoto(url, response.clone()));
    }
    return response;
};

self.addEventListener('install', (event) => event.waitUntil(install()));
self.addEventListener('activate', (event) => event.waitUntil(activate()));

self.addEventListener('fetch', (event) => {
    const { request } = event;
    if (request.method !== 'GET') return;
    const url = new URL(request.url);

    if (request.mode === 'navigate') {
        if (url.origin !== self.location.origin) return;
        const isHome = url.pathname === '/';
        if (!isHome && !isAppPage(url.pathname)) return;
        // someone who reloads wants the newest version
        const isReload = ['reload', 'no-cache'].includes(request.cache);
        event.respondWith(getPage(request, !isHome && !isReload));
        return;
    }
    if (url.origin === self.location.origin) {
        if (
            CONFIG.assets.includes(url.pathname) ||
            CONFIG.texts.includes(url.pathname) ||
            CONFIG.images.includes(url.pathname)
        ) {
            event.respondWith(getAsset(request));
        }
        return;
    }
    if (request.destination === 'image' && isSmallPhoto(url)) {
        event.respondWith(getPhoto(event));
    }
});
