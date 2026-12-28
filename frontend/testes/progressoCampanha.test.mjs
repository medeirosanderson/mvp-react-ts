import test from 'node:test'
import assert from 'node:assert/strict'
import { normalizarProgressoCampanha } from '../src/dados/progressoCampanha.ts'

test('save antigo com cinco conclusões libera a primeira missão da serra', () => {
    const primeiras = Array.from({ length: 5 }, (_, i) => `missao-${i + 1}`)
    const campanha = { missoesLiberadas: primeiras, missoesConcluidas: primeiras, pontosPesquisa: 150 }
    const resultado = normalizarProgressoCampanha(campanha)
    assert.ok(resultado.missoesLiberadas.includes('missao-6'))
    assert.ok(!resultado.missoesLiberadas.includes('missao-7'))
    assert.equal(resultado.pontosPesquisa, 150)
    assert.deepEqual(campanha.missoesLiberadas, primeiras)
})

test('uma lacuna nas conclusões impede liberar missões posteriores', () => {
    const resultado = normalizarProgressoCampanha({ missoesLiberadas: ['missao-1'], missoesConcluidas: ['missao-1', 'missao-3'] })
    assert.deepEqual(resultado.missoesLiberadas, ['missao-1', 'missao-2'])
})

test('concluir a nona missão libera o primeiro bloco da Mata das Serpentes', () => {
    const concluidas = Array.from({ length: 9 }, (_, i) => `missao-${i + 1}`)
    const resultado = normalizarProgressoCampanha({ missoesLiberadas: [], missoesConcluidas: concluidas })
    assert.ok(resultado.missoesLiberadas.includes('missao-10'))
    assert.ok(resultado.missoesLiberadas.includes('missao-12'))
    assert.ok(!resultado.missoesLiberadas.includes('missao-15'))
})

test('a terceira missão da Mata abre duas missões da Caatinga', () => {
    const concluidas = [...Array.from({ length: 9 }, (_, i) => `missao-${i + 1}`), 'missao-12']
    const resultado = normalizarProgressoCampanha({ missoesConcluidas: concluidas })
    assert.ok(resultado.missoesLiberadas.includes('missao-15'))
    assert.ok(resultado.missoesLiberadas.includes('missao-16'))
    assert.ok(!resultado.missoesLiberadas.includes('missao-13'))
})

test('a segunda missão da Caatinga reabre as missões restantes da Mata das Serpentes', () => {
    const concluidas = [...Array.from({ length: 9 }, (_, i) => `missao-${i + 1}`), 'missao-12', 'missao-16']
    const resultado = normalizarProgressoCampanha({ missoesConcluidas: concluidas })
    assert.ok(resultado.missoesLiberadas.includes('missao-13'))
    assert.ok(resultado.missoesLiberadas.includes('missao-14'))
    assert.ok(!resultado.missoesLiberadas.includes('missao-17'))
})

test('concluir a última missão da Mata libera as últimas missões da Caatinga', () => {
    const concluidas = [...Array.from({ length: 9 }, (_, i) => `missao-${i + 1}`), 'missao-12', 'missao-16', 'missao-14']
    const resultado = normalizarProgressoCampanha({ missoesConcluidas: concluidas })
    assert.ok(resultado.missoesLiberadas.includes('missao-17'))
    assert.ok(resultado.missoesLiberadas.includes('missao-19'))
})
