import test from 'node:test'
import assert from 'node:assert/strict'
import {
    IDS_CARTAS_COM_COLOCACAO_BONUS,
    cartaHabilitaColocacaoBonus,
    custoColocacaoCarta,
} from '../src/dados/colocacaoBonus.ts'
import { cartasCaatinga } from '../src/dados/cartasCaatinga.ts'

test('as sete cartas aprovadas habilitam a colocação bônus', () => {
    assert.deepEqual([...IDS_CARTAS_COM_COLOCACAO_BONUS].sort(), ['calango', 'cancao', 'capim-de-raiz', 'junco', 'macambira', 'pau-ferro', 'piau'])
    for (const id of IDS_CARTAS_COM_COLOCACAO_BONUS) assert.equal(cartaHabilitaColocacaoBonus(id), true)
    for (const id of ['prea', 'quipa', 'moco', 'tatu-peba']) assert.equal(cartaHabilitaColocacaoBonus(id), false)
})

test('as quatro cartas com sinergia de frutos não ganham bônus de colocação ou compra ao entrar', () => {
    const esperados = new Map([
        ['moco', 'Consumidor de frutos'],
        ['tatu-peba', 'Consumidor de frutos'],
        ['prea', 'Consumidor de frutos'],
        ['quipa', 'Frutífera'],
    ])
    for (const [id, marcador] of esperados) {
        const carta = cartasCaatinga.find((item) => item.id === id)
        assert.ok(carta)
        assert.doesNotMatch(carta.efeito ?? '', /ao entrar|compra uma carta|\+1 ação/i, id)
        assert.ok(carta.marcadores.includes(marcador), id)
    }
})

test('a ação extra usa o custo normal, sem taxa adicional', () => {
    assert.equal(custoColocacaoCarta(5, false), 5)
    assert.equal(custoColocacaoCarta(5, true), 5)
})

test('as sete habilitadoras descrevem ação livre e nova troca, sem restrição de habitat', () => {
    for (const id of IDS_CARTAS_COM_COLOCACAO_BONUS) {
        const carta = cartasCaatinga.find(c => c.id === id)
        assert.match(carta.efeito, /\+1 ação neste turno/)
        assert.match(carta.efeito, /qualquer habitat/)
        assert.match(carta.efeito, /troca 2 por 1/)
        assert.doesNotMatch(carta.efeito, /normal \+1 energia/)
    }
})
