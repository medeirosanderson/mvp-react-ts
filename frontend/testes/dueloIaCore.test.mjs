import test from 'node:test'
import assert from 'node:assert/strict'
import { criarPreparacaoDuelo, escolherOferta, escolherOfertaIA } from '../src/dados/dueloIaCore.mjs'

const cartas = Array.from({ length: 100 }, (_, i) => ({ id: `carta-${i}`, pontosBase: i % 5 + 1,
    custo: i % 4 + 1, tipo: i % 3 ? 'Animal' : 'Vegetação', habitatPrincipal: i % 2 ? 'Árvores' : 'Rocha' }))

test('preparação reserva cartas distintas, duas mãos e ofertas individuais de cinco', () => {
    const estado = criarPreparacaoDuelo(cartas, () => .37)
    assert.equal(estado.pilha.length, 186)
    assert.equal(estado.maoJogador.length, 2)
    assert.equal(estado.maoIA.length, 2)
    assert.equal(estado.ofertaJogador.length, 5)
    assert.equal(estado.ofertaIA.length, 5)
    const todas = [...estado.pilha, ...estado.maoJogador, ...estado.maoIA, ...estado.ofertaJogador, ...estado.ofertaIA]
    assert.equal(new Set(todas.map(copia => copia.idDaCopia)).size, 200)
})

test('seleções independentes completam as mãos e devolvem as quatro recusadas', () => {
    let estado = criarPreparacaoDuelo(cartas, () => .37)
    assert.throws(() => escolherOferta(estado, 'jogador', ['invalida', 'invalida', 'invalida']))
    estado = escolherOferta(estado, 'jogador', estado.ofertaJogador.slice(0, 3).map(copia => copia.idDaCopia))
    estado = escolherOfertaIA(estado)
    assert.equal(estado.maoJogador.length, 5)
    assert.equal(estado.maoIA.length, 5)
    assert.equal(estado.pilha.length, 190)
    assert.equal(new Set([...estado.pilha, ...estado.maoJogador, ...estado.maoIA].map(copia => copia.idDaCopia)).size, 200)
})
