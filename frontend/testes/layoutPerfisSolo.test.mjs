import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const css = readFileSync(new URL('../src/componentes/TelaPerfisSolo.css', import.meta.url), 'utf8')
const componente = readFileSync(new URL('../src/componentes/TelaPerfisSolo.tsx', import.meta.url), 'utf8')

test('ações do perfil têm o mesmo tamanho, ficam empilhadas e usam o rótulo Editar', () => {
    assert.match(css, /\.acoes-cartao-perfil\s*\{[^}]*flex-direction:\s*column/s)
    assert.match(css, /\.botao-acao-perfil\s*\{[^}]*width:\s*min\(72%,\s*210px\);[^}]*height:\s*43px/s)
    assert.match(componente, /className="botao-acao-perfil continuar"[\s\S]*?<span>Continuar<\/span>/)
    assert.match(componente, /className="botao-acao-perfil editar"[\s\S]*?<span>Editar<\/span>/)
    assert.match(componente, /className="botao-acao-perfil excluir"[\s\S]*?<span>Excluir<\/span>/)
    assert.doesNotMatch(componente, /<Arte nome="renomear" rotulo="Renomear"/)
})

test('a criação do perfil de conta fica contida em um painel de papel com rolagem interna', () => {
    assert.match(css, /\.tela-perfis-conta \.dialogo-perfil-solo\s*\{[^}]*width:\s*min\(800px,[^}]*max-height:\s*84dvh;[^}]*border:\s*3px solid #963c18;[^}]*background:\s*#fff0d4 url\('\/perfis-solo\/papel\.svg'\)[^}]*box-shadow:/s)
    assert.match(css, /\.dialogo-perfil-solo\s*\{[^}]*overflow:\s*auto/s)
    assert.doesNotMatch(css, /\.tela-perfis-conta \.dialogo-perfil-solo\s*\{[^}]*background:\s*transparent/s)
})
