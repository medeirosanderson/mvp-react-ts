import test from 'node:test'
import assert from 'node:assert/strict'
import { cartasCaatinga } from '../src/dados/cartasCaatinga.ts'
import { regrasPredacao } from '../src/dados/regrasPredacao.ts'
import { criarPreparacaoDuelo, escolherOferta, escolherOfertaIA } from '../src/dados/dueloIaCore.mjs'

const sorteio = () => .37
const cartasDaParte = (estado, lado) => {
    const chave = lado === 'jogador' ? 'Jogador' : 'IA'
    return [...estado[`baralho${chave}`], ...estado[`mao${chave}`], ...estado[`oferta${chave}`]]
}
const validarComposicao = cartas => {
    assert.equal(cartas.length, 50)
    const tipos = new Map()
    for (const copia of cartas) tipos.set(copia.carta.id, (tipos.get(copia.carta.id) ?? 0) + 1)
    const vegetacoes = [...tipos].filter(([id]) => cartas.find(copia => copia.carta.id === id).carta.tipo === 'Vegetação').map(([, n]) => n)
    const predadores = [...tipos].filter(([id]) => Object.hasOwn(regrasPredacao, id)).map(([, n]) => n)
    const animais = [...tipos].filter(([id]) => {
        const carta = cartas.find(copia => copia.carta.id === id).carta
        return carta.tipo === 'Animal' && !Object.hasOwn(regrasPredacao, id)
    }).map(([, n]) => n)
    assert.equal(vegetacoes.filter(n => n === 2).length, 7)
    assert.equal(vegetacoes.filter(n => n === 1).length, 3)
    assert.equal(animais.filter(n => n === 2).length, 10)
    assert.equal(animais.filter(n => n === 1).length, 7)
    assert.equal(predadores.length, 6)
    assert.ok(predadores.every(n => n === 1))
}

test('preparação forma dois baralhos independentes de 50 com composição aprovada', () => {
    const estado = criarPreparacaoDuelo(cartasCaatinga, sorteio)
    assert.equal(estado.baralhoJogador.length, 43)
    assert.equal(estado.baralhoIA.length, 43)
    assert.equal(estado.maoJogador.length, 2)
    assert.equal(estado.maoIA.length, 2)
    assert.equal(estado.ofertaJogador.length, 5)
    assert.equal(estado.ofertaIA.length, 5)
    validarComposicao(cartasDaParte(estado, 'jogador'))
    validarComposicao(cartasDaParte(estado, 'ia'))
    const ids = [...cartasDaParte(estado, 'jogador'), ...cartasDaParte(estado, 'ia')].map(copia => copia.idDaCopia)
    assert.equal(new Set(ids).size, 100)
    const predadores = [...cartasDaParte(estado, 'jogador'), ...cartasDaParte(estado, 'ia')]
        .map(copia => copia.carta.id).filter(id => Object.hasOwn(regrasPredacao, id))
    for (const id of ['traira', 'cobra-preta', 'suindara', 'carcara', 'cascavel']) assert.ok(predadores.includes(id))
})

test('seleções individuais completam as mãos de cinco e devolvem as recusadas ao baralho dono', () => {
    let estado = criarPreparacaoDuelo(cartasCaatinga, sorteio)
    assert.throws(() => escolherOferta(estado, 'jogador', ['invalida', 'invalida', 'invalida']))
    const idsJogador = estado.ofertaJogador.slice(0, 3).map(copia => copia.idDaCopia)
    estado = escolherOferta(estado, 'jogador', idsJogador)
    estado = escolherOfertaIA(estado)
    assert.equal(estado.maoJogador.length, 5)
    assert.equal(estado.maoIA.length, 5)
    assert.equal(estado.baralhoJogador.length, 45)
    assert.equal(estado.baralhoIA.length, 45)
    validarComposicao(cartasDaParte(estado, 'jogador'))
    validarComposicao(cartasDaParte(estado, 'ia'))
    const ids = [...cartasDaParte(estado, 'jogador'), ...cartasDaParte(estado, 'ia')].map(copia => copia.idDaCopia)
    assert.equal(new Set(ids).size, 100)
})
