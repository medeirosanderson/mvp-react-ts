import test from 'node:test'
import assert from 'node:assert/strict'
import { avaliarMissaoHistoria, progressoMissaoHistoria } from '../src/dados/regrasMissaoHistoria.ts'

function cartaEmCampo(idCarta, tipo, habitatPrincipal, alimentacoes = 0) {
    const carta = {
        id: idCarta,
        nome: idCarta,
        tipo,
        habitatPrincipal,
        habitats: [habitatPrincipal],
        climas: ['Chuva'],
        pontosBase: 3,
        custoEnergia: 2,
        tamanhoMedioCm: 20,
        efeito: null,
    }
    return {
        idCarta,
        carta,
        idsDasCopias: [idCarta],
        pontosBase: 3,
        bonusPontos: 0,
        alimentacaoUsada: false,
        pontosRegistradosNoBloco: 0,
        alimentacoes,
        posicao: 0,
    }
}

function estadoComPontuacao(pontuacaoGeral) {
    return {
        idPartida: 1,
        mao: [],
        baralhoRestante: [],
        descarte: [],
        vegetacaoEmCampo: [
            cartaEmCampo('marmeleiro-preto', 'Vegetação', 'Arbustos'),
            cartaEmCampo('jurema-preta', 'Vegetação', 'Árvores'),
        ],
        animaisEmCampo: [cartaEmCampo('traira', 'Animal', 'Água', 3)],
        energia: 4,
        pontuacaoGeral,
        pontuacaoParcial: 0,
        blocoAtual: 1,
        turnoNoBloco: 1,
        acaoPrincipalRealizada: false,
        jogoConcluido: false,
        eventoClimaticoAtual: 'TEMPO_SECO',
        eventosClimaticosRestantes: [],
        cartasTrocaClimaticaPendente: 0,
        energiaPendente: 0,
        camposVegetacaoAfetados: [],
        camposAnimaisAfetados: [],
        movimentoDoTurno: false,
    }
}

const config = {
    idMissao: 'missao-13',
    personagemId: 'renato',
    clima: 'TEMPO_SECO',
    limiteTurnos: 40,
    personagemNome: 'Renato',
    personagemFuncao: 'Agente do ICV',
}

test('Cadeia do Rio conclui com 40 pontos e mantém os demais objetivos', () => {
    const estado = estadoComPontuacao(40)

    assert.equal(progressoMissaoHistoria(config, estado).linhas.at(-1), 'Pontuação: 40/40')
    assert.equal(avaliarMissaoHistoria(config, estado, false)?.venceu, true)
})

test('Cadeia do Rio ainda exige 40 pontos, três alimentações e combo vegetal', () => {
    assert.equal(avaliarMissaoHistoria(config, estadoComPontuacao(39), false), null)

    const duasAlimentacoes = estadoComPontuacao(40)
    duasAlimentacoes.animaisEmCampo[0].alimentacoes = 2
    assert.equal(avaliarMissaoHistoria(config, duasAlimentacoes, false), null)

    const semCombo = estadoComPontuacao(40)
    semCombo.vegetacaoEmCampo.pop()
    assert.equal(avaliarMissaoHistoria(config, semCombo, false), null)
})
