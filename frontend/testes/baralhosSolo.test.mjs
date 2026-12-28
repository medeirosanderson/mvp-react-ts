import test from 'node:test'
import assert from 'node:assert/strict'
import {
    CARTAS_BARALHOS_INICIAIS_SOLO, dadosIniciaisBaralhoSolo, limitePresetsSolo,
    migrarPresetsSolo, totalCartasPresetSolo, validarPresetSolo,
} from '../src/dados/baralhosSolo.ts'

test('cada baralho inicial cria um preset e uma coleção de 30 cartas', () => {
    for (const nome of Object.keys(CARTAS_BARALHOS_INICIAIS_SOLO)) {
        const dados = dadosIniciaisBaralhoSolo(nome)
        assert.equal(totalCartasPresetSolo(dados.presets[0].cartas), 30, nome)
        assert.equal(totalCartasPresetSolo(dados.colecao), 30, nome)
        assert.equal(dados.presetAtivoId, dados.presets[0].id)
        assert.ok(Object.values(dados.presets[0].cartas).every(q => q <= 2), nome)
    }
})

test('o limite de presets segue os níveis aprovados', () => {
    assert.deepEqual([1, 4, 5, 9, 10, 19, 20].map(limitePresetsSolo), [1, 1, 2, 2, 3, 3, 4])
})

test('a composição valida total, limite de cópias e estoque do perfil', () => {
    assert.match(validarPresetSolo({ especie: 2 }, { especie: 2 }), /pelo menos 30/)
    assert.match(validarPresetSolo({ especie: 51 }, { especie: 51 }), /no máximo 50/)
    assert.match(validarPresetSolo({ especie: 3, ...Object.fromEntries(Array.from({ length: 14 }, (_, i) => [`outra-${i}`, 2])) }, {}), /duas vezes/)
    const cartas30 = Object.fromEntries(Array.from({ length: 15 }, (_, i) => [`carta-${i}`, 2]))
    assert.match(validarPresetSolo(cartas30, {}), /coleção/)
    assert.equal(validarPresetSolo(cartas30, cartas30), null)
})

test('o nome personalizado é normalizado e preservado no preset do perfil', () => {
    const perfil = { id: 'p1', nome: 'Perfil', avatar: 0, baralho: 'Bosque', xp: 0, moedas: 0, ...dadosIniciaisBaralhoSolo('Bosque') }
    perfil.presets = [{ ...perfil.presets[0], nome: '  Meu baralho de verão  ' }]
    const salvo = migrarPresetsSolo(perfil)
    assert.equal(salvo.presets[0].nome, 'Meu baralho de verão')
    perfil.presets = [{ ...perfil.presets[0], nome: 'Nome personalizado maior do que vinte e quatro' }]
    assert.equal(migrarPresetsSolo(perfil).presets[0].nome.length, 24)
})

test('perfil Solo antigo migra o identificador do Galo-da-campina sem perder cópias', () => {
    const iniciais = dadosIniciaisBaralhoSolo('Bosque')
    const cartasAntigas = { ...iniciais.colecao, 'cardeal-do-nordeste': 2 }
    const migrado = migrarPresetsSolo({
        baralho: 'Bosque', colecao: cartasAntigas,
        presets: [{ id: 'preset-1', nome: 'Meu baralho', cartas: cartasAntigas }], presetAtivoId: 'preset-1',
    })
    assert.equal(migrado.colecao['cardeal-do-nordeste'], undefined)
    assert.equal(migrado.colecao['galo-da-campina'], 2)
    assert.equal(migrado.presets[0].cartas['galo-da-campina'], 2)
})

test('perfil Solo migra cartas retiradas para as quatro vegetações de campo aberto', () => {
    const iniciais = dadosIniciaisBaralhoSolo('Bosque')
    const base = Object.fromEntries(Array.from({ length: 13 }, (_, i) => [`carta-existente-${i}`, 2]))
    const perfil = {
        id: 'p1', nome: 'Perfil', avatar: 0, baralho: 'Bosque', xp: 0, moedas: 0,
        colecao: { ...base, aroeira: 1, angico: 1, 'pau-branco': 1, sabia: 1 },
        presets: [{ id: 'preset-1', nome: 'Baralho antigo', cartas: { ...base, aroeira: 1, angico: 1, 'pau-branco': 1, sabia: 1 } }],
        presetAtivoId: 'preset-1',
    }
    const migrado = migrarPresetsSolo(perfil)
    assert.deepEqual(Object.fromEntries(Object.entries(migrado.colecao).filter(([id]) => id.startsWith('carta-existente-'))), base)
    assert.deepEqual(Object.fromEntries(Object.entries(migrado.colecao).filter(([id]) => id.startsWith('capim-') || id === 'mata-pasto' || id === 'alfafinha-do-nordeste')), {
        'capim-panasco': 1, 'mata-pasto': 1, 'capim-de-raiz': 1, 'alfafinha-do-nordeste': 1,
    })
    assert.equal(totalCartasPresetSolo(migrado.presets[0].cartas), 30)
    assert.equal(Object.keys(iniciais.colecao).includes('angico'), false)
})
