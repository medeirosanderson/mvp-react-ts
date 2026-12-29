import test from 'node:test'
import assert from 'node:assert/strict'
import { registrarResultadoIa, sincronizarResultadosIa } from '../src/servicos/resultadosIa.ts'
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
        assert.equal(JSON.parse(dados.get('biosdeck.resultadosIa.v1.A')).length, 1)
        assert.equal(JSON.parse(dados.get('biosdeck.resultadosIa.v1.A'))[0].sincronizado, false)
        let chamadas = 0
        globalThis.fetch = async (url, init) => {
            chamadas++; assert.equal(url, '/api/conta/resultados-ia')
            assert.equal(JSON.parse(init.body).contaId, 'A')
            assert.equal(JSON.parse(init.body).pontosJogador, 123)
            assert.equal(JSON.parse(init.body).pontosIa, 98)
            return new Response(null, { status: 204 })
        }
        await sincronizarResultadosIa('A'); await sincronizarResultadosIa('A')
        assert.equal(chamadas, 1)
        assert.equal(JSON.parse(dados.get('biosdeck.resultadosIa.v1.A'))[0].sincronizado, true)
        assert.equal(JSON.parse(dados.get('biosdeck.resultadosIa.v1.B'))[0].sincronizado, false)
    } finally { globalThis.localStorage = anterior; globalThis.fetch = fetchAnterior }
})
