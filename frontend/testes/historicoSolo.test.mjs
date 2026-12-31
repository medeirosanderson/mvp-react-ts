import test from 'node:test'
import assert from 'node:assert/strict'
import { carregarModulo } from './auxiliares/carregarComponente.mjs'

const solo = await carregarModulo('/src/dados/emblemasSolo.ts')

function memoriaLocal() {
    const dados = new Map()
    return {
        getItem: chave => dados.get(chave) ?? null,
        setItem: (chave, valor) => dados.set(chave, String(valor)),
        removeItem: chave => dados.delete(chave),
    }
}

test('partida Solo concluída entra no histórico do perfil uma vez com data e pontuação', () => {
    const anterior = globalThis.localStorage
    globalThis.localStorage = memoriaLocal()
    try {
        const estado = { idPartida:42, jogoConcluido:true, pontuacaoGeral:73, animaisEmCampo:[], vegetacaoEmCampo:[] }
        solo.registrarPartidaSolo('perfil-teste', estado)
        solo.registrarPartidaSolo('perfil-teste', estado)
        const carreira = solo.lerProgressoCarreiraSolo('perfil-teste')
        assert.equal(carreira.historicoPartidas.length, 1)
        assert.deepEqual({ id:carreira.historicoPartidas[0].id, modo:carreira.historicoPartidas[0].modo,
            pontuacaoFinal:carreira.historicoPartidas[0].pontuacaoFinal },
        { id:'42', modo:'solo', pontuacaoFinal:73 })
        assert.ok(Number.isFinite(Date.parse(carreira.historicoPartidas[0].criadoEm)))
    } finally {
        if (anterior === undefined) delete globalThis.localStorage
        else globalThis.localStorage = anterior
    }
})

test('partida Solo incompleta não é adicionada ao histórico', () => {
    const anterior = globalThis.localStorage
    globalThis.localStorage = memoriaLocal()
    try {
        solo.registrarPartidaSolo('perfil-teste', { idPartida:9, jogoConcluido:false, pontuacaoGeral:20, animaisEmCampo:[], vegetacaoEmCampo:[] })
        assert.deepEqual(solo.lerProgressoCarreiraSolo('perfil-teste').historicoPartidas, [])
    } finally {
        if (anterior === undefined) delete globalThis.localStorage
        else globalThis.localStorage = anterior
    }
})

test('registros de carreira anteriores preservam as pontuações Solo que já estavam guardadas', () => {
    const anterior = globalThis.localStorage
    const local = memoriaLocal()
    globalThis.localStorage = local
    try {
        local.setItem('biosdeck.carreiraSolo.v1:perfil-teste', JSON.stringify({
            partidasRegistradas:[7,8,9], pontuacoesRecentes:[25,32], partidasConcluidas:3,
        }))
        const partidas = solo.lerProgressoCarreiraSolo('perfil-teste').historicoPartidas
        assert.deepEqual(partidas.map(partida => [partida.id, partida.pontuacaoFinal]), [['8',25],['9',32]])
        assert.ok(partidas.every(partida => partida.criadoEm === undefined))
    } finally {
        if (anterior === undefined) delete globalThis.localStorage
        else globalThis.localStorage = anterior
    }
})

test('carreira Solo embutida no perfil da conta restaura histórico, emblemas e ranking em outro dispositivo', () => {
    const anterior = globalThis.localStorage
    const local = memoriaLocal()
    globalThis.localStorage = local
    try {
        const carreiraSolo = {
            pontuacoesRecentes:[69, 84], recordeRanking:84, partidasRegistradas:[41,42], maiorPontuacaoPartida:84,
            pontuacaoAcumulada:153, maiorPredacaoPartida:2, predacoesAcumuladas:4, animaisRarosColocados:1,
            especiesPredadorasAlimentadas:['onca-parda'], partidasConcluidas:2,
            historicoPartidas:[
                { id:'41', modo:'solo', criadoEm:'2026-12-29T12:00:00.000Z', pontuacaoFinal:69 },
                { id:'42', modo:'solo', criadoEm:'2026-12-30T12:00:00.000Z', pontuacaoFinal:84 },
            ], composicoes:{ arvores:1 }, avisosPendentes:[], avisosPendentesNivel:[], atualizadoEm:123,
        }
        local.setItem('biosdeck.perfisConta.v1', JSON.stringify([
            { id:'perfil-remoto', nome:'Carcará', avatar:0, baralho:'Bosque', xp:220, moedas:40, carreiraSolo },
        ]))
        const carreira = solo.lerProgressoCarreiraSolo('perfil-remoto')
        assert.deepEqual(carreira.historicoPartidas, carreiraSolo.historicoPartidas)
        assert.equal(solo.obterValorEmblema('pontuacao-carreira', carreira), 153)
        assert.equal(carreira.partidasConcluidas, 2)
        assert.equal(carreira.recordeRanking, 84)
    } finally {
        if (anterior === undefined) delete globalThis.localStorage
        else globalThis.localStorage = anterior
    }
})
