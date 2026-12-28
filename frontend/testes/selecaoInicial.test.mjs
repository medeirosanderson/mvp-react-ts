import test from 'node:test'
import assert from 'node:assert/strict'
import { alternarCartaDaEscolha } from '../src/dados/selecaoInicial.ts'

test('a seleção permanece independente da carta em foco e pode ser removida', () => {
    const primeira = alternarCartaDaEscolha([], 'carta-1', 2)
    const segunda = alternarCartaDaEscolha(primeira, 'carta-3', 2)

    assert.deepEqual(segunda, ['carta-1', 'carta-3'])
    assert.deepEqual(alternarCartaDaEscolha(segunda, 'carta-5', 2), segunda)
    assert.deepEqual(alternarCartaDaEscolha(segunda, 'carta-1', 2), ['carta-3'])
    assert.deepEqual(alternarCartaDaEscolha(['carta-3'], 'carta-5', 2), ['carta-3', 'carta-5'])
})

test('o agente da história pode escolher três cartas, mas não uma quarta', () => {
    let escolhidas = []
    for (const id of ['carta-1', 'carta-2', 'carta-3']) {
        escolhidas = alternarCartaDaEscolha(escolhidas, id, 3)
    }

    assert.deepEqual(escolhidas, ['carta-1', 'carta-2', 'carta-3'])
    assert.deepEqual(alternarCartaDaEscolha(escolhidas, 'carta-4', 3), escolhidas)
    assert.deepEqual(alternarCartaDaEscolha(escolhidas, 'carta-2', 3), ['carta-1', 'carta-3'])
})
