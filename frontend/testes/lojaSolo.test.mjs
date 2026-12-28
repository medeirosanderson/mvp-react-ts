import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { cartasCaatinga } from '../src/dados/cartasCaatinga.ts'
import { comprarCartaSolo, precoCartaSolo } from '../src/dados/lojaSolo.ts'

test('a loja Solo soma os acréscimos aprovados ao preço atual', () => {
    const carta = (id, { pontosBase = 2, climas = ['Seca'], marcadores = [] } = {}) => ({
        id, pontosBase, climas, marcadores,
    })
    const precoBase = (pontos) => 15 + 5 * pontos

    assert.equal(precoCartaSolo(carta('cagado', { pontosBase: 3 })), 30 + 15 + 10)
    assert.equal(precoCartaSolo(carta('jaguatirica', { pontosBase: 4 })), 50 + 20 + 5)
    assert.equal(precoCartaSolo(carta('urubu-rei', { pontosBase: 3, marcadores: ['Aproveitador'] })), 15 + 15 + 15)
    assert.equal(precoCartaSolo(carta('jaguatirica', { marcadores: ['Aproveitador'] })), 50 + 10 + 10)
    assert.equal(precoCartaSolo(carta('iguana', { climas: ['Calor', 'Seca'] })), precoBase(2) + 10)
    assert.equal(precoCartaSolo(carta('pacama', { pontosBase: 3, climas: ['Chuva', 'Seca'] })), 50 + 60 + 15 + 5 + 10 + 30)
    const cagadoDoisClimas = { ...cartasCaatinga.find((item) => item.id === 'cagado'), climas: ['Chuva', 'Seca'] }
    assert.equal(precoCartaSolo(cagadoDoisClimas), 30 + 10 + 10 + 10)
})

test('os acréscimos por bônus de entrada, clima, função e raridade se acumulam', () => {
    const porId = new Map(cartasCaatinga.map((carta) => [carta.id, carta]))
    const base = porId.get('cagado')
    const combinada = { ...base, id: 'pacama', marcadores: [...base.marcadores], climas: ['Chuva', 'Seca'] }
    const precoOriginal = (carta) => {
        const predacao = carta.id === 'pacama' ? 50 : 0
        const bonus = carta.id === 'cagado' ? 30 : 0
        const rara = carta.id === 'pacama' ? 60 : 0
        return (predacao + bonus + rara || 15) + 5 * carta.pontosBase
    }
    assert.equal(precoCartaSolo(combinada), precoOriginal(combinada) + 5 + 10 + 30)
})

test('loja e baralho usam o painel agrupado de filtros e permitem mostrar todas as cartas', () => {
    const loja = readFileSync(new URL('../src/componentes/TelaLojaSolo.tsx', import.meta.url), 'utf8')
    const baralho = readFileSync(new URL('../src/componentes/TelaBaralhosSolo.tsx', import.meta.url), 'utf8')
    const painel = readFileSync(new URL('../src/componentes/FiltrosCartasSolo.tsx', import.meta.url), 'utf8')
    for (const label of ['Clima', 'Características', 'Mostrar todas', 'Fechar']) {
        assert.ok(painel.includes(label), `Painel precisa da opção ${label}`)
    }
    for (const label of ['Predadores', 'Oportunistas', 'Ameaçadas ou extintas', 'Frutíferas']) {
        assert.ok(loja.includes(label), `Loja precisa do filtro ${label}`)
    }
    assert.match(painel, /Menor valor/)
    assert.match(painel, /Maior valor/)
    assert.match(loja, /idPainel="painel-filtros-loja-solo"/)
    assert.match(baralho, /idPainel="painel-filtros-preset-solo"/)
    assert.match(baralho, /idPainel="painel-filtros-colecao-solo"/)
})

test('a primeira compra de cada carta de conservação desbloqueia um emblema sem duplicá-lo', () => {
    const perfil = { id: 'teste', nome: 'Teste', avatar: 0, baralho: 'Bosque', xp: 0, moedas: 1000 }
    const comprado = comprarCartaSolo(perfil, 'pacama', 1)
    assert.deepEqual(comprado.emblemasConservacao, ['pacama'])
    const repetido = comprarCartaSolo(comprado, 'pacama', 1)
    assert.deepEqual(repetido.emblemasConservacao, ['pacama'])
})

test('a loja substitui a mensagem genérica por aviso central com arte na primeira compra rara', () => {
    const loja = readFileSync(new URL('../src/componentes/TelaLojaSolo.tsx', import.meta.url), 'utf8')
    const alerta = readFileSync(new URL('../src/componentes/AlertaEmblemaRaroSolo.tsx', import.meta.url), 'utf8')
    assert.match(loja, /if \(emblemaNovo\) setEmblemaRaroNovo\(carta\.id\)/)
    assert.match(loja, /<AlertaEmblemaRaroSolo idCarta=\{emblemaRaroNovo\}/)
    assert.match(alerta, /Emblema desbloqueado!/)
    assert.match(alerta, /<EmblemaSolo familia=\{`conservacao-\$\{idCarta\}`\}/)
    assert.match(alerta, /Emblemas Raros/)
})
