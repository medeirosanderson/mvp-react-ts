import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'
const source = readFileSync(new URL('../pwa-worker.js', import.meta.url), 'utf8')
function worker() {
    const eventos = {}
    vm.runInNewContext(source.replace('__VERSION__', 'teste').replace('__RECURSOS__', '[]').replace('__REVISOES__', '{}'), {
        self: { location: { origin: 'https://jogo.test' }, addEventListener: (nome, fn) => eventos[nome] = fn }, URL,
    })
    return eventos
}
test('service worker deixa API, Google e gravações fora do cache', () => {
    const eventos = worker()
    for (const [url, method] of [['https://jogo.test/api/conta/sessao', 'GET'],
        ['https://jogo.test/api/conta/resultados-ia', 'POST'], ['https://accounts.google.com/cliente.js', 'GET']]) {
        eventos.fetch({ request: { url, method }, respondWith: () => assert.fail('Interceptou dados online') })
    }
})
test('manifest instala com identidade estável e janela própria', () => {
    const manifest = JSON.parse(readFileSync(new URL('../public/manifest.webmanifest', import.meta.url), 'utf8'))
    assert.equal(manifest.id, '/')
    assert.equal(manifest.display, 'fullscreen')
    assert.deepEqual(manifest.display_override, ['fullscreen', 'standalone'])
    for (const size of [192, 512]) assert.ok(manifest.icons.some(icon => icon.sizes === `${size}x${size}`))
})


test('navegação prioriza a versão online e usa a instalada sem rede', async () => {
    const eventos = {}, removidos = [], pedidos = []
    let pulou = false, rede = 0
    const cache = { match: async caminho => caminho === '/index.html' ? new Response('jogo local') : undefined }
    vm.runInNewContext(source.replace('__VERSION__', 'teste').replace('__RECURSOS__', '[]').replace('__REVISOES__', '{}'), {
        self: { location: { origin: 'https://jogo.test' }, addEventListener: (n,f) => eventos[n] = f, skipWaiting: () => pulou = true,
            clients: { claim: async () => {}, matchAll: async () => [] } }, URL,
        caches: { open: async () => cache, keys: async () => ['biosdeck-pwa-antiga', 'biosdeck-pwa-teste', 'outro-app'], delete: async k => removidos.push(k) },
        fetch: async () => { rede++; throw new Error('offline') },
    })
    eventos.fetch({ request: { url: 'https://jogo.test/', method: 'GET', mode: 'navigate' }, respondWith: p => pedidos.push(p) })
    assert.equal(await (await pedidos[0]).text(), 'jogo local')
    assert.equal(rede, 1)
    await new Promise((resolve, reject) => eventos.activate({ waitUntil: p => p.then(resolve, reject) }))
    assert.deepEqual(removidos, ['biosdeck-pwa-antiga'])
    assert.equal(pulou, false)
    eventos.message({ data: 'ATIVAR_ATUALIZACAO' })
    assert.equal(pulou, true)
})

test('service worker ativa a versão recém-instalada sem depender da página antiga', async () => {
    const eventos = {}
    let pulou = false, assumiuControle = false
    const cache = { put: async () => {} }
    vm.runInNewContext(source.replace('__VERSION__', 'teste').replace('__RECURSOS__', '[]').replace('__REVISOES__', '{}'), {
        self: { location: { origin: 'https://jogo.test' }, addEventListener: (n,f) => eventos[n] = f,
            skipWaiting: async () => { pulou = true }, clients: { claim: async () => { assumiuControle = true } } }, URL,
        caches: { open: async () => cache, keys: async () => [], delete: async () => true },
        Promise, Response,
    })
    await new Promise((resolve, reject) => eventos.install({ waitUntil: p => p.then(resolve, reject) }))
    await new Promise((resolve, reject) => eventos.activate({ waitUntil: p => p.then(resolve, reject) }))
    assert.equal(pulou, true)
    assert.equal(assumiuControle, true)
})

test('service worker navega clientes antigos ao ativar uma versão nova', async () => {
    const eventos = {}, navegadas = [], removidas = []
    const pagina = { url: 'https://jogo.test/', navigate: async url => { navegadas.push(url) } }
    vm.runInNewContext(source.replace('__VERSION__', 'nova').replace('__RECURSOS__', '[]').replace('__REVISOES__', '{}'), {
        self: { location: { origin: 'https://jogo.test' }, addEventListener: (nome, fn) => eventos[nome] = fn,
            clients: { claim: async () => {}, matchAll: async opcoes => { assert.equal(opcoes.type, 'window'); assert.equal(opcoes.includeUncontrolled, true); return [pagina] } } },
        URL, Promise,
        caches: { keys: async () => ['biosdeck-pwa-antiga', 'biosdeck-pwa-nova'], delete: async chave => { removidas.push(chave); return true } },
    })
    await new Promise((resolve, reject) => eventos.activate({ waitUntil: promessa => promessa.then(resolve, reject) }))
    assert.deepEqual(navegadas, [pagina.url])
    assert.deepEqual(removidas, ['biosdeck-pwa-antiga'])
})
