import test from 'node:test'
import assert from 'node:assert/strict'
import { emblemasPrincipaisPerfil } from '../src/dados/emblemasPerfilSolo.ts'

test('o perfil destaca só as três conquistas com maior estágio, mesmo após as seis primeiras famílias', () => {
    const emblemas = [1, 2, 3, 1, 2, 4, 8].map((etapa, familia) => ({ familia, etapa }))
    const antes = structuredClone(emblemas)
    assert.deepEqual(emblemasPrincipaisPerfil(emblemas).map(e => e.familia), [6, 5, 2])
    assert.deepEqual(emblemas, antes, 'a coleção completa continua intacta para a janela Ver mais')
})

test('empates preservam a ordem das famílias e não incluem emblemas ainda não conquistados', () => {
    const emblemas = [{ familia: 'bloqueado', etapa: 0 }, { familia: 'a', etapa: 2 }, { familia: 'b', etapa: 2 }, { familia: 'c', etapa: 2 }, { familia: 'd', etapa: 2 }]
    assert.deepEqual(emblemasPrincipaisPerfil(emblemas).map(e => e.familia), ['a', 'b', 'c'])
})

test('perfis novos e coleções com menos de três emblemas não recebem conquistas artificiais', () => {
    assert.deepEqual(emblemasPrincipaisPerfil([]), [])
    assert.deepEqual(emblemasPrincipaisPerfil([{ etapa: 0 }]), [])
    assert.deepEqual(emblemasPrincipaisPerfil([{ etapa: 1 }, { etapa: 3 }]), [{ etapa: 3 }, { etapa: 1 }])
})
