import test from 'node:test'
import assert from 'node:assert/strict'
import { cartasCaatinga } from '../src/dados/cartasCaatinga.ts'
import { descricaoAlimentacaoFrutos, DESCRICAO_ACAO_EXTRA } from '../src/dados/descricaoBonusCarta.ts'
import { IDS_CARTAS_COM_COLOCACAO_BONUS } from '../src/dados/colocacaoBonus.ts'

test('todos os consumidores de frutos explicam o próprio habitat mesmo sem uma planta em campo', () => {
    for (const carta of cartasCaatinga) {
        const descricao = descricaoAlimentacaoFrutos(carta)
        if (carta.marcadores.includes('Consumidor de frutos')) {
            assert.ok(descricao.includes(`mesmo habitat (${carta.habitatPrincipal})`), carta.nome)
            assert.ok(descricao.includes('+1 ponto por planta Frutífera'), carta.nome)
        } else assert.equal(descricao, null, carta.nome)
    }
})

test('as sete cartas de ação extra usam o mesmo resumo com custo normal e troca renovada', () => {
    for (const id of IDS_CARTAS_COM_COLOCACAO_BONUS) assert.equal(cartasCaatinga.find(c=>c.id===id).efeito, DESCRICAO_ACAO_EXTRA, id)
    assert.ok(DESCRICAO_ACAO_EXTRA.length < 150)
})
