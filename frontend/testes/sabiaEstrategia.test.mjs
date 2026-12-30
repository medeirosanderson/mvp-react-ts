import test from 'node:test'
import assert from 'node:assert/strict'
import { cartasCaatinga } from '../src/dados/cartasCaatinga.ts'
import { iniciarDuelo, confirmarPreparacao, jogarTurnoIA, analisarJogadasIA } from '../src/dados/dueloIaPartida.mjs'
import { jogarTurnoIA as anterior } from './fixtures/sabia-anterior.mjs'

function copia(id, pontos, climas = []) {
    return { idDaCopia: id, carta: { id, nome: id, tipo: 'Animal', habitats: ['Rocha'], habitatPrincipal: 'Rocha', custo: 1, pontosBase: pontos, climas, marcadores: [] } }
}
function entrada(c) { return { copia: c, copias: [c], carta: c.carta, bonus: 0, alimentacoes: 0, predador: false } }
function estado() {
    let e = iniciarDuelo(cartasCaatinga, () => .3)
    e = confirmarPreparacao(e, e.preparacao.ofertaJogador.slice(0, 3).map(c => c.idDaCopia), () => .3, {}, false)
    e.vez = 'ia'; e.primeiro = 'jogador'; e.clima = 'CALOR'; e.rodada = 11
    e.ia.ofertaDesafios = []; e.ia.desafio = null; e.ia.energia = 1
    e.ia.animais = [entrada(copia('fraca', 1)), entrada(copia('forte-1', 5)), entrada(copia('forte-2', 5)), entrada(copia('forte-3', 5))]
    e.ia.campos = { vegetacao: [], animais: [] }; e.ia.mao = [copia('melhor', 8)]; e.ia.baralho = []
    return e
}
test('reproduz ecossistema travado da política anterior e troca apenas a carta fraca', () => {
    const e = estado()
    assert.equal(anterior(e, () => .3).ia.animais[0].carta.id, 'fraca')
    const depois = jogarTurnoIA(e, () => .3)
    assert.equal(depois.ia.animais[0].carta.id, 'melhor')
    assert.ok(depois.ia.descarte.some(c => c.carta.id === 'fraca'))
    assert.deepEqual(depois.ia.animais.slice(1).map(c => c.carta.id), ['forte-1', 'forte-2', 'forte-3'])
})
test('posiciona afinidade no espaço afetado e não destrói o estado recebido', () => {
    const e = estado(); e.ia.animais = [entrada(copia('chuva', 3, ['Chuva'])), entrada(copia('calor', 3, ['Calor'])), null, null]
    e.ia.mao = []; e.ia.campos.animais = [0]
    const antes = structuredClone(e)
    const depois = jogarTurnoIA(e, () => .3)
    assert.equal(depois.ia.animais[0].carta.id, 'calor')
    assert.deepEqual(e, antes)
})
test('preserva energia da colocação em vez de comprar e perder a jogada', () => {
    const e = estado(); e.ia.energia = 3; e.ia.mao[0].carta.custo = 3; e.ia.baralho = [copia('compra', 1)]
    assert.equal(jogarTurnoIA(e, () => .3).ia.animais[0].carta.id, 'melhor')
})
test('troca duas cartas inúteis mesmo sendo baratas', () => {
    const e = estado(); e.ia.energia = 5; e.ia.mao = [copia('ruim-1', 0), copia('ruim-2', 0)]; e.ia.baralho = [copia('nova', 10)]
    const depois = jogarTurnoIA(e, () => .3)
    assert.ok(depois.ia.descarte.some(c => c.carta.id === 'ruim-1'))
    assert.ok(depois.ia.animais.some(c => c?.carta.id === 'nova'))
})
test('objetivo seguro de maior valor vence objetivo barato incompatível', () => {
    const e = estado()
    e.ia.ofertaDesafios = [{ id: 'PREDACAO_2', meta: 2, valor: 5 }, { id: 'CONTRA_CLIMA', meta: 3, valor: 15 }]
    const depois = jogarTurnoIA(e, () => .3)
    assert.equal(depois.ia.desafio.id, 'CONTRA_CLIMA')
})
test('avaliação é independente da mão adversária e da ordem secreta do monte', () => {
    const e = estado(), outro = structuredClone(e)
    outro.jogador.mao = []; outro.ia.baralho = [copia('secreta', 99)]
    assert.deepEqual(analisarJogadasIA(e), analisarJogadasIA(outro))
})

test('considera perda de combos antes de remover a carta de menor valor base', () => {
    const e = estado()
    const planta = copia('juazeiro', 3); planta.carta.tipo = 'Vegetação'
    e.ia.vegetacao = [entrada(planta), null]
    e.ia.animais[0] = entrada(copia('jacucaca', 3))
    e.ia.animais[1] = entrada(copia('sem-combo', 4))
    e.ia.mao = [copia('substituta', 9)]
    assert.equal(analisarJogadasIA(e)[0].remover, 'sem-combo')
})

test('alimenta predador quando é a melhor ação mesmo sem energia para colocar cartas', () => {
    const e = estado(); e.ia.energia = 0
    e.ia.animais[0] = entrada(copia('traira', 4))
    e.ia.mao = [copia('presa', 1)]
    const depois = jogarTurnoIA(e, () => .3, { traira: { presas: ['presa'] } })
    assert.equal(depois.ia.predacoes, 1)
    assert.equal(depois.ia.mao.length, 0)
})

test('não remove cartas para uma substituição pior ou sem energia suficiente', () => {
    const e = estado(); e.ia.mao = [copia('pior', 0)]
    assert.deepEqual(jogarTurnoIA(e, () => .3).ia.animais, e.ia.animais)
    e.ia.mao = [copia('cara', 10)]; e.ia.mao[0].carta.custo = 7
    assert.deepEqual(jogarTurnoIA(e, () => .3).ia.animais, e.ia.animais)
})

test('fusão mantém as cópias e não remove outra espécie para repetir a mesma carta', () => {
    const e = estado(); const repetida = copia('forte-1', 5); repetida.idDaCopia = 'forte-1-segunda'
    e.ia.mao = [repetida]
    const depois = jogarTurnoIA(e, () => .3)
    assert.equal(depois.ia.animais[1].copias.length, 2)
    assert.equal(depois.ia.animais[0].carta.id, 'fraca')
    assert.equal(depois.ia.descarte.length, e.ia.descarte.length)
})
