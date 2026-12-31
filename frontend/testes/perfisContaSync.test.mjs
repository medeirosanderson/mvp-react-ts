import test from 'node:test'
import assert from 'node:assert/strict'
import { CHAVE_PERFIS_CONTA, sincronizarPerfisContaApi } from '../src/servicos/perfisContaApi.ts'

function memoriaLocal() {
    const dados = new Map()
    return {
        getItem: chave => dados.get(chave) ?? null,
        setItem: (chave, valor) => dados.set(chave, String(valor)),
        removeItem: chave => dados.delete(chave),
    }
}

test('envia a carreira Solo antiga junto ao perfil e a deixa pronta para outros dispositivos', async () => {
    const anterior = globalThis.localStorage
    const fetchAnterior = globalThis.fetch
    const local = memoriaLocal()
    globalThis.localStorage = local
    try {
        const perfil = { id:'perfil-carcará', nome:'Carcará', avatar:0, baralho:'Bosque', xp:220, moedas:40 }
        const carreiraSolo = { partidasConcluidas:2, pontuacaoAcumulada:153, historicoPartidas:[
            { id:'41', modo:'solo', pontuacaoFinal:69 }, { id:'42', modo:'solo', pontuacaoFinal:84 },
        ] }
        local.setItem(CHAVE_PERFIS_CONTA, JSON.stringify([perfil]))
        local.setItem('biosdeck.carreiraSolo.v1:perfil-carcará', JSON.stringify(carreiraSolo))
        let enviado
        globalThis.fetch = async (_url, init) => {
            if (init?.method === 'PUT') {
                enviado = JSON.parse(init.body)
                return new Response(null, { status:204 })
            }
            return Response.json({ perfis:[], idsExcluidos:[] })
        }

        const sincronizados = await sincronizarPerfisContaApi([perfil])
        assert.deepEqual(sincronizados[0].carreiraSolo.historicoPartidas, carreiraSolo.historicoPartidas)
        assert.equal(enviado.perfis[0].carreiraSolo.partidasConcluidas, 2)
        assert.deepEqual(JSON.parse(local.getItem(CHAVE_PERFIS_CONTA))[0].carreiraSolo.historicoPartidas, carreiraSolo.historicoPartidas)
    } finally {
        globalThis.localStorage = anterior
        globalThis.fetch = fetchAnterior
    }
})

test('restaura a carreira recebida da conta no armazenamento usado por histórico, emblemas e ranking', async () => {
    const anterior = globalThis.localStorage
    const fetchAnterior = globalThis.fetch
    const local = memoriaLocal()
    globalThis.localStorage = local
    try {
        const carreiraSolo = { partidasConcluidas:4, pontuacaoAcumulada:344, atualizadoEm:200,
            historicoPartidas:[{ id:'89', modo:'solo', pontuacaoFinal:91 }] }
        const perfil = { id:'perfil-remoto', nome:'Carcará', avatar:0, baralho:'Bosque', xp:400, moedas:70, atualizadoEm:210, carreiraSolo }
        globalThis.fetch = async (_url, init) => init?.method === 'PUT'
            ? new Response(null, { status:204 })
            : Response.json({ perfis:[perfil], idsExcluidos:[] })

        await sincronizarPerfisContaApi([])
        assert.deepEqual(JSON.parse(local.getItem('biosdeck.carreiraSolo.v1:perfil-remoto')).historicoPartidas,
            carreiraSolo.historicoPartidas)
        assert.equal(JSON.parse(local.getItem(CHAVE_PERFIS_CONTA))[0].carreiraSolo.pontuacaoAcumulada, 344)
    } finally {
        globalThis.localStorage = anterior
        globalThis.fetch = fetchAnterior
    }
})
