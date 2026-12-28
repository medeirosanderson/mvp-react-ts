import test from 'node:test'
import assert from 'node:assert/strict'
import { cartasCaatinga } from '../src/dados/cartasCaatinga.ts'
import { cartaCorrespondeFiltrosSolo } from '../src/dados/filtrosCartasSolo.ts'

const semFiltros = { tipos: [], habitats: [], climas: [], caracteristicas: [] }
const carta = (id) => cartasCaatinga.find((item) => item.id === id)
const filtra = (id, selecoes = semFiltros, busca = '') => {
    const item = carta(id)
    assert.ok(item, `carta ${id} existe no catálogo`)
    return cartaCorrespondeFiltrosSolo(item, item.nome, selecoes, busca)
}

test('sem seleções, o filtro inclui todas as cartas do catálogo', () => {
    assert.equal(cartasCaatinga.filter(item => cartaCorrespondeFiltrosSolo(item, item.nome, semFiltros, '')).length, cartasCaatinga.length)
})

test('opções da mesma categoria usam OU e categorias diferentes usam E', () => {
    assert.equal(filtra('quipa', { ...semFiltros, caracteristicas: ['Predadores', 'Frutíferas'] }), true)
    assert.equal(filtra('moco', { ...semFiltros, caracteristicas: ['Predadores', 'Ameaçadas ou extintas'] }), false)
    assert.equal(filtra('moco', { ...semFiltros, climas: ['Seca', 'Calor'] }), true)
    assert.equal(filtra('moco', { ...semFiltros, climas: ['Chuva'] }), false)
    assert.equal(filtra('moco', { tipos: ['Vegetação'], habitats: [], climas: [], caracteristicas: [] }), false)
})

test('as características de conservação, predação e fruto identificam as cartas corretas', () => {
    assert.equal(filtra('onca-parda', { ...semFiltros, caracteristicas: ['Predadores'] }), true)
    assert.equal(filtra('quipa', { ...semFiltros, caracteristicas: ['Frutíferas'] }), true)
    assert.equal(filtra('moco', { ...semFiltros, caracteristicas: ['Frutíferas'] }), false)
    assert.equal(filtra('arara-azul-de-lear', { ...semFiltros, caracteristicas: ['Ameaçadas ou extintas'] }), true)
    assert.equal(filtra('moco', { ...semFiltros, caracteristicas: ['Ameaçadas ou extintas'] }), false)
})

test('busca textual é combinada com os demais filtros', () => {
    assert.equal(filtra('moco', semFiltros, 'moc'), true)
    assert.equal(filtra('moco', { ...semFiltros, habitats: ['Água'] }, 'moc'), false)
    assert.equal(filtra('moco', semFiltros, 'sapo'), false)
})
