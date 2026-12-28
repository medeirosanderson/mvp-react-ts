import assert from 'node:assert/strict'
import test from 'node:test'
import { efeitoHabitatAtivo } from '../src/dados/efeitoHabitat.ts'

test('o efeito ativo de habitat descreve só os bônus presentes na contagem atual', () => {
    const esperado = [
        [2, 'o grupo concede +1 energia por turno no total.'],
        [3, 'o grupo concede +1 energia por turno no total.'],
        [4, 'o grupo concede +1 energia por turno no total e +1 ponto por carta.'],
        [5, 'o grupo concede +2 energia por turno no total e +1 ponto por carta.'],
        [6, 'o grupo concede +2 energia por turno no total e +2 pontos por carta.'],
    ]

    for (const [quantidade, resumo] of esperado) {
        const efeito = efeitoHabitatAtivo(quantidade, 'Rocha')
        assert.ok(efeito, `deveria existir efeito ativo com ${quantidade} cartas`)
        assert.equal(efeito.descricao, `${quantidade} cartas compartilham o habitat principal Rocha: ${resumo}`)
        assert.equal(efeito.descricao.includes('carta revelada'), false)
    }
})

test('um grupo abaixo de duas cartas não tem bônus ativo de habitat', () => {
    assert.equal(efeitoHabitatAtivo(1, 'Rocha'), null)
    assert.equal(efeitoHabitatAtivo(2, null), null)
})
