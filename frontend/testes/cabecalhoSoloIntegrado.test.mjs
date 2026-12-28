import test from 'node:test'
import assert from 'node:assert/strict'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { carregarComponente } from './auxiliares/carregarComponente.mjs'
import { readFileSync } from 'node:fs'

const Cabecalho = await carregarComponente('/src/componentes/CabecalhoPerfilSolo.tsx')
const Perfis = await carregarComponente('/src/componentes/TelaPerfisSolo.tsx')
const ignorar = () => {}

test('o cabeçalho mantém Voltar acessível sem sobrepor uma logo ou um selo ao fundo', () => {
    const html = renderToStaticMarkup(createElement(Cabecalho, { aoVoltar: ignorar, rotuloVoltar: 'Voltar ao perfil' }))
    assert.match(html, /aria-label="BiOsDeck"/)
    assert.match(html, /aria-label="Voltar ao perfil"/)
    assert.doesNotMatch(html, /<img|Modo Solo|modo-solo\.svg|cabecalho-placa/)
})

test('Voltar respeita a indisponibilidade durante o salvamento', () => {
    const html = renderToStaticMarkup(createElement(Cabecalho, { aoVoltar: ignorar, voltandoIndisponivel: true, selecaoPerfis: true }))
    assert.match(html, /cabecalho-perfil-solo-selecao/)
    assert.match(html, /<button[^>]*disabled/)
})

test('a seleção oferece os cinco espaços de criação e elimina os dois atalhos redundantes', () => {
    const html = renderToStaticMarkup(createElement(Perfis, { aoVoltar: ignorar, aoContinuar: ignorar, aoExcluir: ignorar }))
    assert.equal((html.match(/aria-label="Criar perfil no espaço \d"/g) ?? []).length, 5)
    assert.doesNotMatch(html, /novo-perfil-topo|Novo perfil|MODO SOLO|modo-solo\.svg/)
    assert.match(html, /cabecalho-perfil-solo-selecao/)
    assert.match(html, /<h1 id="titulo-perfis"><img src="\/perfis-solo\/titulo\.svg" alt="Seus perfis"\/><\/h1>/)
})

test('a seleção ocupa o viewport sem faixa inferior e usa a nova arte com título à esquerda', () => {
    const css = readFileSync(new URL('../src/componentes/TelaPerfisSolo.css', import.meta.url), 'utf8')
    assert.match(css, /fundo-perfis-solo-corpo\.webp/)
    assert.match(css, /\.tela-perfis-solo\s*\{[^}]*position:\s*fixed;[^}]*height:\s*100dvh;[^}]*overflow:\s*hidden;/s)
    assert.match(css, /grid-template-rows:\s*auto\s+1fr/)
    const cabecalho = readFileSync(new URL('../src/componentes/CabecalhoPerfilSolo.css', import.meta.url), 'utf8')
    assert.match(cabecalho, /\.cabecalho-perfil-solo-voltar\s*\{[^}]*top:\s*38%/s)
})

