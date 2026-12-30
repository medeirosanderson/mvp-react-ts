import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { carregarComponente } from './auxiliares/carregarComponente.mjs'

const ler = caminho => readFileSync(new URL(caminho, import.meta.url), 'utf8')

test('o botão Jogar oferece Solo Ranqueado e Duelo contra IA em fluxos separados', () => {
    const perfil = ler('../src/componentes/TelaPainelPerfilSolo.tsx')
    const app = ler('../src/App.tsx')
    const escolha = ler('../src/componentes/TelaEscolhaModoSolo.tsx')
    assert.match(perfil, /: 'Jogar'/)
    assert.match(perfil, /aoAbrirPreparacaoNova\(\)/)
    assert.match(app, /!modoRanqueadoEscolhido \? <TelaEscolhaModoSolo/)
    assert.match(app, /aoRanqueado=\{\(\) => setModoRanqueadoEscolhido\(true\)\}/)
    assert.match(escolha, /Solo Ranqueado/)
    assert.match(escolha, /Duelo contra SábIA/)
    assert.match(escolha, /Continuar partida/)
    assert.match(escolha, /cartas-solo-ranqueado\.webp/)
    assert.match(escolha, /cartas-duelo-sabia\.webp/)
    assert.match(escolha, /className="escolha-modo-solo-opcao"/)
    assert.match(escolha, /escolha-modo-solo-cabecalho/)
    assert.match(escolha, /ornamento-flor-cobre\.png/)
    assert.match(escolha, /Escolha sua partida/)
    assert.match(ler('../src/componentes/TelaEscolhaModoSolo.css'), /grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/)
    assert.match(ler('../src/componentes/TelaEscolhaModoSolo.css'), /escolha-modo-solo-separador/)
    assert.match(ler('../src/componentes/TelaEscolhaModoSolo.css'), /border-bottom:2px solid #a65f35/)
    assert.match(ler('../src/componentes/TelaEscolhaModoSolo.css'), /background:#e8edcf/)
    assert.match(ler('../src/componentes/TelaEscolhaModoSolo.css'), /background:#eae8c5/)
    assert.match(ler('../src/componentes/TelaEscolhaModoSolo.css'), /width:min\(1000px,100%\)/)
    assert.match(ler('../src/componentes/TelaEscolhaModoSolo.css'), /min-height:160px/)
    assert.match(ler('../src/componentes/TelaEscolhaModoSolo.css'), /@media\(max-width:900px\)/)
    assert.match(app, /modoDueloAberto \? <TelaDueloIA/)
})

test('partida ranqueada em andamento oferece abandono para liberar uma nova', async () => {
    const TelaEscolhaModoSolo = await carregarComponente('/src/componentes/TelaEscolhaModoSolo.tsx')
    const props = { nome: 'Jogador', aoRanqueado() {}, aoDuelo() {}, aoVoltar() {}, async aoAbandonarPartida() {} }
    const comPartida = renderToStaticMarkup(createElement(TelaEscolhaModoSolo, { ...props, temPartida: true }))
    const semPartida = renderToStaticMarkup(createElement(TelaEscolhaModoSolo, { ...props, temPartida: false }))
    assert.match(comPartida, /Continuar a partida do perfil/)
    assert.doesNotMatch(semPartida, /Continuar a partida do perfil/)
    assert.match(ler('../src/App.tsx'), /aoAbandonarPartida=\{abandonarPartidaNaEscolha\}/)
})
