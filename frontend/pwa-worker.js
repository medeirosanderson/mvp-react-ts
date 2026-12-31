/* O build injeta versão e lista de recursos. Nunca armazene respostas de conta/API. */
const CACHE = 'biosdeck-pwa-__VERSION__';
const RECURSOS = __RECURSOS__;
const REVISOES = __REVISOES__;
const META = '/__biosdeck_revisoes__';
async function instalarRecursos() {
    const cache = await caches.open(CACHE);
    const anteriores = [];
    for (const nome of (await caches.keys()).filter(n => n.startsWith('biosdeck-pwa-') && n !== CACHE).reverse()) {
        const antigo = await caches.open(nome);
        let revisoes = {};
        try { revisoes = await (await antigo.match(META))?.json() || {}; } catch { /* versão anterior sem metadados */ }
        anteriores.push({ cache: antigo, revisoes });
    }
    let indice = 0;
    let falha;
    async function carregar() {
        while (indice < RECURSOS.length && !falha) {
            const caminho = RECURSOS[indice++];
            try {
                let resposta;
                if (/\.(?:png|webp|svg|jpe?g)$/.test(caminho)) {
                    for (const antigo of anteriores) {
                        const candidata = await antigo.cache.match(caminho);
                        if (!candidata) continue;
                        let igual = antigo.revisoes[caminho] === REVISOES[caminho];
                        // Migração: as versões já instaladas ainda não guardavam as revisões.
                        if (!igual && !antigo.revisoes[caminho] && REVISOES[caminho]) {
                            const bytes = await candidata.clone().arrayBuffer();
                            const digest = await crypto.subtle.digest('SHA-256', bytes);
                            const hash = Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('');
                            igual = hash === REVISOES[caminho];
                        }
                        if (igual) { resposta = candidata; break; }
                    }
                }
                if (!resposta) resposta = await fetch(caminho, { cache: 'reload' });
                if (!resposta.ok) throw new Error(`Falha ao preparar recurso: ${caminho}`);
                if (caminho !== '/index.html' && resposta.headers.get('content-type')?.includes('text/html')) throw new Error(`Recurso inválido: ${caminho}`);
                await cache.put(caminho, resposta);
            } catch (erro) { falha = erro; }
        }
    }
    // Espera todas as tarefas antes de apagar um cache incompleto.
    await Promise.all(Array.from({ length: 3 }, carregar));
    if (falha) { await caches.delete(CACHE); throw falha; }
    await cache.put(META, new Response(JSON.stringify(REVISOES), { headers: { 'Content-Type': 'application/json' } }));
}
self.addEventListener('install', event => {
    event.waitUntil(instalarRecursos().then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
    event.waitUntil((async () => {
        const chaves = await caches.keys();
        const anteriores = chaves.filter(key => key.startsWith('biosdeck-pwa-') && key !== CACHE);
        await self.clients.claim();
        // Clientes que ainda executam o bundle anterior não conhecem o novo
        // evento de controllerchange. Navegue-os para que recebam o HTML atual.
        if (anteriores.length) {
            const paginas = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
            for (const pagina of paginas) {
                try { void pagina.navigate(pagina.url).catch(() => null); } catch { /* a página pode estar fechando */ }
            }
        }
        await Promise.all(anteriores.map(key => caches.delete(key)));
    })());
});
self.addEventListener('message', event => {
    if (event.data === 'ATIVAR_ATUALIZACAO') self.skipWaiting();
});
self.addEventListener('fetch', event => {
    const request = event.request;
    const url = new URL(request.url);
    if (request.method !== 'GET' || url.origin !== self.location.origin || url.pathname === '/api' || url.pathname.startsWith('/api/')) return;
    if (request.mode === 'navigate') {
        event.respondWith(caches.open(CACHE).then(async cache => {
            try {
                const response = await fetch(request, { cache: 'no-cache' });
                if (response.ok && response.type === 'basic' && response.headers.get('content-type')?.includes('text/html')) {
                    await cache.put('/index.html', response.clone());
                }
                return response;
            } catch {
                const offline = await cache.match('/index.html');
                if (offline) return offline;
                throw new Error('Página offline indisponível');
            }
        }));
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
