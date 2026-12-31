import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const css = readFileSync(new URL('../src/componentes/TelaPerfisSolo.css', import.meta.url), 'utf8')
const componente = readFileSync(new URL('../src/componentes/TelaPerfisSolo.tsx', import.meta.url), 'utf8')
const painelCss = readFileSync(new URL('../src/componentes/TelaPainelPerfilSolo.css', import.meta.url), 'utf8')
const painel = readFileSync(new URL('../src/componentes/TelaPainelPerfilSolo.tsx', import.meta.url), 'utf8')
const cabecalhoCss = readFileSync(new URL('../src/componentes/CabecalhoPerfilSolo.css', import.meta.url), 'utf8')
const app = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8')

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

test('o resumo de XP evita repetir total e nível seguinte, e mantém espaço depois do nome', () => {
    assert.match(painel, /className="painel-solo-nivel"[^>]*>\{progresso\.nivel\}/)
    assert.match(painel, /<strong>XP de carreira<\/strong>/)
    assert.doesNotMatch(painel, /XP acumulados/)
    assert.doesNotMatch(painel, /<span>\{progresso\.proximo === null \? 'Nível máximo' : `Nível/)
    assert.match(painel, /painel-solo-xp-progresso/)
    assert.match(painelCss, /h1 \+ \.painel-solo-rotulos-xp\s*\{\s*margin-top:\s*7px/)
    assert.match(painelCss, /margin:\s*10px 0 6px/)
})

test('Sair, Biblioteca e Voltar mantêm seus preenchimentos contidos e compactos', () => {
    assert.match(cabecalhoCss, /box-sizing:\s*border-box;\s*min-width:\s*104px;\s*min-height:\s*40px;\s*max-width:\s*100%/)
    assert.match(cabecalhoCss, /\.cabecalho-perfil-solo-biblioteca\s*\{[^}]*min-height:\s*40px;[^}]*max-width:\s*100%/s)
    assert.match(painelCss, /cabecalho-perfil-solo-acoes > button \{ min-width: 116px; min-height: 42px; padding: 5px 10px; \}/)
})

test('o aviso de sincronização não cobre controles durante partidas ou outros painéis', () => {
    assert.match(app, /const avisoSincronizacaoVisivel = sincronizacaoPendente && modoSoloAberto && perfil !== null[\s\S]*&&\s*!preparacaoAberta[\s\S]*&&\s*!rankingAberto[\s\S]*&&\s*!historicoDueloAberto[\s\S]*&&\s*!lojaAberta[\s\S]*&&\s*!baralhosAbertos[\s\S]*&&\s*!desafiosAbertos[\s\S]*&&\s*cartaBibliotecaId === null/)
    assert.match(app, /\{avisoSincronizacaoVisivel && <div className="aviso-sincronizacao-perfis" role="status">/)
})
