import test from 'node:test'
import assert from 'node:assert/strict'
import { detalharPontuacaoCarta } from '../src/dados/detalhamentoPontuacaoCarta.ts'

const carta = (id, nome, tipo, habitat, marcadores = []) => ({
    id, nome, tipo, habitatPrincipal: habitat, habitats: [habitat], marcadores,
})
const campo = (carta, pontosBase, bonusPontos, posicao, alimentacoes = 0) => ({
    idCarta: carta.id, carta, pontosBase, bonusPontos, posicao, alimentacoes, idsDasCopias: [carta.id],
})
const facheiro = campo(carta('facheiro', 'Facheiro', 'Vegetação', 'Rocha', ['Frutífera']), 3, 1, 0)
const mandacaru = campo(carta('mandacaru', 'Mandacaru', 'Vegetação', 'Rocha', ['Frutífera']), 3, 0, 1)
const moco = campo(carta('moco', 'Mocó', 'Animal', 'Rocha', ['Consumidor de frutos']), 2, 1, 0)
const cascavel = campo(carta('cascavel', 'Cascavel', 'Animal', 'Rocha'), 3, 2, 1, 2)
const estado = {
    vegetacaoEmCampo: [facheiro, mandacaru], animaisEmCampo: [moco, cascavel],
    camposVegetacaoAfetados: [], camposAnimaisAfetados: [0], eventoClimaticoAtual: 'TEMPO_SECO',
}

test('a conta das cartas rochos distingue combo limitado, predações e habitat', () => {
    const resultados = [facheiro, mandacaru, moco, cascavel].map(item => detalharPontuacaoCarta(item, estado, 0))
    assert.deepEqual(resultados.map(resultado => resultado.total), [5, 4, 4, 6])
    assert.deepEqual(resultados[2].parcelas.map(parcela => [parcela.descricao, parcela.pontos]), [
        ['Valor base', 2], ['Combo com Facheiro', 1], ['Grupo Rocha (4 cartas)', 1],
    ])
    assert.ok(resultados[3].parcelas.some(parcela => parcela.descricao === 'Predações (2 × 1 ponto)' && parcela.pontos === 2))
    for (const resultado of resultados) {
        assert.equal(resultado.parcelas.reduce((total, parcela) => total + parcela.pontos, 0), resultado.total)
    }
})

test('o clima sobre ambos os campos acrescenta o ponto extra do par frutífero a cada carta', () => {
    const planta = { ...facheiro, bonusPontos: 5 }
    const animal = { ...moco, bonusPontos: 5 }
    const partida = {
        ...estado, vegetacaoEmCampo: [planta], animaisEmCampo: [animal],
        camposVegetacaoAfetados: [0], camposAnimaisAfetados: [0], eventoClimaticoAtual: 'SECA_FORTE',
    }
    const plantaDetalhada = detalharPontuacaoCarta(planta, partida, 2)
    const animalDetalhado = detalharPontuacaoCarta(animal, partida, 1)
    assert.equal(plantaDetalhada.total, 8)
    assert.equal(animalDetalhado.total, 7)
    assert.ok(plantaDetalhada.parcelas.some(parcela => parcela.descricao === 'Clima sobre o par com Mocó'))
    assert.ok(animalDetalhado.parcelas.some(parcela => parcela.descricao === 'Clima sobre o par com Facheiro'))
    assert.equal(plantaDetalhada.parcelas.reduce((total, parcela) => total + parcela.pontos, 0), 8)
    assert.equal(animalDetalhado.parcelas.reduce((total, parcela) => total + parcela.pontos, 0), 7)
})
