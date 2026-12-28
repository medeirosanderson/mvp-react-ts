import test from 'node:test'
import assert from 'node:assert/strict'
import { falasMissoes, falasAlternativas } from '../src/dados/falasMissoesHistoria.ts'

test('a missão 2 apresenta três falas distintas para qualquer personagem', () => {
    const falas = falasMissoes['missao-2']
    assert.equal(falas.length, 3)
    for (const textoFinal of Object.values(falasAlternativas['missao-2'])) {
        assert.equal(new Set([falas[0].texto, falas[1].texto, textoFinal]).size, 3)
        assert.match(textoFinal, /armazenamento renovável/)
        assert.match(textoFinal, /30 pontos/)
    }
})

test('o diálogo da missão 5 explica as duas rotas e a permanência das cartas', () => {
    const falas = falasMissoes['missao-5']
    assert.match(falas[1].texto, /Rota A:.*dois combos diferentes ativos/)
    for (const textoFinal of Object.values(falasAlternativas['missao-5'])) {
        assert.match(textoFinal, /Rota B:.*mesmo predador após quatro alimentações/)
        assert.match(textoFinal, /permanecer no ecossistema/)
    }
})
