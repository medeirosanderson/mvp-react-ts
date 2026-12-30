import test from 'node:test'
import assert from 'node:assert/strict'
import { avisoDePassagemSolo, avisoDoBlocoSoloAposTurno, limiteDoBlocoSolo } from '../src/dados/blocosModoSolo.ts'

function estado(blocoAtual, turnoNoBloco, jogoConcluido = false) {
    return { blocoAtual, turnoNoBloco, jogoConcluido, limiteTurnosBlocoSolo: 10 }
}

test('o contador usa o limite recebido e não supõe dez turnos para um servidor antigo', () => {
    assert.equal(limiteDoBlocoSolo(estado(1, 1)), 10)
    const respostaAntiga = { blocoAtual: 1, turnoNoBloco: 7, jogoConcluido: false }
    assert.equal(limiteDoBlocoSolo(respostaAntiga), null)
    assert.equal(avisoDoBlocoSoloAposTurno(estado(1, 6), respostaAntiga), null)

    const respostaComOutroLimite = { ...estado(1, 7), limiteTurnosBlocoSolo: 12 }
    assert.equal(limiteDoBlocoSolo(respostaComOutroLimite), 12)
    assert.equal(avisoDoBlocoSoloAposTurno(estado(1, 6), respostaComOutroLimite), null)
    const aviso = avisoDoBlocoSoloAposTurno(estado(1, 9), { ...respostaComOutroLimite, turnoNoBloco: 10 })
    assert.equal(aviso.turnos, 2)
    assert.match(aviso.orientacao, /turno 12/)
})

test('os dois primeiros blocos anunciam a mudança com dois turnos, um e no último', () => {
    for (let bloco = 1; bloco <= 2; bloco++) {
        assert.equal(avisoDoBlocoSoloAposTurno(estado(bloco, 6), estado(bloco, 7)), null)
        for (const [turno, restantes] of [[8, 2], [9, 1]]) {
            const aviso = avisoDoBlocoSoloAposTurno(estado(bloco, turno - 1), estado(bloco, turno))
            assert.equal(aviso.tema, 'bloco-solo')
            assert.equal(aviso.titulo, 'Novo clima')
            assert.equal(aviso.turnos, restantes)
        }
        const ultimoTurno = avisoDoBlocoSoloAposTurno(estado(bloco, 9), estado(bloco, 10))
        assert.equal(ultimoTurno.titulo, 'Último turno do bloco')
        assert.equal(ultimoTurno.turnos, null)
        assert.equal(avisoDoBlocoSoloAposTurno(estado(bloco, 10), estado(bloco + 1, 1)), null)
    }
})

test('o terceiro bloco anuncia o fim da partida e deixa o resultado aparecer ao concluir', () => {
    for (const [turno, restantes] of [[8, 2], [9, 1]]) {
        const aviso = avisoDoBlocoSoloAposTurno(estado(3, turno - 1), estado(3, turno))
        assert.equal(aviso.titulo, 'A partida termina')
        assert.equal(aviso.turnos, restantes)
    }
    const ultimoTurno = avisoDoBlocoSoloAposTurno(estado(3, 9), estado(3, 10))
    assert.equal(ultimoTurno.titulo, 'Último turno da partida')
    assert.equal(ultimoTurno.turnos, null)
    assert.equal(avisoDoBlocoSoloAposTurno(estado(3, 10), estado(3, 10, true)), null)
    assert.equal(avisoDoBlocoSoloAposTurno(estado(3, 8), estado(3, 8)), null)
})

test('passagem comum anuncia novo turno uma vez e respeita avisos especiais', () => {
    assert.equal(avisoDePassagemSolo(estado(1, 1), estado(1, 2)).titulo, 'Novo turno')
    assert.equal(avisoDePassagemSolo(estado(1, 2), estado(1, 2)), null)
    assert.equal(avisoDePassagemSolo(estado(1, 9), estado(1, 10)).titulo, 'Último turno do bloco')
    assert.equal(avisoDePassagemSolo(estado(3, 10), estado(3, 10, true)), null)
})
