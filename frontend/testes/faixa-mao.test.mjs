import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const componente = readFileSync(new URL('../src/componentes/TelaJogoSolo.tsx', import.meta.url), 'utf8')
const estilos = readFileSync(new URL('../src/componentes/TelaJogoSolo.css', import.meta.url), 'utf8')

test('a faixa separa indicadores e ações em grupos de layout', () => {
    assert.match(componente, /className="indicadores-mao"/)
    assert.match(componente, /className="botoes-mao"/)
    assert.match(estilos, /\.cabecalho-mao\s+\.botoes-mao\s*\{/)
})

test('os detalhes dos objetivos não alteram a altura da faixa', () => {
    assert.doesNotMatch(estilos, /\.objetivos-flutuantes-historia\s*>\s*div/)
    assert.match(estilos, /\.dialogo-objetivos-historia::backdrop/)
    const tela = readFileSync(new URL('../src/componentes/TelaJogoSolo.tsx', import.meta.url), 'utf8')
    assert.match(tela, /<dialog[^>]*id="janela-objetivos-historia"/)
})
