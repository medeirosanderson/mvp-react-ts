import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const componente = readFileSync(new URL('../src/componentes/TelaJogoSolo.tsx', import.meta.url), 'utf8')
const estilos = readFileSync(new URL('../src/componentes/TelaJogoSolo.css', import.meta.url), 'utf8')

test('o topo compacto separa clima e turno dos recursos e agrupa as ações da mão', () => {
    const indicadores = readFileSync(new URL('../src/componentes/IndicadoresMesa.tsx', import.meta.url), 'utf8')
    const estilosMesa = readFileSync(new URL('../src/componentes/MesaCompacta.css', import.meta.url), 'utf8')
    assert.match(indicadores, /<header className="mesa-topo">[\s\S]*?<div className="mesa-periodo">[\s\S]*?mesa-clima[\s\S]*?mesa-turno\.png[\s\S]*?<div className="mesa-recursos">/)
    assert.match(componente, /<div className="mesa-acoes" aria-label="Ações da mão">/)
    assert.match(estilosMesa, /\.mesa-topo\s*\{[\s\S]*?grid-template-columns:/)
    assert.match(estilosMesa, /\.mesa-periodo,\s*\.mesa-recursos\s*\{[^}]*display:flex/)
})

test('os detalhes dos objetivos não alteram a altura da faixa', () => {
    assert.doesNotMatch(estilos, /\.objetivos-flutuantes-historia\s*>\s*div/)
    assert.match(estilos, /\.dialogo-objetivos-historia::backdrop/)
    const tela = readFileSync(new URL('../src/componentes/TelaJogoSolo.tsx', import.meta.url), 'utf8')
    assert.match(tela, /<dialog[^>]*id="janela-objetivos-historia"/)
})
