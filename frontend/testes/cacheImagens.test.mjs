import test from 'node:test'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import { webcrypto } from 'node:crypto'
import { readFileSync } from 'node:fs'
const fonte = readFileSync(new URL('../pwa-worker.js', import.meta.url), 'utf8')
const hash = async texto => Buffer.from(await webcrypto.subtle.digest('SHA-256', new TextEncoder().encode(texto))).toString('hex')
async function instalar({ antiga = 'arte original', nova = 'arte original', falhar = false } = {}) {
    const url = '/cartas/guache-otimizada/mandacaru.webp', eventos = {}, baixados = []
    const stores = new Map([['biosdeck-pwa-anterior', new Map([[url, new Response(antiga)]])]])
    const abrir = async nome => {
        if (!stores.has(nome)) stores.set(nome, new Map())
        const dados = stores.get(nome)
        return { match: async key => dados.get(key)?.clone(), put: async (key, valor) => dados.set(key, valor.clone()),
            addAll: async urls => { for (const u of urls) { baixados.push(u); dados.set(u, new Response(nova)) } } }
    }
    const revisoes = { [url]: await hash(nova) }
    vm.runInNewContext(fonte.replace('__VERSION__', 'nova').replace('__RECURSOS__', JSON.stringify([url])).replace('__REVISOES__', JSON.stringify(revisoes)), {
        self: { location: { origin: 'https://jogo.test' }, addEventListener: (n,f) => eventos[n] = f,
            skipWaiting: async () => {} },
        crypto: webcrypto, Response, URL,
        caches: { open: abrir, keys: async () => [...stores.keys()], delete: async nome => stores.delete(nome) },
        fetch: async u => { baixados.push(u); if (falhar) throw new Error('offline'); return new Response(nova) },
    })
    const tarefa = new Promise((resolve,reject) => eventos.install({ waitUntil: p => p.then(resolve,reject) }))
    if (falhar) await assert.rejects(tarefa, /offline/); else await tarefa
    return { baixados, stores, url }
}
test('atualização reaproveita arte idêntica do cache anterior, inclusive na migração sem metadados', async () => {
    const r = await instalar()
    assert.deepEqual(r.baixados, [])
    assert.equal(await r.stores.get('biosdeck-pwa-nova').get(r.url).text(), 'arte original')
})
test('imagem modificada é baixada novamente, sem servir a arte antiga', async () => {
    const r = await instalar({ nova: 'arte revisada' })
    assert.deepEqual(r.baixados, [r.url])
    assert.equal(await r.stores.get('biosdeck-pwa-nova').get(r.url).text(), 'arte revisada')
})
test('atualização interrompida preserva cache anterior e remove a cópia incompleta', async () => {
    const r = await instalar({ nova: 'arte revisada', falhar: true })
    assert.ok(r.stores.has('biosdeck-pwa-anterior'))
    assert.equal(r.stores.has('biosdeck-pwa-nova'), false)
})
