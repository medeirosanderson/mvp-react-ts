import test from 'node:test'
import assert from 'node:assert/strict'
import { efeitosEventos, resumoCamposAfetados } from '../src/dados/resumoEventoClimatico.ts'

test('o resumo informa as pontuações aprovadas por quantidade de campos', () => {
    assert.match(efeitosEventos.TEMPORAL, /afinidade Chuva recebem \+2 pontos na vegetação ou \+1 nos animais/)
    assert.match(efeitosEventos.CHEIA, /recebem \+1 ponto/)
    assert.match(efeitosEventos.VENTO_FORTE, /recebe \+2 pontos/)
    assert.match(efeitosEventos.CHUVA_FORA_DE_EPOCA, /Frutífera/)
    assert.match(efeitosEventos.SECA_FORTE, /\+2 pontos/)
    assert.match(efeitosEventos.SECA_FORTE, /afinidade Chuva perdem 1 ponto/)
    assert.match(efeitosEventos.TEMPORAL, /afinidade Seca ou Calor perdem 1 ponto/)
    assert.match(efeitosEventos.CHEIA, /afinidade Seca ou Calor perdem 1 ponto/)
    assert.match(efeitosEventos.CALOR_ESCALDANTE, /afinidade Chuva perdem 1 ponto/)
    assert.match(efeitosEventos.CALOR, /afinidade Calor recebem \+2 pontos/)
    assert.match(efeitosEventos.CALOR, /afinidade Chuva perdem 1 ponto/)
})

test('o resumo dos espaços mostra separadamente vegetação e animais', () => {
    assert.equal(
        resumoCamposAfetados({ camposVegetacaoAfetados: [0], camposAnimaisAfetados: [1, 2] }),
        '3 slots afetados: 1 de vegetação e 2 de animais.',
    )
    assert.equal(
        resumoCamposAfetados({ camposVegetacaoAfetados: [], camposAnimaisAfetados: [] }),
        'Nenhum espaço do ecossistema é afetado por este clima.',
    )
})

test('todos os eventos climáticos têm um resumo informativo', () => {
    const eventos = ['SECA_FORTE', 'TEMPO_SECO', 'TEMPORAL', 'CHEIA', 'CALOR_ESCALDANTE', 'PRIMEIRAS_CHUVAS', 'CHUVA_FORA_DE_EPOCA', 'VENTO_FORTE', 'CALOR']
    for (const evento of eventos) assert.ok(efeitosEventos[evento]?.length > 0, evento)
})
