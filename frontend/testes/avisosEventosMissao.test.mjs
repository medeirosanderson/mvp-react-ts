import test from 'node:test'
import assert from 'node:assert/strict'
import { avisoDoEventoAposTurno, marcacaoCampoDeIncendio } from '../src/dados/avisosEventosMissao.ts'
import { progressoMissaoHistoria } from '../src/dados/regrasMissaoHistoria.ts'

function progresso(atualizacao = {}) {
    return {
        faseIncendio: 'INATIVO', campoAviso: null, focos: [], turnoProximoEvento: 0,
        rodadasContidas: 0, venceu: false, falhou: false, ...atualizacao,
    }
}

function estado(turnoTotal, progressoSerra, jogoConcluido = false) {
    const inicios = [0, 8, 15, 22, 30, 37]
    const bloco = inicios.findLastIndex(inicio => turnoTotal > inicio)
    return { blocoAtual: bloco + 1, turnoNoBloco: turnoTotal - inicios[bloco], progressoSerra, jogoConcluido }
}

test('o alerta de ignição conta 3, 2 e 1 usando o turno total da missão', () => {
    for (const [idMissao, inicio] of [['missao-9', 4], ['missao-16', 8]]) {
        const aviso = progresso({ faseIncendio: 'AVISO', campoAviso: 2, turnoProximoEvento: inicio + 3 })
        let anterior = estado(inicio - 1, progresso())
        for (let deslocamento = 0; deslocamento < 3; deslocamento++) {
            const novo = estado(inicio + deslocamento, aviso)
            const alerta = avisoDoEventoAposTurno(idMissao, anterior, novo)
            assert.equal(alerta.tema, 'queimada')
            assert.equal(alerta.titulo, 'O fogo começa')
            assert.equal(alerta.turnos, 3 - deslocamento)
            anterior = novo
        }
    }
})

test('o fogo marca o campo previsto e anuncia o consumo quando não restam propagações', () => {
    const avanco = progresso({ faseIncendio: 'FOGO', focos: [2], campoAviso: 4, turnoProximoEvento: 10 })
    assert.equal(marcacaoCampoDeIncendio(avanco, 2, false), 'chamas')
    assert.equal(marcacaoCampoDeIncendio(avanco, 4, false), 'alerta')
    assert.equal(marcacaoCampoDeIncendio(avanco, 1, false), null)
    assert.equal(avisoDoEventoAposTurno('missao-9', estado(6, progresso()), estado(7, avanco)).titulo, 'O fogo se espalha')

    const consumo = progresso({ faseIncendio: 'FOGO', focos: [2, 4], turnoProximoEvento: 13 })
    const alerta = avisoDoEventoAposTurno('missao-9', estado(9, avanco), estado(10, consumo))
    assert.equal(alerta.titulo, 'O fogo consome um campo')
    assert.equal(alerta.turnos, 3)
})

test('a marcação some durante a contenção e não volta após a confirmação', () => {
    const fogo = progresso({ faseIncendio: 'FOGO', focos: [2], campoAviso: 4, turnoProximoEvento: 10 })
    assert.equal(marcacaoCampoDeIncendio(fogo, 2, true), null)
    assert.equal(marcacaoCampoDeIncendio(fogo, 4, true), null)
    assert.equal(marcacaoCampoDeIncendio(progresso(), 2, false), null)
    assert.equal(marcacaoCampoDeIncendio(fogo, 4, false), 'alerta', 'uma falha na contenção restaura a marcação')
    assert.equal(avisoDoEventoAposTurno('missao-9', estado(8, fogo), estado(8, progresso())), null)
    assert.equal(avisoDoEventoAposTurno('missao-9', estado(8, fogo), estado(9, progresso())), null)
})

test('a caçada avisa quando a serpente aparece e conta o intervalo depois da captura', () => {
    const primeira = progresso({ faseIncendio: 'AVISO', focos: [1] })
    const avistamento = avisoDoEventoAposTurno('missao-14', estado(7, progresso()), estado(8, primeira), 40)
    assert.equal(avistamento.titulo, 'Serpente avistada')
    assert.equal(avistamento.turnos, null)
    assert.equal(avisoDoEventoAposTurno('missao-14', estado(12, primeira), estado(13, primeira), 40), null)

    const espera = progresso({ rodadasContidas: 1, turnoProximoEvento: 18 })
    assert.equal(avisoDoEventoAposTurno('missao-14', estado(13, primeira), estado(13, espera), 40), null)
    const contagem = avisoDoEventoAposTurno('missao-14', estado(13, espera), estado(14, espera), 40)
    assert.equal(contagem.titulo, 'Novo avistamento de serpente')
    assert.equal(contagem.turnos, 4)
    const nova = progresso({ faseIncendio: 'AVISO', focos: [1], rodadasContidas: 1 })
    assert.equal(avisoDoEventoAposTurno('missao-14', estado(17, espera), estado(18, nova), 40).titulo, 'Serpente avistada')
})

test('o alerta de última chance e os objetivos usam o prazo calculado pelo servidor', () => {
    const atual = progresso({
        faseIncendio: 'AVISO', focos: [1], rodadasContidas: 2, turnoMinimoParaConcluirCacadas: 40,
    })
    const novo = estado(35, atual)
    const alerta = avisoDoEventoAposTurno('missao-14', estado(34, atual), novo, 40)
    assert.equal(alerta.titulo, 'Última chance para esta caçada')
    assert.equal(alerta.turnos, null)

    const config = { idMissao: 'missao-14', limiteTurnos: 40 }
    const partida = { ...novo, vegetacaoEmCampo: [], animaisEmCampo: [], pontuacaoGeral: 0, pontuacaoParcial: 0 }
    assert.deepEqual(progressoMissaoHistoria(config, partida).linhas, [
        'Caçadas concluídas: 2/4',
        'Pontuação: 0/30',
        'Serpente avistada · caçada disponível',
        'Turnos até o limite: 5',
        'Turnos mínimos para concluir: 5',
    ])
})

test('avisos não aparecem fora destas missões, no mesmo turno ou após o resultado', () => {
    const cacada = progresso({ faseIncendio: 'AVISO', turnoProximoEvento: 13 })
    const anterior = estado(8, cacada)
    assert.equal(avisoDoEventoAposTurno('missao-10', anterior, estado(9, cacada)), null)
    assert.equal(avisoDoEventoAposTurno('missao-14', anterior, anterior), null)
    assert.equal(avisoDoEventoAposTurno('missao-14', anterior, estado(9, cacada, true)), null)
    assert.equal(avisoDoEventoAposTurno('missao-14', anterior, estado(9, { ...cacada, venceu: true })), null)
    assert.equal(avisoDoEventoAposTurno('missao-14', anterior, estado(13, { ...cacada, falhou: true })), null)
    assert.equal(avisoDoEventoAposTurno('missao-14', anterior, estado(13, cacada)), null)
})
