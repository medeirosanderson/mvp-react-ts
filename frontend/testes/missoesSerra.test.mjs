import test from 'node:test'
import assert from 'node:assert/strict'
import { avaliarMissaoHistoria, personagensDisponiveis, progressoMissaoHistoria } from '../src/dados/regrasMissaoHistoria.ts'
import { cartasCaatinga } from '../src/dados/cartasCaatinga.ts'
import { cartasIniciaisHistoria } from '../src/dados/baralhoInicialHistoria.ts'

const estado = {
    vegetacaoEmCampo: [], animaisEmCampo: [], energia: 5, pontuacaoGeral: 0,
    pontuacaoParcial: 0, blocoAtual: 1, turnoNoBloco: 1, jogoConcluido: false,
}

test('as missões especiais limitam a escolha pela função', () => {
    assert.deepEqual(personagensDisponiveis('missao-8').map(p => p.id), ['helena', 'antonio'])
    assert.deepEqual(personagensDisponiveis('missao-9').map(p => p.id), ['joana', 'renato'])
    assert.equal(personagensDisponiveis('missao-6').length, 5)
    assert.equal(personagensDisponiveis('missao-7').length, 5)
    assert.deepEqual(personagensDisponiveis('missao-14').map(p => p.id), ['helena', 'antonio'])
    assert.deepEqual(personagensDisponiveis('missao-17').map(p => p.id), ['potira'])
})

test('o contador de vegetação das missões da Mata ignora habitat dos animais', () => {
    const ecossistema = {
        ...estado,
        vegetacaoEmCampo: [
            { idCarta: 'macambira', carta: { habitatPrincipal: 'Rocha', habitats: ['Rocha'], climas: ['Seca'] } },
            { idCarta: 'marmeleiro-preto', carta: { habitatPrincipal: 'Arbustos', habitats: ['Arbustos'], climas: ['Chuva'] } },
        ],
        animaisEmCampo: [
            { idCarta: 'calango', carta: { habitatPrincipal: 'Rocha', habitats: ['Rocha'] } },
            { idCarta: 'morcego-beija-flor', carta: { habitatPrincipal: 'Rocha', habitats: ['Rocha'] } },
        ],
    }
    for (const idMissao of ['missao-10', 'missao-15']) {
        const linha = progressoMissaoHistoria({ idMissao }, ecossistema).linhas.find(texto => texto.startsWith('Vegetação de Arbustos/Rocha:'))
        assert.equal(linha, 'Vegetação de Arbustos/Rocha: 2/2')
    }
})

test('Pulso das Águas aceita vegetação de clima Chuva disponível no baralho inicial', () => {
    const config = { idMissao: 'missao-11', limiteTurnos: 30 }
    const carta = (idCarta) => cartasCaatinga.find(item => item.id === idCarta)
    assert.ok(cartasIniciaisHistoria['jurema-preta'] >= 1)
    const animaisAquaticos = ['traira', 'piau', 'curimata-pacu', 'cagado'].map(idCarta => ({ idCarta, carta: carta(idCarta) }))
    const base = { ...estado, pontuacaoGeral: 37, turnoNoBloco: 30, animaisEmCampo: animaisAquaticos }
    const semVegetacaoChuvosa = progressoMissaoHistoria(config, base)
    assert.ok(semVegetacaoChuvosa.linhas.includes('Vegetação com clima Chuva: 0/1'))
    assert.equal(semVegetacaoChuvosa.objetivos.find(objetivo => objetivo.rotulo === 'Animais ligados à Água').concluida, true)
    assert.equal(avaliarMissaoHistoria(config, base, false)?.venceu, false)

    const comVegetacaoChuvosa = {
        ...base,
        vegetacaoEmCampo: [{ idCarta: 'jurema-preta', carta: carta('jurema-preta') }],
    }
    assert.ok(progressoMissaoHistoria(config, comVegetacaoChuvosa).linhas.includes('Vegetação com clima Chuva: 1/1'))
    assert.equal(avaliarMissaoHistoria(config, comVegetacaoChuvosa, false)?.venceu, true)
})

