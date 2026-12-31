import test from 'node:test'
import assert from 'node:assert/strict'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { carregarComponente } from './auxiliares/carregarComponente.mjs'

const Cartoes = await carregarComponente('/src/componentes/CartoesExpedicao.tsx')
function render(total, pagina) {
    const registros = Array.from({length:total}, (_, i) => ({
        modo:'sabia',
        id:String(i), vencedor:'jogador', pontosJogador:90-i, pontosIa:40,
        dificuldade:'medio', criadoEm:'2026-12-28T12:00:00Z', sincronizado:i !== 1,
        bonusValidado:i === 0, xpGanho:i === 0 ? 70 : 0, moedasGanhas:i === 0 ? 48 : 0,
        xpPorPontuacao:i === 0 ? 45 : 0, moedasPorPontuacao:i === 0 ? 36 : 0,
        bonusVitoriaXp:i === 0 ? 25 : 0, bonusVitoriaMoedas:i === 0 ? 12 : 0
    }))
    return renderToStaticMarkup(createElement(Cartoes, { registros, pagina }))
}

test('as duas páginas apresentam os dez resultados em ordem sem repetir partidas', () => {
    const primeira = render(10,1)
    const segunda = render(10,2)
    const placares = html => [...html.matchAll(/Você (\d+) ×/g)].map(m => Number(m[1]))
    assert.deepEqual(placares(primeira), [90,89,88,87,86])
    assert.deepEqual(placares(segunda), [85,84,83,82,81])
    assert.match(primeira, /Página anterior" disabled/)
    assert.match(segunda, /Próxima página" disabled/)
    assert.match(segunda, /Partidas 6–10 de 10/)
    assert.match(primeira, /Bônus de vitória: \+25 XP · \+12 moedas/)
    assert.match(primeira, /Total recebido: \+70 XP · \+48 moedas/)
    assert.match(primeira, /Aguardando verificação/)
    assert.match(primeira, /Sem bônus/)
})

test('histórico curto evita páginas vazias', () => {
    assert.match(render(0,1), /Nenhuma partida registrada/)
    assert.doesNotMatch(render(5,1), /Próxima página/)
    assert.match(render(7,2), /Partidas 6–7 de 7/)
    assert.match(render(3,2), /Partidas 1–3 de 3/)
})

test('histórico separa bônus de vitória aprovado, total recebido e registros antigos sem detalhamento', () => {
    const novo = { modo:'sabia', id:'novo', vencedor:'jogador', pontosJogador:81, pontosIa:54,
        dificuldade:'medio', criadoEm:'2026-12-28T12:00:00Z', sincronizado:true, bonusValidado:true,
        xpGanho:65, moedasGanhas:44, xpPorPontuacao:40, moedasPorPontuacao:32,
        bonusVitoriaXp:25, bonusVitoriaMoedas:12 }
    const legado = { ...novo, id:'legado', xpGanho:20, moedasGanhas:10,
        xpPorPontuacao:undefined, moedasPorPontuacao:undefined, bonusVitoriaXp:undefined, bonusVitoriaMoedas:undefined }
    const derrota = { ...novo, id:'derrota', vencedor:'ia', bonusValidado:false,
        xpGanho:40, moedasGanhas:32, xpPorPontuacao:40, moedasPorPontuacao:32, bonusVitoriaXp:0, bonusVitoriaMoedas:0 }
    const html = renderToStaticMarkup(createElement(Cartoes, { registros:[novo, legado, derrota], pagina:1 }))
    assert.match(html, /Bônus de vitória: \+25 XP · \+12 moedas/)
    assert.match(html, /Total recebido: \+65 XP · \+44 moedas/)
    assert.match(html, /Bônus validado · total salvo: \+20 XP · \+10 moedas/)
    assert.match(html, /Recompensa por pontuação: \+40 XP · \+32 moedas/)
})

test('o cartão Solo tem identificação visual própria e mostra a pontuação final', () => {
    const solo = { id:'partida-42', modo:'solo', criadoEm:'2026-12-28T12:00:00Z', pontuacaoFinal:73 }
    const html = renderToStaticMarkup(createElement(Cartoes, { registros:[solo], pagina:1 }))
    assert.match(html, /data-modo="solo"/)
    assert.match(html, /Partida Solo/)
    assert.match(html, /73 pontos/)
    assert.match(html, /Modo Solo/)
    assert.match(html, /Solo e contra a SábIA/)
})
