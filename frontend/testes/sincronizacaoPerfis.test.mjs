import test from 'node:test'
import assert from 'node:assert/strict'
import { mesclarPerfisConta } from '../src/dados/sincronizacaoPerfis.mjs'

const perfil = (id, nome, xp = 0) => ({ id, nome, avatar: 0, baralho: 'Bosque', xp, moedas: 0 })

test('migra todos os perfis locais quando a conta remota ainda está vazia', () => {
    const locais = [perfil('a', 'Carcará', 35), perfil('b', 'Mocó', 12)]
    assert.deepEqual(mesclarPerfisConta(locais, []), locais)
})

test('preserva a cópia da conta quando o mesmo nick existe em dois dispositivos', () => {
    const locais = [perfil('local', 'Carcará', 10), perfil('outro-local', 'Mocó')]
    const remotos = [perfil('remoto', 'CARCARÁ', 80)]
    assert.deepEqual(mesclarPerfisConta(locais, remotos), [remotos[0], locais[1]])
})

test('preserva a alteração offline quando ela tem uma revisão mais nova', () => {
    const locais = [{ ...perfil('local', 'Carcará', 15), atualizadoEm: 200 }]
    const remotos = [{ ...perfil('remoto', 'Carcará', 10), atualizadoEm: 100 }]
    assert.deepEqual(mesclarPerfisConta(locais, remotos), [locais[0]])
})

test('não duplica ID ou nick e respeita os cinco espaços de perfil', () => {
    const remotos = [perfil('a', 'Carcará'), perfil('b', 'Mocó'), perfil('c', 'Preá'), perfil('d', 'Onça-parda')]
    const locais = [perfil('a', 'Carcará'), perfil('e', 'Mocó'), perfil('f', 'Tatu-peba'), perfil('g', 'Jiboia')]
    assert.deepEqual(mesclarPerfisConta(locais, remotos).map(item => item.id), ['a', 'b', 'c', 'd', 'f'])
})
