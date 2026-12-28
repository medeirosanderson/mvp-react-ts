import test from 'node:test'
import assert from 'node:assert/strict'
import { energiaRodapeCarta } from '../src/dados/energiaRodapeCarta.ts'

test('energia da carta e da sinergia aparece somada em um único indicador', () => {
    const resultado = energiaRodapeCarta(1, 1)
    assert.equal(resultado.total, 2)
    assert.equal(resultado.texto, '+2')
    assert.match(resultado.descricao, /1 da carta e 1 da sinergia compartilhada/)
})

test('mantém um único indicador para bônus de energia vindos de uma só fonte', () => {
    assert.equal(energiaRodapeCarta(0, 2).texto, '+2')
    assert.equal(energiaRodapeCarta(1, 0).texto, '+1')
    assert.equal(energiaRodapeCarta(0, 0).texto, '—')
})
