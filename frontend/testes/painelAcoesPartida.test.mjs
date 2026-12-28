import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync, statSync } from 'node:fs'

const raiz = new URL('../', import.meta.url)
const tela = readFileSync(new URL('src/componentes/TelaJogoSolo.tsx', raiz), 'utf8')

test('o painel de energia reutiliza o mesmo raio xilogravado das cartas', () => {
    assert.match(tela, /function IconeEnergia\([\s\S]*?src="\/icones\/energia-raio-xilogravura\.png"/)
    assert.match(tela, /<IconeEnergia className="icone-energia-mao"\s*\/>/)
    const raio = new URL('public/icones/energia-raio-xilogravura.png', raiz)
    assert.equal(existsSync(raio), true)
    assert.ok(statSync(raio).size > 50_000)
})

test('os botões de compra e passagem de turno mantêm rótulos funcionais', () => {
    assert.match(tela, /className="botao botao-comprar"[\s\S]*?comprandoCarta \? 'Comprando…' : 'Comprar carta'/)
    assert.match(tela, /className=\{`botao botao-passar[\s\S]*?estado\.acaoPrincipalRealizada \? 'Encerrar turno' : 'Passar turno'/)
})
