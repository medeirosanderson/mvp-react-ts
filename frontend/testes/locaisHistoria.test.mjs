import test from 'node:test'
import assert from 'node:assert/strict'
import { localDaMissao, missoesDoLocal } from '../src/dados/locaisHistoria.ts'

test('cada local apresenta apenas seu bloco de missões', () => {
    const missoes = Array.from({ length: 19 }, (_, i) => ({ id: `missao-${i + 1}` }))
    assert.deepEqual(missoesDoLocal(missoes, 'centro').map(m => m.id), missoes.slice(0, 5).map(m => m.id))
    assert.deepEqual(missoesDoLocal(missoes, 'serra').map(m => m.id), missoes.slice(5, 9).map(m => m.id))
    assert.deepEqual(missoesDoLocal(missoes, 'mata').map(m => m.id), missoes.slice(9, 14).map(m => m.id))
    assert.deepEqual(missoesDoLocal(missoes, 'aberta').map(m => m.id), missoes.slice(14, 19).map(m => m.id))
    assert.equal(localDaMissao('missao-6'), 'serra')
    assert.equal(localDaMissao('missao-10'), 'mata')
    assert.equal(localDaMissao('missao-15'), 'aberta')
})
