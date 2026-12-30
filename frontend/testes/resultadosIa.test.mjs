import test from 'node:test'
import assert from 'node:assert/strict'
import { consultarHistoricoDueloIa, listarHistoricoDueloIa, registrarResultadoIa, sincronizarResultadosIa } from '../src/servicos/resultadosIa.ts'
import { iniciarDuelo, confirmarPreparacao } from '../src/dados/dueloIaPartida.mjs'
import { cartasCaatinga } from '../src/dados/cartasCaatinga.ts'

test('resultado offline mantém fila, não duplica e sincroniza somente a conta solicitada', async () => {
    const anterior = globalThis.localStorage, fetchAnterior = globalThis.fetch
    const dados = new Map()
    globalThis.localStorage = { getItem: k => dados.get(k) ?? null, setItem: (k,v) => dados.set(k,v) }
    try {
        const inicial = iniciarDuelo(cartasCaatinga, () => .1)
        const estado = confirmarPreparacao(inicial, inicial.preparacao.ofertaJogador.slice(0,3).map(c => c.idDaCopia), () => .1, {}, false)
        estado.jogador.pontos = 123; estado.ia.pontos = 98;
        const carta = cartasCaatinga.find(c => c.tipo === 'Vegetação')
        estado.jogador.vegetacao[0] = { carta, copias: [{ carta, idDaCopia: 'teste-final' }], bonus: 3, alimentacoes: 0 }
        estado.fase = 'resultado'; estado.resultado = { vencedor: 'jogador', criterio: 'pontos' }
        registrarResultadoIa('A', estado); registrarResultadoIa('A', estado); registrarResultadoIa('B', estado)
        globalThis.fetch = async () => { throw new TypeError('offline') }
        await sincronizarResultadosIa('A')
        assert.equal(JSON.parse(dados.get('biosdeck.resultadosIa.v2.A')).length, 1)
        assert.equal(JSON.parse(dados.get('biosdeck.resultadosIa.v2.A'))[0].sincronizado, false)
        assert.ok(JSON.parse(dados.get('biosdeck.resultadosIa.v2.A'))[0].estado)
        assert.equal(JSON.parse(dados.get('biosdeck.resultadosIa.v2.A'))[0].estado.pilha, null)
        assert.equal(JSON.parse(dados.get('biosdeck.resultadosIa.v2.A'))[0].estado.jogador.mao.length, 0)
        let chamadas = 0
        globalThis.fetch = async (url, init) => {
            chamadas++; assert.equal(url, '/api/conta/resultados-ia')
            assert.equal(JSON.parse(init.body).contaId, 'A')
            assert.equal(JSON.parse(init.body).pontosJogador, 123)
            assert.equal(JSON.parse(init.body).pontosIa, 98)
            return Response.json({ bonusValidado: true, xpGanho: 35, moedasGanhas: 15 })
        }
        await sincronizarResultadosIa('A'); await sincronizarResultadosIa('A')
        assert.equal(chamadas, 1)
        assert.equal(JSON.parse(dados.get('biosdeck.resultadosIa.v2.A'))[0].sincronizado, true)
        assert.equal(JSON.parse(dados.get('biosdeck.resultadosIa.v2.A'))[0].bonusValidado, true)
        assert.equal(JSON.parse(dados.get('biosdeck.resultadosIa.v2.A'))[0].xpGanho, 35)
        assert.equal(JSON.parse(dados.get('biosdeck.resultadosIa.v2.B'))[0].sincronizado, false)
        for (let indice = 0; indice < 12; indice++) {
            const outro = structuredClone(estado)
            outro.idLocal = `00000000-0000-4000-8000-${String(indice).padStart(12, '0')}`
            registrarResultadoIa('A', outro)
        }
        assert.equal(listarHistoricoDueloIa('A').length, 10)
    } finally { globalThis.localStorage = anterior; globalThis.fetch = fetchAnterior }
})

test('histórico busca os últimos placares da conta e preserva snapshots locais quando disponíveis', async () => {
    const anterior = globalThis.localStorage, fetchAnterior = globalThis.fetch
    const dados = new Map()
    globalThis.localStorage = { getItem: k => dados.get(k) ?? null, setItem: (k,v) => dados.set(k,v) }
    try {
        globalThis.fetch = async () => Response.json([{ partidaId: 'uuid-remoto', dificuldade: 'medio', vencedor: 'ia',
            pontosJogador: 12, pontosIa: 18, bonusValidado: false, xpGanho: 0, moedasGanhas: 0,
            recebidoEm: '2026-12-29T12:00:00Z' }])
        const lista = await consultarHistoricoDueloIa('A')
        assert.equal(lista.length, 1)
        assert.equal(lista[0].id, 'uuid-remoto')
        assert.equal(lista[0].estado, undefined)
        assert.equal(lista[0].sincronizado, true)
    } finally { globalThis.localStorage = anterior; globalThis.fetch = fetchAnterior }
})
