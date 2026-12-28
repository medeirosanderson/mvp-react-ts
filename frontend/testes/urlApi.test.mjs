import test from 'node:test'
import assert from 'node:assert/strict'
import { fetchApi, montarUrlApi } from '../src/servicos/urlApi.ts'

test('mantém caminhos relativos quando não há URL de API configurada', () => {
    assert.equal(montarUrlApi('/api/status', ''), '/api/status')
})

test('prefixa a URL da API e remove barras duplicadas na junção', () => {
    assert.equal(montarUrlApi('/api/status', 'https://api.biosdeck.example/'), 'https://api.biosdeck.example/api/status')
})

test('fetchApi envia a requisição ao host configurado', async () => {
    const fetchOriginal = globalThis.fetch
    let urlRecebida
    globalThis.fetch = async url => {
        urlRecebida = url
        return new Response('{}', { headers: { 'Content-Type': 'application/json' } })
    }
    try {
        await fetchApi('/api/status', undefined, 'https://api.biosdeck.example/')
        assert.equal(urlRecebida, 'https://api.biosdeck.example/api/status')
    } finally {
        globalThis.fetch = fetchOriginal
    }
})
