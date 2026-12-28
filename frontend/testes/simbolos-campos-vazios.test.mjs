import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'

const componente = readFileSync(new URL('../src/componentes/TelaJogoSolo.tsx', import.meta.url), 'utf8')

test('campos vazios usam apenas o símbolo SVG correspondente ao tipo', () => {
    assert.match(componente, /src="\/icones\/nicho-vegetacao\.svg"/)
    assert.match(componente, /src="\/icones\/nicho-fauna\.svg"/)
    assert.doesNotMatch(componente, /Espaço para vegetação|Espaço para animal/)
})

test('os títulos das seções reutilizam os ícones dos campos e ficam centralizados', () => {
    assert.match(componente, /className="rotulo-zona rotulo-vegetacao"[^>]*>[\s\S]*?src="\/icones\/nicho-vegetacao\.svg"[\s\S]*?Vegetação/)
    assert.match(componente, /className="rotulo-zona rotulo-animais"[^>]*>[\s\S]*?src="\/icones\/nicho-fauna\.svg"[\s\S]*?Animais/)
    const estilos = readFileSync(new URL('../src/componentes/TelaJogoSolo.css', import.meta.url), 'utf8')
    assert.match(estilos, /\.rotulo-zona\s*\{[^}]*justify-content:\s*center/s)
})

test('campos vazios continuam identificados para tecnologias assistivas e preservam os ícones', () => {
    assert.match(componente, /aria-label=\{climaAfetaCampo \? 'Campo de vegetação livre, afetado pelo clima' : 'Campo de vegetação livre'\}/)
    assert.match(componente, /aria-label=\{climaAfetaCampo \? 'Campo de animal livre, afetado pelo clima' : 'Campo de animal livre'\}/)

    for (const icone of ['nicho-vegetacao.svg', 'nicho-fauna.svg']) {
        const caminho = new URL(`../public/icones/${icone}`, import.meta.url)
        assert.ok(existsSync(caminho), icone)
        assert.match(readFileSync(caminho, 'utf8'), /<svg\b/)
    }
})
