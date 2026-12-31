import test from 'node:test'
import assert from 'node:assert/strict'
import { anexarCarreiraSoloLocal, mesclarPerfisConta } from '../src/dados/sincronizacaoPerfis.mjs'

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

test('migra a carreira Solo que ainda está no armazenamento local para o perfil sincronizado', () => {
    const local = { ...perfil('a', 'Carcará'), atualizadoEm: 10 }
    const carreiraSolo = { partidasConcluidas: 3, atualizadoEm: 20 }
    const migrado = anexarCarreiraSoloLocal(local, carreiraSolo)
    assert.deepEqual(migrado.carreiraSolo, carreiraSolo)
    assert.equal(migrado.atualizadoEm, 10)
})

test('mantém a carreira mais recente da conta quando o cache local está desatualizado', () => {
    const carreiraConta = { partidasConcluidas: 8, atualizadoEm: 80 }
    const perfilConta = { ...perfil('a', 'Carcará'), carreiraSolo: carreiraConta, atualizadoEm: 90 }
    const resultado = anexarCarreiraSoloLocal(perfilConta, { partidasConcluidas: 4, atualizadoEm: 40 }, 100)
    assert.equal(resultado, perfilConta)
})

test('preserva a carreira local legada ao mesclar um perfil remoto que ainda não tinha carreira', () => {
    const carreiraLocal = { partidasConcluidas:3, historicoPartidas:[{ id:'3', modo:'solo', pontuacaoFinal:71 }] }
    const local = { ...perfil('a', 'Carcará', 25), atualizadoEm:200, carreiraSolo:carreiraLocal }
    const remoto = { ...perfil('a', 'Carcará', 50), atualizadoEm:300 }
    const [resultado] = mesclarPerfisConta([local], [remoto])
    assert.equal(resultado.xp, 50)
    assert.deepEqual(resultado.carreiraSolo, carreiraLocal)
})

test('mantém a carreira remota mais recente mesmo se o perfil local antigo for migrado', () => {
    const carreiraLocal = { partidasConcluidas:3 }
    const carreiraRemota = { partidasConcluidas:8, atualizadoEm:500 }
    const local = { ...perfil('local', 'Carcará'), atualizadoEm:300, carreiraSolo:carreiraLocal }
    const remoto = { ...perfil('remoto', 'Carcará', 80), atualizadoEm:400, carreiraSolo:carreiraRemota }
    const [resultado] = mesclarPerfisConta([local], [remoto])
    assert.equal(resultado.xp, 80)
    assert.deepEqual(resultado.carreiraSolo, carreiraRemota)
})
