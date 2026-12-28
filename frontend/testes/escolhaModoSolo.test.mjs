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
    assert.match(escolha, /Duelo contra IA/)
    assert.match(escolha, /onClick=\{aoDuelo\}/)
    assert.match(app, /modoDueloAberto \? <TelaDueloIA/)
})

test('partida ranqueada em andamento oferece abandono para liberar uma nova', async () => {
    const TelaEscolhaModoSolo = await carregarComponente('/src/componentes/TelaEscolhaModoSolo.tsx')
    const props = { nome: 'Jogador', aoRanqueado() {}, aoDuelo() {}, aoVoltar() {}, async aoAbandonarPartida() {} }
    const comPartida = renderToStaticMarkup(createElement(TelaEscolhaModoSolo, { ...props, temPartida: true }))
    const semPartida = renderToStaticMarkup(createElement(TelaEscolhaModoSolo, { ...props, temPartida: false }))
    assert.match(comPartida, /Abandonar partida/)
    assert.doesNotMatch(semPartida, /Abandonar partida/)
    assert.match(ler('../src/App.tsx'), /aoAbandonarPartida=\{abandonarPartidaNaEscolha\}/)
})
