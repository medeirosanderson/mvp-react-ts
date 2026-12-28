import test from 'node:test'
import assert from 'node:assert/strict'
import { acaoTrocaManual } from '../src/dados/acaoTrocaManual.ts'

test('o mesmo controle inicia, cancela ou confirma a troca sem criar outro botão', () => {
    assert.equal(acaoTrocaManual(false, 0), 'iniciar')
    assert.equal(acaoTrocaManual(true, 0), 'cancelar')
    assert.equal(acaoTrocaManual(true, 1), 'cancelar')
    assert.equal(acaoTrocaManual(true, 2), 'confirmar')
})
