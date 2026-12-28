import assert from 'node:assert/strict'
import test from 'node:test'
import { avisosAposJogada, DURACAO_AVISO_PARTIDA, fontesEnergiaPorTurno } from '../src/dados/avisosBonusCampo.ts'

function carta(idCarta, { posicao = 0, bonusPontos = 0, habitatPrincipal = 'Árvores', climas = ['Chuva'] } = {}) {
    return { idCarta, posicao, bonusPontos, carta: { nome: idCarta, habitatPrincipal, climas } }
}

function estado(vegetacaoEmCampo, animaisEmCampo, eventoClimaticoAtual = 'TEMPORAL') {
    return { vegetacaoEmCampo, animaisEmCampo, eventoClimaticoAtual, camposVegetacaoAfetados: [0], camposAnimaisAfetados: [0] }
}

test('avisa todos os beneficiados e empilha clima, combo e energia na carta que ganhou os três', () => {
    const umbuzeiro = carta('umbuzeiro')
    const quati = carta('quati', { bonusPontos: 5 })
    const antes = estado([umbuzeiro], [])
    const depois = estado([{ ...umbuzeiro, bonusPontos: 2 }], [quati])
    const avisos = avisosAposJogada(antes, depois, 'Temporal', (c) => c?.idCarta === 'quati' ? 3 : 0)
    assert.deepEqual(avisos.quati.map((f) => [f.tipo, f.ganho]), [
        ['pontos', '+3 pontos'], ['pontos', '+2 pontos'], ['energia', '+1 energia por turno'],
    ])
    assert.deepEqual(avisos.umbuzeiro.map((f) => f.chave), ['combo', 'grupo-Árvores'])
    assert.equal(DURACAO_AVISO_PARTIDA, 3000)
})

test('mudar de posição não ativa bônus de energia climática removido', () => {
    const planta = carta('umbuzeiro', { posicao: 1, habitatPrincipal: 'Rocha' })
    const animais = [carta('asa-branca', { posicao: 1 })]
    const antes = estado([planta], animais)
    const depois = estado([{ ...planta, posicao: 0 }], animais)
    assert.deepEqual(avisosAposJogada(antes, depois, 'Temporal', () => 0), {})
    assert.equal(fontesEnergiaPorTurno(depois).reduce((total, fonte) => total + fonte.valor, 0), 0)
})

test('dois membros do mesmo habitat avisam energia compartilhada sem somar pontos de habitat', () => {
    const quati = carta('quati')
    const depois = estado([], [quati, carta('asa-branca', { posicao: 1 })], 'TEMPO_SECO')
    const avisos = avisosAposJogada(estado([], [quati], 'TEMPO_SECO'), depois, 'Tempo Seco', () => 0)
    assert.deepEqual(avisos.quati.map((faixa) => faixa.tipo), ['energia'])
    assert.deepEqual(avisos['asa-branca'].map((faixa) => faixa.tipo), ['energia'])
})

test('a energia compartilhada aparece nas mesmas faixas de 2 e 5 cartas do backend', () => {
    const esperado = [[2, 1], [3, 1], [4, 1], [5, 2], [6, 2]]
    for (const [quantidade, energia] of esperado) {
        const animais = Array.from({ length: quantidade }, (_, indice) =>
            carta(`rocha-${indice}`, { posicao: indice, habitatPrincipal: 'Rocha' }))
        const fonte = fontesEnergiaPorTurno(estado([], animais)).find((item) => item.chave === 'grupo-Rocha')
        assert.equal(fonte?.valor, energia, `energia por turno com ${quantidade} cartas de Rocha`)
    }
})

test('4 cartas de Rocha e 2 de Árvores somam +2 de energia por turno', () => {
    const rocha = Array.from({ length: 4 }, (_, indice) =>
        carta(`rocha-${indice}`, { posicao: indice, habitatPrincipal: 'Rocha' }))
    const arvores = Array.from({ length: 2 }, (_, indice) =>
        carta(`arvores-${indice}`, { posicao: indice, habitatPrincipal: 'Árvores' }))
    const fontes = fontesEnergiaPorTurno(estado([], [...rocha, ...arvores]))

    assert.deepEqual(fontes.filter((fonte) => fonte.chave.startsWith('grupo-')).map((fonte) => [fonte.chave, fonte.valor]), [
        ['grupo-Rocha', 1], ['grupo-Árvores', 1],
    ])
    assert.equal(fontes.reduce((total, fonte) => total + fonte.valor, 0), 2)
})

test('Mão-pelada não ativa combo de energia com peixes e Morcego não ativa o trio com Abelha', () => {
    const animais = [
        carta('mao-pelada'), carta('curimata-pacu', { posicao: 1 }),
        carta('morcego-beija-flor', { posicao: 2 }), carta('abelha-jandaira', { posicao: 3 }),
    ]
    const plantas = [carta('mandacaru', { habitatPrincipal: 'Rocha' })]
    const fontes = fontesEnergiaPorTurno(estado(plantas, animais))
    assert.equal(fontes.some((fonte) => fonte.origem.includes('Mão-pelada')), false)
    assert.equal(fontes.some((fonte) => fonte.origem === 'Combo de polinização'), false)
})
