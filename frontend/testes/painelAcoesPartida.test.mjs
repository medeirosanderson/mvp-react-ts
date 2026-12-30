import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync, statSync } from 'node:fs'

const raiz = new URL('../', import.meta.url)
const tela = readFileSync(new URL('src/componentes/TelaJogoSolo.tsx', raiz), 'utf8')

test('o painel de energia reutiliza o mesmo raio xilogravado das cartas', () => {
    const indicadores = readFileSync(new URL('src/componentes/IndicadoresMesa.tsx', raiz), 'utf8')
    assert.match(indicadores, /<img src="\/icones\/energia-raio-xilogravura\.png" alt=""\s*\/>\{energia\}/)
    const raio = new URL('public/icones/energia-raio-xilogravura.png', raiz)
    assert.equal(existsSync(raio), true)
    assert.ok(statSync(raio).size > 50_000)
})

test('os botões de compra e passagem de turno mantêm rótulos funcionais', () => {
    assert.match(tela, /className="botao botao-comprar"[\s\S]*?comprandoCarta \? 'Comprando…' : 'Comprar'/)
    assert.match(tela, /botao-trocar-cartas[\s\S]*?trocandoCartasManual \? 'Trocando…'/)
    assert.match(tela, /className=\{`botao botao-passar[\s\S]*?estado\.acaoPrincipalRealizada \? 'Encerrar turno' : 'Passar turno'/)
})
