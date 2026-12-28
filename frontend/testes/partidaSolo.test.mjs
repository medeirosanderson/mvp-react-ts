import test from 'node:test'
import assert from 'node:assert/strict'
import { podeContinuarPartidaSolo, resumoTurnoPainelSolo } from '../src/dados/estadoPartidaSolo.ts'

test('partida concluída não oferece continuação, mas partida em andamento oferece', () => {
    assert.equal(podeContinuarPartidaSolo(42, true), false)
    assert.equal(podeContinuarPartidaSolo(42, false), true)
    assert.equal(podeContinuarPartidaSolo(null, false), false)
})
test('o painel apresenta o turno da partida ao retomar em outro bloco', () => {
    assert.equal(resumoTurnoPainelSolo({ blocoAtual: 2, turnoNoBloco: 4, limiteTurnosBlocoSolo: 12 }),
        'Bloco 2 de 3 · Turno 16 de 36')
    assert.equal(resumoTurnoPainelSolo({ blocoAtual: 3, turnoNoBloco: 12, limiteTurnosBlocoSolo: 12 }),
        'Bloco 3 de 3 · Turno 36 de 36')
    assert.equal(resumoTurnoPainelSolo({ blocoAtual: 2, turnoNoBloco: 4 }),
        'Bloco 2 de 3 · Turno 4 do bloco')
})
