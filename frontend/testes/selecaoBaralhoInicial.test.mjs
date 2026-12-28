import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
    cartasAnimaisIniciais, cartasDoRascunhoInicial, cartasPredadorasIniciais,
    cartasVegetacaoInicial, contarCopias, idsCartasPermitidasBaralhoInicial,
    sortearAnimaisIniciais, sortearBaralhoInicial, sortearPredadorInicial,
    sortearVegetacoesIniciais, validarRascunhoBaralhoInicial,
} from '../src/dados/selecaoBaralhoInicial.ts'
import { regrasPredacao } from '../src/dados/regrasPredacao.ts'

test('o sorteio inicial cria 8 vegetações, um predador e 21 outros animais', () => {
    const rascunho = sortearBaralhoInicial(() => 0.37)
    assert.equal(contarCopias(rascunho.vegetacoes), 8)
    assert.ok(rascunho.predador)
    assert.equal(contarCopias(rascunho.animais), 21)
    assert.equal(Object.values(cartasDoRascunhoInicial(rascunho)).reduce((a, b) => a + b, 0), 30)
    assert.equal(validarRascunhoBaralhoInicial(rascunho), null)
    assert.ok(cartasPredadorasIniciais.some(carta => carta.id === rascunho.predador))
    assert.ok(Object.keys(rascunho.animais).every(id => !regrasPredacao[id]))
    for (const grupo of [rascunho.vegetacoes, rascunho.animais]) {
        assert.ok(Object.values(grupo).every(quantidade => quantidade <= 2))
    }
})

test('as categorias de escolha só apresentam cartas do tipo correspondente', () => {
    assert.equal(idsCartasPermitidasBaralhoInicial.size, 45)
    assert.equal(cartasVegetacaoInicial.length + cartasPredadorasIniciais.length + cartasAnimaisIniciais.length, 45)
    assert.equal(cartasVegetacaoInicial.length, 14)
    assert.equal(cartasPredadorasIniciais.length, 3)
    assert.equal(cartasAnimaisIniciais.length, 28)
    assert.ok(cartasVegetacaoInicial.length > 0)
    assert.ok(cartasAnimaisIniciais.length > 0)
    assert.ok(cartasPredadorasIniciais.length > 0)
    assert.ok(cartasVegetacaoInicial.every(carta => carta.tipo === 'Vegetação'))
    assert.ok(cartasAnimaisIniciais.every(carta => carta.tipo === 'Animal' && !regrasPredacao[carta.id]))
    assert.ok(cartasPredadorasIniciais.every(carta => carta.tipo === 'Animal' && Boolean(regrasPredacao[carta.id])))
})

test('o sorteio por etapa preenche somente a categoria atual', () => {
    assert.equal(contarCopias(sortearVegetacoesIniciais(() => 0.4)), 8)
    assert.ok(cartasPredadorasIniciais.some(carta => carta.id === sortearPredadorInicial(() => 0.4)))
    assert.equal(contarCopias(sortearAnimaisIniciais(() => 0.4)), 21)
})

test('a criação avança por categorias e mostra revisão antes de confirmar', () => {
    const tela = readFileSync(new URL('../src/componentes/TelaPerfisSolo.tsx', import.meta.url), 'utf8')
    assert.match(tela, /Escolha 8 vegetações/)
    assert.match(tela, /Escolha 1 predador/)
    assert.match(tela, /Escolha 21 animais/)
    assert.match(tela, /Revise seu baralho inicial/)
    assert.match(tela, /Confirmar perfil/)
    assert.match(tela, /Voltar à seleção/)
    assert.doesNotMatch(tela, /role="tab"/)
})
