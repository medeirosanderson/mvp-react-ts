import test from 'node:test'
import assert from 'node:assert/strict'
import { iniciarMissaoHistoriaApi } from '../src/servicos/campanhasHistoriaApi.ts'

const campanha = { cartasNoBaralho: { mandacaru: 2, moco: 2, prea: 2, calango: 2 } }
const configuracao = { idMissao: 'missao-10', personagemId: 'potira' }

test('apresenta o detalhe de falha enviado pelo servidor da campanha', async () => {
    const fetchOriginal = globalThis.fetch
    globalThis.fetch = async () => new Response(JSON.stringify({ title: 'Bad Request', detail: 'O baralho precisa ter no máximo 50 cartas.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/problem+json' },
    })
    try {
        await assert.rejects(
            iniciarMissaoHistoriaApi(campanha, configuracao, 'Anderson'),
            /O baralho precisa ter no máximo 50 cartas\. \(HTTP 400\)/,
        )
    } finally {
        globalThis.fetch = fetchOriginal
    }
})

test('mostra o status quando a resposta de erro não contém detalhes', async () => {
    const fetchOriginal = globalThis.fetch
    globalThis.fetch = async () => new Response('', { status: 500, statusText: 'Internal Server Error' })
    try {
        await assert.rejects(
            iniciarMissaoHistoriaApi(campanha, configuracao, 'Anderson'),
            /Internal Server Error \(HTTP 500\)/,
        )
    } finally {
        globalThis.fetch = fetchOriginal
    }
})

test('diferencia falha de conexão com o servidor', async () => {
    const fetchOriginal = globalThis.fetch
    globalThis.fetch = async () => { throw new TypeError('network down') }
    try {
        await assert.rejects(
            iniciarMissaoHistoriaApi(campanha, configuracao, 'Anderson'),
            /Confira se o backend está em execução/,
        )
    } finally {
        globalThis.fetch = fetchOriginal
    }
})
