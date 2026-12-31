import test from 'node:test'
import assert from 'node:assert/strict'
import { observarAtualizacoes } from '../src/servicos/observarAtualizacoes.mjs'

function documentoFalso(controlador) {
    const serviceWorker = new EventTarget()
    serviceWorker.controller = controlador
    const janela = new EventTarget()
    janela.navigator = { serviceWorker }
    const documento = { defaultView: janela }
    return { documento, serviceWorker }
}

function registroFalso(atualizacao = async () => {}) {
    const registro = new EventTarget()
    registro.update = atualizacao
    registro.waiting = null
    registro.installing = null
    return registro
}

const proximoTick = () => new Promise(resolve => setImmediate(resolve))

test('na entrada verifica uma vez e ativa automaticamente o worker pronto', async () => {
    const antigo = { versao: 'antiga' }
    const novo = { versao: 'nova', state: 'installed', mensagens: [], postMessage(mensagem) { this.mensagens.push(mensagem) } }
    const { documento } = documentoFalso(antigo)
    const registro = registroFalso(async () => { registro.waiting = novo })
    const disponibilizadas = []
    const parar = observarAtualizacoes(registro, documento, worker => disponibilizadas.push(worker))
    await proximoTick()
    assert.deepEqual(novo.mensagens, ['ATIVAR_ATUALIZACAO'])
    assert.deepEqual(disponibilizadas, [novo])
    parar()
})

test('worker que já aguardava ao abrir recebe um único comando de ativação', async () => {
    const antigo = { versao: 'antiga' }
    const novo = { versao: 'nova', state: 'installed', mensagens: [], postMessage(mensagem) { this.mensagens.push(mensagem) } }
    const { documento } = documentoFalso(antigo)
    const registro = registroFalso(async () => {})
    registro.waiting = novo
    const disponibilizadas = []
    const parar = observarAtualizacoes(registro, documento, worker => disponibilizadas.push(worker))
    await proximoTick()
    assert.deepEqual(novo.mensagens, ['ATIVAR_ATUALIZACAO'])
    assert.deepEqual(disponibilizadas, [novo])
    parar()
})

test('a primeira instalação sem controlador aguarda o worker assumir naturalmente', async () => {
    let verificacoes = 0
    const novo = { versao: 'nova', state: 'installed', mensagens: [], postMessage(mensagem) { this.mensagens.push(mensagem) } }
    const { documento } = documentoFalso(null)
    const registro = registroFalso(async () => { verificacoes++; registro.waiting = novo })
    const parar = observarAtualizacoes(registro, documento)
    await proximoTick()
    assert.equal(verificacoes, 1)
    assert.deepEqual(novo.mensagens, [])
    parar()
})

test('um check de rede falho não impede a tentativa na próxima abertura', async () => {
    let tentativas = 0
    const { documento } = documentoFalso(null)
    const registro = registroFalso(async () => { if (++tentativas === 1) throw Error('offline') })
    const pararPrimeiro = observarAtualizacoes(registro, documento)
    await proximoTick()
    pararPrimeiro()
    const pararSegundo = observarAtualizacoes(registro, documento)
    await proximoTick()
    assert.equal(tentativas, 2)
    pararSegundo()
})
