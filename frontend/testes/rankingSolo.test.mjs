import test from 'node:test'
import assert from 'node:assert/strict'
import { carregarModulo } from './auxiliares/carregarComponente.mjs'

const ranking = await carregarModulo('/src/dados/rankingSolo.ts')

function memoriaLocal() {
    const dados = new Map()
    return {
        getItem: chave => dados.get(chave) ?? null,
        setItem: (chave, valor) => dados.set(chave, String(valor)),
        removeItem: chave => dados.delete(chave),
    }
}

test('ranking carrega os perfis sincronizados da conta', () => {
    const anterior = globalThis.localStorage
    const local = memoriaLocal()
    globalThis.localStorage = local
    try {
        local.setItem('biosdeck.perfisConta.v1', JSON.stringify([
            { id:'carcara', nome:'Carcará', avatar:0, baralho:'Bosque', xp:20, moedas:5 },
            { id:'moco', nome:'Mocó', avatar:1, baralho:'Rios e Matas', xp:10, moedas:2 },
        ]))
        assert.deepEqual(ranking.lerPerfisRankingSolo({ id:'carcara', nome:'Carcará', avatar:0, baralho:'Bosque', xp:20 }).map(perfil => perfil.id),
            ['carcara', 'moco'])
    } finally {
        if (anterior === undefined) delete globalThis.localStorage
        else globalThis.localStorage = anterior
    }
})
