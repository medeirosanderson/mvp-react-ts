import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { idsCartasRaridadeConservacao, raridadeConservacaoCarta } from '../src/dados/raridadeConservacao.ts'

const componenteSolo = readFileSync(new URL('../src/componentes/TelaJogoSolo.tsx', import.meta.url), 'utf8')
const componenteLoja = readFileSync(new URL('../src/componentes/TelaLojaHistoria.tsx', import.meta.url), 'utf8')
const componenteBaralho = readFileSync(new URL('../src/componentes/TelaBaralhoHistoria.tsx', import.meta.url), 'utf8')
const estilos = readFileSync(new URL('../src/componentes/RaridadeConservacao.css', import.meta.url), 'utf8')
const estilosCartas = readFileSync(new URL('../src/componentes/IdentidadeCartas.css', import.meta.url), 'utf8')

test('somente as seis espécies ameaçadas aprovadas recebem raridade de conservação', () => {
    assert.deepEqual([...idsCartasRaridadeConservacao].sort(), [
        'arara-azul-de-lear',
        'ararinha-azul',
        'jacucaca',
        'pacama',
        'periquito-cara-suja',
        'soldadinho-do-araripe',
    ])
    assert.equal(raridadeConservacaoCarta('arara-azul-de-lear')?.sigla, 'VU')
    assert.equal(raridadeConservacaoCarta('ararinha-azul')?.sigla, 'CR')
    assert.equal(raridadeConservacaoCarta('ararinha-azul')?.detalhe, 'Possivelmente Extinta na Natureza')
    assert.equal(raridadeConservacaoCarta('soldadinho-do-araripe')?.sigla, 'EN')
    assert.equal(raridadeConservacaoCarta('periquito-cara-suja')?.sigla, 'EN')
    assert.equal(raridadeConservacaoCarta('jacucaca')?.sigla, 'VU')
    assert.equal(raridadeConservacaoCarta('pacama')?.sigla, 'VU')
    assert.equal(raridadeConservacaoCarta('onca-parda'), null)
})

test('a carta roxa aparece na partida, na loja e no gerenciamento do baralho; o selo fica na descrição da loja', () => {
    for (const componente of [componenteSolo, componenteLoja, componenteBaralho]) {
        assert.match(componente, /carta-rara-conservacao/)
    }
    assert.doesNotMatch(componenteSolo, /SeloRaridadeConservacao/)
    assert.doesNotMatch(componenteBaralho, /SeloRaridadeConservacao/)
    assert.match(componenteLoja, /SeloRaridadeConservacao/)
    assert.match(componenteLoja, /raridadeCartaSelecionada\.categoria/)
})

test('a raridade usa roxo escuro no habitat, na energia, nos pontos e no preço em todas as vistas', () => {
    assert.match(estilos, /linear-gradient\(145deg, #c7a5da, #a87cbe\)/)
    assert.match(estilos, /background:\s*#54266f/)
    assert.doesNotMatch(estilos, /color:\s*#a43f21/)
    assert.doesNotMatch(estilos, /color:\s*#855500/)
    assert.match(estilos, /\.custo-energia-mini,\s*\.mini-carta-loja\.carta-rara-conservacao \.pontos-mini/)
    assert.match(estilos, /moldura-conservacao\.svg/)
    assert.match(estilos, /texto-conservacao-compra/)
})

test('cartas predadoras usam paleta vermelha em todas as vistas e há espaçamento universal entre valores', () => {
    assert.match(componenteSolo, /regrasPredacao\[carta\.id\].*carta-predadora/)
    assert.match(componenteLoja, /predadora \? 'carta-predadora'/)
    assert.match(componenteBaralho, /predadora \? 'carta-predadora'/)
    assert.match(estilosCartas, /linear-gradient\(145deg, #dfa39c, #ca827b\)/)
    assert.match(estilosCartas, /background: #7f2633/)
    assert.match(estilosCartas, /column-gap: 10px/)
    assert.match(estilosCartas, /\.preco-mini-loja > span:first-child[\s\S]*gap: 10px/)
    assert.match(estilosCartas, /\.rodape-cartao-campanha[\s\S]*gap: 10px/)
})
