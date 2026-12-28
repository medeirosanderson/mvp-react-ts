import test from 'node:test'
import assert from 'node:assert/strict'
import { apresentarPredacaoAntesDoBonus, DURACAO_EFEITO_PREDACAO, PREDADORES_COM_ARTE } from '../src/dados/animacaoPredacao.ts'
import { regrasPredacao } from '../src/dados/regrasPredacao.ts'
import { dimensoesWebpSemPerda } from './auxiliares/validarArteWebp.mjs'

test('todos os predadores têm sequências de seis quadros publicadas sem perda', () => {
    assert.deepEqual([...PREDADORES_COM_ARTE].sort(), Object.keys(regrasPredacao).sort())
    for (const id of PREDADORES_COM_ARTE) {
        assert.deepEqual(dimensoesWebpSemPerda(`solo/efeitos-predacao/guache-v1/${id}-sequencia.webp`), {largura:1536, altura:1024, possuiAlfa:true})
    }
})

test('o aviso de pontos só é liberado depois de terminar o efeito de predação', async () => {
    for (const id of PREDADORES_COM_ARTE) {
        const chamadas = []
        let terminar
        const tarefa = apresentarPredacaoAntesDoBonus(id, valor => chamadas.push(valor), () => chamadas.push('bonus'), ms => {
            assert.equal(ms, DURACAO_EFEITO_PREDACAO)
            return new Promise(resolve => { terminar = resolve })
        })
        assert.deepEqual(chamadas, [id], 'não publica o +1 durante a animação')
        terminar()
        await tarefa
        assert.deepEqual(chamadas, [id, null, 'bonus'])
    }
})

test('sem arte ou com movimento reduzido, o aviso é imediato e não fica bloqueado', async () => {
    for (const [id, reduzido] of [['predador-sem-arte',false],['cascavel',true]]) {
        const chamadas = []
        await apresentarPredacaoAntesDoBonus(id, () => assert.fail('não deve animar'), () => chamadas.push('bonus'), () => assert.fail('não deve esperar'), reduzido)
        assert.deepEqual(chamadas, ['bonus'])
    }
})