test('Corredor das Margens não exige vegetação de Árvores/Arbustos se áreas favorecidas forem compatíveis', () => {
    const carta = (idCarta) => cartasCaatinga.find(item => item.id === idCarta)
    const estadoCheia = {
        ...estado,
        turnoNoBloco: 30,
        eventoClimaticoAtual: 'CHEIA',
        pontuacaoGeral: 47,
        vegetacaoEmCampo: [
            { idCarta: 'mandacaru', posicao: 0, carta: carta('mandacaru') },
            { idCarta: 'facheiro', posicao: 1, carta: carta('facheiro') },
        ],
        animaisEmCampo: [
            { idCarta: 'calango', posicao: 0, carta: carta('calango') },
            { idCarta: 'morcego-beija-flor', posicao: 1, carta: carta('morcego-beija-flor') },
        ],
        camposVegetacaoAfetados: [0, 1],
        camposAnimaisAfetados: [0, 1],
    }
    const resultado = avaliarMissaoHistoria({ idMissao: 'missao-12', limiteTurnos: 30 }, estadoCheia, false)
    assert.equal(resultado?.venceu, true)
})

test('as missões da serra usam o resultado autoritativo do servidor', () => {
    for (const idMissao of ['missao-6', 'missao-7', 'missao-8', 'missao-9', 'missao-14', 'missao-16', 'missao-19']) {
        const config = { idMissao, limiteTurnos: 30 }
        assert.equal(avaliarMissaoHistoria(config, { ...estado, turnoNoBloco: 30 }, false), null)
        const progresso = { observacoesConcluidas: 1, turnosObservacao: 2, rodadasContidas: 1, focos: [],
            venceu: false, falhou: true, motivo: 'Campo consumido.' }
        const resultado = avaliarMissaoHistoria(config, { ...estado, progressoSerra: progresso }, false)
        assert.equal(resultado.venceu, false)
        assert.equal(resultado.motivo, 'Campo consumido.')
    }
    assert.match(progressoMissaoHistoria({ idMissao: 'missao-9' }, {
        ...estado, progressoSerra: { rodadasContidas: 1 },
    }).linhas[0], /1\/2/)
})

test('a primeira observação concluída informa que a missão aguarda a seca', () => {
    const progresso = progressoMissaoHistoria({ idMissao: 'missao-8' }, {
        ...estado, turnoNoBloco: 5, eventoClimaticoAtual: 'PRIMEIRAS_CHUVAS',
        progressoSerra: { observacoesConcluidas: 1, turnosObservacao: 0 },
    })
    assert.ok(progresso.linhas.some(linha => linha.includes('Aguardando Seca Forte')))
    assert.ok(!progresso.linhas.some(linha => linha.includes('Sequência atual:')))
})

test('Sinais de Desequilíbrio mostra as observações e a meta mínima de 35 pontos', () => {
    const progresso = progressoMissaoHistoria({ idMissao: 'missao-8' }, {
        ...estado, pontuacaoGeral: 34,
        progressoSerra: { observacoesConcluidas: 1, turnosObservacao: 2 },
    })
    assert.ok(progresso.linhas.includes('Observações: 1/2'))
    assert.ok(progresso.linhas.includes('Pontuação: 34/35'))
})

test('Serra em Alerta mostra os habitats exigidos nos espaços afetados pela Seca Forte', () => {
    const carta = (idCarta) => cartasCaatinga.find(item => item.id === idCarta)
    const progresso = progressoMissaoHistoria({ idMissao: 'missao-9' }, {
        ...estado,
        eventoClimaticoAtual: 'SECA_FORTE',
        camposVegetacaoAfetados: [1],
        camposAnimaisAfetados: [0, 2],
        vegetacaoEmCampo: [{ idCarta: 'macambira', posicao: 1, carta: carta('macambira') }],
        animaisEmCampo: [
            { idCarta: 'moco', posicao: 0, carta: carta('moco') },
            { idCarta: 'calango', posicao: 2, carta: carta('calango') },
        ],
    })
    assert.ok(progresso.linhas.includes('Animais de Rocha nos campos secos: 2/2'))
    assert.ok(progresso.linhas.includes('Vegetação de Rocha/Arbustos no campo seco: 1/1'))
})

test('Caçada nas Margens mostra a meta de 30 pontos além das quatro caçadas', () => {
    const progresso = progressoMissaoHistoria({ idMissao: 'missao-14' }, {
        ...estado, pontuacaoGeral: 29,
        progressoSerra: { rodadasContidas: 4 },
    })
    assert.ok(progresso.linhas.includes('Caçadas concluídas: 4/4'))
    assert.ok(progresso.linhas.includes('Pontuação: 29/30'))
})
