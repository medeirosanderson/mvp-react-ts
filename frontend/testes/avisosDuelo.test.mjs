import test from 'node:test'
import assert from 'node:assert/strict'
import { avisosDaTransicaoDuelo } from '../src/dados/avisosDuelo.ts'

const momento = (rodada, bloco = 1, fase = 'jogo', clima = 'CALOR') => ({ rodada, bloco, fase, clima })

test('duelo avisa dois turnos antes e não repete ao alternar participantes na mesma rodada', () => {
    assert.equal(avisosDaTransicaoDuelo(momento(8), momento(9)).prazo, null)
    assert.equal(avisosDaTransicaoDuelo(momento(9), momento(10)).prazo.turnos, 2)
    assert.equal(avisosDaTransicaoDuelo(momento(10), momento(10)).prazo, null)
    assert.equal(avisosDaTransicaoDuelo(momento(10), momento(11)).prazo.turnos, 1)
    assert.match(avisosDaTransicaoDuelo(momento(11), momento(12)).prazo.titulo, /Último turno do bloco/)
    assert.match(avisosDaTransicaoDuelo(momento(9, 3), momento(10, 3)).prazo.titulo, /partida termina/)
})

test('clima é apresentado ao iniciar e trocar bloco, sem reaparecer nas ações da rodada', () => {
    assert.equal(avisosDaTransicaoDuelo(momento(1, 1, 'preparacao'), momento(1)).novoClima, 'CALOR')
    assert.deepEqual(avisosDaTransicaoDuelo(momento(12), momento(1, 2, 'jogo', 'CHEIA')), { novoClima: 'CHEIA', prazo: null })
    assert.equal(avisosDaTransicaoDuelo(momento(1), momento(1)).novoClima, null)
    assert.deepEqual(avisosDaTransicaoDuelo(momento(12, 3), momento(12, 3, 'resultado')), { novoClima: null, prazo: null })
})
