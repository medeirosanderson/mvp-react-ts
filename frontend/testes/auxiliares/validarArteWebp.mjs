import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const publico = new URL('../../public/', import.meta.url)
const originais = new URL('../../../../artes-originais/', import.meta.url)

export function dimensoesWebpSemPerda(caminho, { preservarDimensoes = true } = {}) {
    assert.ok(caminho.endsWith('.webp'), caminho)
    const webp = readFileSync(new URL(caminho, publico))
    assert.equal(webp.toString('ascii', 0, 4), 'RIFF', caminho)
    assert.equal(webp.toString('ascii', 8, 12), 'WEBP', caminho)
    for (let posicao = 12; posicao + 8 <= webp.length;) {
        const tipo = webp.toString('ascii', posicao, posicao + 4)
        const tamanho = webp.readUInt32LE(posicao + 4)
        if (tipo === 'VP8L') {
            assert.ok(tamanho >= 5, caminho)
            assert.equal(webp[posicao + 8], 0x2f, caminho)
            const dimensoes = webp.readUInt32LE(posicao + 9)
            const largura = (dimensoes & 0x3fff) + 1
            const altura = ((dimensoes >>> 14) & 0x3fff) + 1
            const png = readFileSync(new URL(caminho.replace(/\.webp$/, '.png'), originais))
            assert.equal(png.toString('ascii', 1, 4), 'PNG', caminho)
            if (preservarDimensoes) {
                assert.equal(largura, png.readUInt32BE(16), caminho)
                assert.equal(altura, png.readUInt32BE(20), caminho)
            }
            return { largura, altura, possuiAlfa: Boolean(dimensoes & (1 << 28)) }
        }
        posicao += 8 + tamanho + (tamanho % 2)
    }
    assert.fail(`A imagem não contém um quadro WebP sem perda: ${caminho}`)
}
