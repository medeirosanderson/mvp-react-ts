import test from 'node:test'
import assert from 'node:assert/strict'
import { observarAtualizacoes } from '../src/servicos/observarAtualizacoes.mjs'

function documentoFalso(visibilityState = 'visible') {
    const listeners = new Map()
    return {
        listeners,
        visibilityState,
        addEventListener: (nome, fn) => listeners.set(nome, fn),
        removeEventListener: (nome) => listeners.delete(nome)
    }
}

test('solicita verificação ao abrir e ao voltar para o app', async () => {
    let verificacoes = 0
    const doc = documentoFalso()
    const parar = observarAtualizacoes({ update: async () => { verificacoes++ } }, doc)
    await new Promise(resolve => setImmediate(resolve))
    assert.equal(verificacoes, 1)
    doc.listeners.get('visibilitychange')()
    await new Promise(resolve => setImmediate(resolve))
    assert.equal(verificacoes, 2)
    parar()
    assert.equal(doc.listeners.has('visibilitychange'), false)
})

test('ignora checagem em segundo plano e uma atualização já em andamento', async () => {
    let concluir
    let verificacoes = 0
    const doc = documentoFalso('hidden')
    const parar = observarAtualizacoes({ update: () => { verificacoes++; return new Promise(resolve => { concluir = resolve }) } }, doc)
    assert.equal(verificacoes, 0)
    doc.visibilityState = 'visible'
    doc.listeners.get('visibilitychange')()
    doc.listeners.get('visibilitychange')()
    assert.equal(verificacoes, 1)
    concluir()
    await new Promise(resolve => setImmediate(resolve))
    parar()
})

test('falha de rede não bloqueia uma tentativa posterior', async () => {
    let tentativas = 0
    const doc = documentoFalso()
    const parar = observarAtualizacoes({ update: async () => { if (++tentativas === 1) throw Error('offline') } }, doc)
    await new Promise(resolve => setImmediate(resolve))
    doc.listeners.get('visibilitychange')()
    await new Promise(resolve => setImmediate(resolve))
    assert.equal(tentativas, 2)
    parar()
})
