/* O build injeta versão e lista de recursos. Nunca armazene respostas de conta/API. */
const CACHE = 'biosdeck-pwa-__VERSION__';
const RECURSOS = __RECURSOS__;
self.addEventListener('install', event => {
    event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(RECURSOS)));
});
self.addEventListener('activate', event => {
    event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('biosdeck-pwa-') && key !== CACHE).map(key => caches.delete(key)))));
});
self.addEventListener('message', event => {
    if (event.data === 'ATIVAR_ATUALIZACAO') self.skipWaiting();
});
self.addEventListener('fetch', event => {
    const request = event.request;
    const url = new URL(request.url);
    if (request.method !== 'GET' || url.origin !== self.location.origin || url.pathname === '/api' || url.pathname.startsWith('/api/')) return;
    if (request.mode === 'navigate') {
        event.respondWith(caches.open(CACHE).then(async cache => (await cache.match('/index.html')) || fetch(request)));
        return;
    }
    if (!/\.(?:js|css|png|webp|svg|jpg|jpeg|woff2?|webmanifest)$/.test(url.pathname)) return;
    event.respondWith(caches.open(CACHE).then(async cache => {
        const cached = await cache.match(request);
        if (cached) return cached;
        const response = await fetch(request);
        if (response.ok && response.type === 'basic' && !response.headers.get('content-type')?.includes('text/html')) {
            try { await cache.put(request, response.clone()); } catch { /* quota: continue online */ }
        }
        return response;
    }));
});
