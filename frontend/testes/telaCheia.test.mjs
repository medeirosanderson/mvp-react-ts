import test from 'node:test'
import assert from 'node:assert/strict'
import { precisaAcaoTelaCheia, solicitarTelaCheia } from '../src/servicos/telaCheia.mjs'

test('só pede clique para abrir a PWA instalada quando o navegador oferece tela cheia', () => {
    assert.equal(precisaAcaoTelaCheia({ standalone: true, fullscreen: false, fullscreenElement: null, fullscreenEnabled: true }), true)
    assert.equal(precisaAcaoTelaCheia({ standalone: false, fullscreen: false, fullscreenElement: null, fullscreenEnabled: true }), false)
    assert.equal(precisaAcaoTelaCheia({ standalone: true, fullscreen: true, fullscreenElement: null, fullscreenEnabled: true }), false)
    assert.equal(precisaAcaoTelaCheia({ standalone: true, fullscreen: false, fullscreenElement: null, fullscreenEnabled: false }), false)
})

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
