import test from 'node:test'
import assert from 'node:assert/strict'
import { criarAntecipador } from '../src/servicos/anteciparCartas.mjs'
const proximoCiclo = () => new Promise(resolve => setImmediate(resolve))
test('antecipa cartas com concorrência limitada e aguarda decodificação antes de liberar vaga', async () => {
    const imagens = [], liberacoes = []
    const carregar = criarAntecipador(() => {
        const imagem = { decode: () => new Promise(resolve => liberacoes.push(resolve)) }
        imagens.push(imagem); return imagem
    }, 2)
    carregar(['mandacaru', 'moco', 'prea', 'mandacaru'])
    assert.equal(imagens.length, 2)
    assert.equal(imagens[0].src, '/cartas/guache-otimizada/mandacaru.webp')
    assert.equal(imagens[0].fetchPriority, 'low')
    imagens[0].onload(); await proximoCiclo()
    assert.equal(imagens.length, 2)
    liberacoes[0](); await proximoCiclo()
    assert.equal(imagens.length, 3)
    carregar(['mandacaru', 'prea'])
    assert.equal(imagens.length, 3)
})
test('falha não bloqueia próximas cartas e permite tentar a imagem novamente', () => {
    const imagens = []
    const carregar = criarAntecipador(() => { const imagem = {}; imagens.push(imagem); return imagem }, 1)
    carregar(['mandacaru', 'moco', '../api/conta'])
    imagens[0].onerror()
    assert.equal(imagens[1].src, '/cartas/guache-otimizada/moco.webp')
    imagens[1].onload()
    carregar(['mandacaru'])
    assert.equal(imagens.length, 3)
})
test('limita a quantidade de imagens decodificadas retidas em memória', () => {
    const imagens = []
    const carregar = criarAntecipador(() => { const imagem = {}; imagens.push(imagem); return imagem }, 1, 1)
    carregar(['mandacaru']); imagens[0].onload()
    carregar(['moco']); imagens[1].onload()
    carregar(['mandacaru'])
    assert.equal(imagens.length, 3)
})
