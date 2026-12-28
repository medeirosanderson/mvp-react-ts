import test from 'node:test'
import assert from 'node:assert/strict'
import { limitarInicioMao, moverJanelaMao } from '../src/dados/janelaMao.ts'

test('a mão mostra até seis cartas e avança duas de cada vez', () => {
    assert.equal(moverJanelaMao(0, 8, 1), 2)
    assert.equal(moverJanelaMao(2, 8, -1), 0)
    assert.equal(moverJanelaMao(2, 8, 1), 2)
})

test('com sete cartas, a janela avança só até manter seis visíveis', () => {
    assert.equal(moverJanelaMao(0, 7, 1), 1)
    assert.equal(limitarInicioMao(2, 7), 1)
    assert.equal(limitarInicioMao(2, 6), 0)
    assert.equal(moverJanelaMao(0, 6, 1), 0)
    assert.equal(moverJanelaMao(0, 4, 1, 2), 2)
})
