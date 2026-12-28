import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const cssBaralho = readFileSync(new URL('../src/componentes/TelaBaralhoHistoria.css', import.meta.url), 'utf8')
const cssLoja = readFileSync(new URL('../src/componentes/TelaLojaHistoria.css', import.meta.url), 'utf8')
const cssPartida = readFileSync(new URL('../src/componentes/TelaJogoSolo.css', import.meta.url), 'utf8')

test('o filtro Exibir tem largura própria para os rótulos completos', () => {
    assert.match(cssBaralho, /\.escopo-colecao-campanha select\s*\{[^}]*inline-size:\s*max-content;/)
    assert.match(cssBaralho, /\.escopo-colecao-campanha select\s*\{[^}]*min-inline-size:\s*11rem;/)
})

test('as cartas do baralho, da loja e da partida usam a mesma proporção', () => {
    assert.match(cssBaralho, /\.cartao-resumo-campanha\s*\{[^}]*aspect-ratio:\s*var\(--proporcao-carta\);/)
    assert.match(cssLoja, /\.mini-carta-loja\s*\{[^}]*aspect-ratio:\s*var\(--proporcao-carta\);/)
    assert.match(cssPartida, /\.fileira-mao \.carta-visual\s*\{[^}]*aspect-ratio:\s*var\(--proporcao-carta\);/)
    assert.match(cssPartida, /\.carta-visual\s*\{[^}]*aspect-ratio:\s*var\(--proporcao-carta\);/)
})

test('baralho, prateleira da loja e mão compartilham a largura máxima das cartas de lista', () => {
    assert.match(cssBaralho, /\.grade-cartas-baralho\.grade-cartas-campanha\s*\{[^}]*grid-template-columns:[^;]+var\(--largura-carta\)/)
    assert.match(cssLoja, /\.mini-carta-loja\s*\{[^}]*width:\s*min\(100%, var\(--largura-carta\)\)/)
    assert.match(cssPartida, /\.navegacao-mao \.carta-mao-com-acoes\s*\{[^}]*width:\s*min\(100%, var\(--largura-carta\)\)/)
})
