import test from 'node:test'
import assert from 'node:assert/strict'
import { classificarPontuacaoSolo } from '../src/dados/classificacaoSolo.ts'

test('classificação solo respeita as cinco faixas aprovadas e seus limites', () => {
    const casos = [
        [0, null], [19, null],
        [20, 'Aprendiz de Campo'], [39, 'Aprendiz de Campo'],
        [40, 'Observador da Natureza'], [59, 'Observador da Natureza'],
        [60, 'Pesquisador de Ecossistemas'], [79, 'Pesquisador de Ecossistemas'],
        [80, 'Especialista em Biodiversidade'], [99, 'Especialista em Biodiversidade'],
        [100, 'Mestre dos Biomas'], [120, 'Mestre dos Biomas'],
    ]
    for (const [pontos, esperado] of casos) {
        assert.equal(classificarPontuacaoSolo(pontos)?.nome ?? null, esperado, `${pontos} pontos`)
    }
})
