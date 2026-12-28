import assert from 'node:assert/strict'
import test from 'node:test'
import { existsSync, readFileSync, statSync } from 'node:fs'

const raiz = new URL('../src/componentes/', import.meta.url)
const moedaUrl = new URL('../public/icones/moeda-biosdeck-amarela.png', import.meta.url)
const ler = (nome) => readFileSync(new URL(nome, raiz), 'utf8')

test('a moeda ilustrada do BiOsDeck substitui o ícone antigo nos preços e saldos Solo', () => {
    assert.equal(existsSync(moedaUrl), true)
    assert.ok(statSync(moedaUrl).size > 50_000)
    const png = readFileSync(moedaUrl)
    assert.equal(png.readUInt32BE(16), png.readUInt32BE(20), 'a moeda precisa manter formato quadrado')

    for (const nome of ['AlertaNivelSolo.tsx', 'TelaBaralhosSolo.tsx', 'TelaLojaSolo.tsx', 'TelaPainelPerfilSolo.tsx']) {
        const componente = ler(nome)
        assert.match(componente, /\/icones\/moeda-biosdeck-amarela\.png/, `${nome} deve usar a moeda do jogo`)
        assert.doesNotMatch(componente, /moeda-solo\.svg/, `${nome} não deve manter o ícone antigo`)
    }
})

test('a ficha de compra afasta o preço da moeda e amplia o ícone para melhorar a leitura', () => {
    const loja = readFileSync(new URL('../src/componentes/TelaLojaSolo.css', import.meta.url), 'utf8')
    const precoCarta = readFileSync(new URL('../src/componentes/IdentidadeCartas.css', import.meta.url), 'utf8')
    const telaLoja = ler('TelaLojaSolo.tsx')
    assert.match(loja, /\.loja-solo-carta \.loja-solo-preco\s*\{[^}]*gap:9px/)
    assert.match(loja, /\.loja-solo-preco img\s*\{ width:22px; height:22px/)
    assert.match(precoCarta, /\.indicadores-carta-horizontal\.indicadores-com-preco-carta\s*\{ bottom:clamp\(36px,15cqw,52px\)/)
    assert.match(precoCarta, /\.indicador-preco-carta\s*\{[^}]*margin-left:clamp\(6px,2\.4cqw,12px\)/)
    assert.match(precoCarta, /\.indicador-preco-carta img\s*\{ display:block; width:clamp\(24px,8cqw,30px\); height:clamp\(24px,8cqw,30px\)/)
    assert.match(precoCarta, /\.indicador-preco-carta b\s*\{[^}]*'Bookman Old Style'/)
    assert.match(precoCarta, /\.indicadores-com-preco-carta \.indicador-custo-carta b\s*\{ font-size:clamp\(16px,5\.8cqw,22px\); }/)
    assert.match(precoCarta, /\.indicadores-com-preco-carta \.indicador-preco-carta b\s*\{ font-size:clamp\(25px,9cqw,33px\); }/)
    assert.match(telaLoja, /<IndicadoresCarta[^>]+preco=\{precoCartaSolo\(item\)\}/)
    assert.match(telaLoja, /<IndicadoresCarta[^>]+preco=\{preco\}/)
    assert.doesNotMatch(telaLoja, /className="carta-preco-rodape"/)
})
