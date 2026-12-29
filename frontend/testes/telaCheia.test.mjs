import test from 'node:test'
import assert from 'node:assert/strict'
import { solicitarTelaCheia } from '../src/servicos/telaCheia.mjs'

test('solicita tela cheia no elemento raiz quando o jogador aciona o comando', async () => {
    let chamadas = 0
    const documento = { fullscreenEnabled: true, documentElement: { requestFullscreen: async () => chamadas++ } }
    assert.equal(await solicitarTelaCheia(documento), true)
    assert.equal(chamadas, 1)
})
test('não repete solicitação quando já está em tela cheia e trata falta de suporte ou recusa', async () => {
    assert.equal(await solicitarTelaCheia({ fullscreenElement: {} }), true)
    assert.equal(await solicitarTelaCheia({ fullscreenEnabled: false }), false)
    assert.equal(await solicitarTelaCheia({ fullscreenEnabled: true, documentElement: { requestFullscreen: async () => { throw new Error('ação do usuário necessária') } } }), false)
})
