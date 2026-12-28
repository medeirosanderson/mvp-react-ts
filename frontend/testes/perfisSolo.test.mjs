import test from 'node:test'
import assert from 'node:assert/strict'
import { AVATARES_SOLO, avatarDoPerfil, distribuirPerfisSolo } from '../src/dados/perfisSolo.ts'

const perfil = (id, slot) => ({ id, nome: id, avatar: 0, baralho: 'Bosque', xp: 0, slot })

test('o seletor mantém cinco espaços, inclusive quando todos estão vazios', () => {
    assert.deepEqual(distribuirPerfisSolo([]), Array(5).fill(null))
})

test('perfis antigos recebem um espaço e os perfis com posição mantêm seu lugar', () => {
    const slots = distribuirPerfisSolo([perfil('Lia'), perfil('Rafa', 0), perfil('Davi', 4)])
    assert.deepEqual(slots.map(p => p?.id ?? null), ['Rafa', 'Lia', null, null, 'Davi'])
    assert.equal(slots[1].slot, 1)
    assert.equal(distribuirPerfisSolo(slots.filter(p => p && p.id !== 'Rafa'))[1].id, 'Lia')
})

test('a lista tem 25 avatares distintos e a onça-parda ocupa a quarta opção', () => {
    assert.equal(new Set(AVATARES_SOLO.map(([id]) => id)).size, 25)
    assert.equal(avatarDoPerfil(3).nome, 'Onça-parda')
})
