import test from 'node:test'
import assert from 'node:assert/strict'
import { comboEnergiaMarmeleiroJuremaAtivo } from '../src/dados/comboEnergiaMarmeleiroJurema.ts'
import { bonusHabitatPorCarta, combosAtivosHistoria, pontosHabitatNoBloco } from '../src/dados/regrasMissaoHistoria.ts'

test('Marmeleiro-preto e Jurema-preta formam combo ativo de energia', () => {
    const marmeleiro = {
        idCarta: 'marmeleiro-preto',
        carta: { habitatPrincipal: 'Arbustos', habitats: ['Arbustos'], climas: ['Chuva'] },
    }
    const jurema = {
        idCarta: 'jurema-preta',
        carta: { habitatPrincipal: 'Árvores', habitats: ['Árvores', 'Arbustos'], climas: ['Chuva'] },
    }
    const estado = {
        vegetacaoEmCampo: [marmeleiro, jurema],
        animaisEmCampo: [],
        eventoClimaticoAtual: 'TEMPO_SECO',
    }

    assert.equal(comboEnergiaMarmeleiroJuremaAtivo(estado.vegetacaoEmCampo.map(carta => carta.idCarta)), true)
    assert.ok(combosAtivosHistoria(estado).includes('jurema-preta+marmeleiro-preto'))
    assert.equal(comboEnergiaMarmeleiroJuremaAtivo(['marmeleiro-preto']), false)
})

test('a sinergia geral ignora habitats secundários, como Campo aberto da Capivara', () => {
    const estado = {
        vegetacaoEmCampo: [],
        animaisEmCampo: [
            { idCarta: 'capivara', carta: { habitatPrincipal: 'Água', habitats: ['Água', 'Campo aberto'] } },
            { idCarta: 'animal-campo-1', carta: { habitatPrincipal: 'Campo aberto', habitats: ['Campo aberto'] } },
            { idCarta: 'animal-campo-2', carta: { habitatPrincipal: 'Campo aberto', habitats: ['Campo aberto'] } },
        ],
    }

    assert.equal(bonusHabitatPorCarta(estado, 'Água'), 0)
    assert.equal(bonusHabitatPorCarta(estado, 'Campo aberto'), 0)
    assert.equal(pontosHabitatNoBloco(estado), 0)
})

test('missões não contam os combos removidos de Mão-pelada nem o trio Morcego + Abelha + florada', () => {
    const carta = (idCarta, habitatPrincipal) => ({ idCarta, carta: { habitatPrincipal, habitats: [habitatPrincipal], climas: [] } })
    const estado = {
        vegetacaoEmCampo: [carta('umbuzeiro', 'Árvores'), carta('mandacaru', 'Rocha')],
        animaisEmCampo: [carta('mao-pelada', 'Água'), carta('curimata-pacu', 'Água'),
            carta('morcego-beija-flor', 'Árvores'), carta('abelha-jandaira', 'Árvores')],
        eventoClimaticoAtual: 'TEMPO_SECO',
    }
    const combos = combosAtivosHistoria(estado)
    assert.equal(combos.includes('mao-pelada+peixes'), false)
    assert.equal(combos.includes('morcego+abelha+florada'), false)
})
