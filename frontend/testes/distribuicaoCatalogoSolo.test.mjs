import test from 'node:test'
import assert from 'node:assert/strict'
import { cartasCaatinga } from '../src/dados/cartasCaatinga.ts'

test('o catálogo sincroniza 100 cartas com um só habitat e as afinidades aprovadas', () => {
    assert.equal(cartasCaatinga.length, 100)
    assert.equal(new Set(cartasCaatinga.map((carta) => carta.id)).size, 100)
    assert.ok(cartasCaatinga.every((carta) => carta.habitats.length === 1))

    const totaisClima = Object.fromEntries(['Seca', 'Chuva', 'Calor'].map((clima) => [
        clima,
        cartasCaatinga.filter((carta) => carta.climas.includes(clima)).length,
    ]))
    assert.deepEqual(totaisClima, { Seca: 58, Chuva: 35, Calor: 22 })
    assert.ok(cartasCaatinga.every((carta) => new Set(carta.climas).size === carta.climas.length))
    assert.equal(cartasCaatinga.filter((carta) => new Set(carta.climas).size === 2).length, 15)

    const habitat = (id) => cartasCaatinga.find((carta) => carta.id === id)?.habitatPrincipal
    assert.equal(habitat('punare'), 'Rocha')
    assert.equal(habitat('prea'), 'Campo aberto')
    assert.equal(habitat('arara-azul-de-lear'), 'Rocha')
    assert.equal(habitat('macambira'), 'Rocha')
    assert.equal(habitat('caroa'), 'Rocha')
})
