import test from 'node:test'
import assert from 'node:assert/strict'
import { dimensoesWebpSemPerda } from './auxiliares/validarArteWebp.mjs'
import { desenhoExploradora, folhaExploradora, rumoExploradora } from '../src/dados/movimentoExploradora.ts'
import { arteExploradora } from '../src/dados/arteHub.ts'
import { quadroCaminhadaHub } from '../src/dados/mapaHub.ts'

test('o deslocamento escolhe poses distintas de frente, costas, perfil e diagonal', () => {
    for (const [dx, dy, rumo, quadro, espelhar] of [
        [0, 1, 'sul', 0, false],
        [0, -1, 'norte', 4, false],
        [1, 0, 'leste', 8, false],
        [-1, 0, 'oeste', 8, true],
        [1, 1, 'sudeste', 12, false],
        [-1, 1, 'sudoeste', 12, true],
        [1, -1, 'nordeste', 16, false],
        [-1, -1, 'noroeste', 16, true],
    ]) {
        assert.equal(rumoExploradora(dx, dy, 'sul'), rumo)
        assert.deepEqual(desenhoExploradora(rumo, 0), { quadro, espelhar })
    }
})

test('variações pequenas numa quina não fazem a personagem oscilar', () => {
    assert.equal(rumoExploradora(1, .44, 'leste'), 'leste')
    assert.equal(rumoExploradora(1, .39, 'sudeste'), 'sudeste')
    assert.equal(rumoExploradora(1, 1, 'leste'), 'sudeste')
    assert.equal(rumoExploradora(-1, 0, 'leste'), 'oeste')
})

test('ao parar, mantém o rumo e usa a pose de repouso daquela vista', () => {
    const rumo = rumoExploradora(0, 0, 'noroeste')
    assert.deepEqual(desenhoExploradora(rumo, quadroCaminhadaHub(18, false)), { quadro: 16, espelhar: true })
    assert.deepEqual(
        [0, 6, 12, 18].map(distancia => desenhoExploradora('leste', quadroCaminhadaHub(distancia, true)).quadro),
        [9, 10, 11, 10],
    )
})

test('a folha de poses contém as cinco vistas com quatro quadros em cada linha', () => {
    const arte = dimensoesWebpSemPerda(arteExploradora.slice(1))
    assert.equal(arte.largura, folhaExploradora.larguraQuadro * folhaExploradora.colunas)
    assert.equal(arte.altura, folhaExploradora.alturaQuadro * folhaExploradora.linhas)
    assert.equal(arte.possuiAlfa, true)
})
