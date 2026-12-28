import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const componenteHistoria = readFileSync(new URL('../src/componentes/ModoHistoria.tsx', import.meta.url), 'utf8')
const estiloHistoria = readFileSync(new URL('../src/componentes/ModoHistoria.css', import.meta.url), 'utf8')
const componenteLoja = readFileSync(new URL('../src/componentes/TelaLojaHistoria.tsx', import.meta.url), 'utf8')
const estiloLoja = readFileSync(new URL('../src/componentes/TelaLojaHistoria.css', import.meta.url), 'utf8')
const componenteBaralho = readFileSync(new URL('../src/componentes/TelaBaralhoHistoria.tsx', import.meta.url), 'utf8')
const estiloBaralho = readFileSync(new URL('../src/componentes/TelaBaralhoHistoria.css', import.meta.url), 'utf8')
const cabecalhoCompartilhado = readFileSync(new URL('../src/componentes/CabecalhoJogoHistoria.tsx', import.meta.url), 'utf8')
const estiloCabecalhoCompartilhado = readFileSync(new URL('../src/componentes/CabecalhoJogoHistoria.css', import.meta.url), 'utf8')
const raizPublica = new URL('../public/historia/mapas-missoes/', import.meta.url)

test('páginas regionais mostram somente o nome do local e mantêm fundos próprios', () => {
    assert.match(componenteHistoria, /<CabecalhoJogoHistoria[\s\S]*?titulo=\{nomeDoLocal\(tela as LocalHistoria\)\}/)
    assert.doesNotMatch(componenteHistoria, /<p>\{campanha\.nome\}<\/p>/)
    for (const seletor of ['.painel-detalhe-missao-historia', '.tela-serra-sapoti .painel-detalhe-missao-historia', '.tela-mata-ciliar .painel-detalhe-missao-historia', '.tela-caatinga-aberta .painel-detalhe-missao-historia']) {
        assert.ok(estiloHistoria.includes(seletor), `falta estilo de fundo para ${seletor}`)
    }
    assert.match(componenteHistoria, /<CabecalhoJogoHistoria[\s\S]*?titulo=\{nomeDoLocal/)
    assert.match(componenteHistoria, /className="resumo-cartao-missao-historia">\{missao\.resumo\}/)
    assert.match(estiloHistoria, /\.painel-missoes-historia\s*\{[^}]*position: absolute/)
    for (const arquivo of ['mapa-centro-pesquisa.webp', 'mapa-serra-sapoti.webp', 'mapa-mata-serpentes.webp', 'mapa-caatinga.webp']) {
        assert.doesNotThrow(() => readFileSync(new URL(arquivo, raizPublica)))
        assert.ok(estiloHistoria.includes(arquivo), `falta fundo de mapa ${arquivo}`)
    }
})

test('cabeçalho da loja usa o padrão claro e mantém os atalhos superiores', () => {
    assert.match(componenteLoja, /<CabecalhoJogoHistoria/)
    assert.match(componenteLoja, /titulo="Loja de cartas"/)
    assert.match(componenteLoja, /aoBaralho=\{aoBaralho\}/)
    assert.match(estiloLoja, /\.tela-loja-historia\s*\{[^}]*padding: 0/)
    assert.match(estiloLoja, /\.loja-corpo-historia[^}]*width: 100%[^}]*margin: 12px 0 0/)
    assert.match(estiloLoja, /\.grade-prateleira-loja\s*\{[^}]*grid-template-columns: repeat\(3, minmax\(0, 1fr\)\)/)
})

test('Meu baralho reutiliza a faixa de marca, título central e ações alinhadas', () => {
    assert.match(componenteBaralho, /<CabecalhoJogoHistoria/)
    assert.match(componenteBaralho, /titulo="Meu baralho"/)
    assert.match(componenteBaralho, /contador=\{`\$\{totalBaralho\}\/50 cartas`\}/)
    assert.match(estiloBaralho, /\.tela-historia\.tela-baralho-campanha\s*\{[^}]*padding: 0/)
    assert.match(estiloBaralho, /\.tela-baralho-campanha > \.cabecalho-jogo-historia \{[^}]*margin: 52px clamp\(16px, 2\.8vw, 52px\) 0/)
    assert.match(estiloBaralho, /\.colunas-gerenciador-baralho\.colunas-baralho-campanha[^}]*margin: 12px clamp\(16px, 2\.8vw, 52px\) 0/)
    assert.match(estiloBaralho, /\.grade-cartas-baralho\.grade-cartas-campanha\s*\{[^}]*grid-template-columns: repeat\(3, minmax\(0, var\(--largura-carta\)\)\)/)
})

test('local, loja e baralho montam a mesma faixa superior compartilhada', () => {
    for (const componente of [componenteHistoria, componenteLoja, componenteBaralho]) assert.match(componente, /<CabecalhoJogoHistoria/)
    assert.match(cabecalhoCompartilhado, /className="cabecalho-jogo-historia"/)
    assert.match(cabecalhoCompartilhado, /marca-jogo-historia/)
    assert.match(cabecalhoCompartilhado, /titulo-jogo-historia/)
    for (const rotulo of ['Voltar ao mapa', 'Baralho', 'Salvar', 'Modo Solo']) assert.ok(componenteHistoria.includes(rotulo) || cabecalhoCompartilhado.includes(rotulo))
    assert.match(estiloCabecalhoCompartilhado, /\.cabecalho-jogo-historia\s*\{[^}]*position: sticky/)
    assert.match(estiloCabecalhoCompartilhado, /\.cabecalho-jogo-historia\s*\{[^}]*background: #f5edda/)
    assert.match(estiloCabecalhoCompartilhado, /\.titulo-jogo-historia h1::after/)
    assert.match(estiloCabecalhoCompartilhado, /min-height: 70px/)
    assert.match(estiloCabecalhoCompartilhado, /margin: 0;/)
    assert.match(estiloHistoria, /\.conteudo-centro-historia \{[^}]*flex-direction: column/)
})
