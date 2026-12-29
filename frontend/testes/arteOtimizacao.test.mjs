import assert from 'node:assert/strict'
import { readFile, readdir, stat } from 'node:fs/promises'
import path from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

const frontend = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const publicDir = path.join(frontend, 'public')
const masters = path.resolve(frontend, '../../artes-originais/cartas/guache')
const cartasPublicadas = path.join(publicDir, 'cartas/guache-otimizada')

async function arquivos(pasta, extensao) {
    return (await readdir(pasta)).filter((arquivo) => arquivo.endsWith(extensao)).sort()
}

test('cada arte-mestre de carta tem cópia WebP otimizada', async () => {
    const [originais, publicadas] = await Promise.all([arquivos(masters, '.png'), arquivos(cartasPublicadas, '.webp')])
    assert.deepEqual(publicadas, originais.map((nome) => nome.replace(/\.png$/, '.webp')))

    for (const nome of publicadas) {
        const arquivo = path.join(cartasPublicadas, nome)
        const bytes = await readFile(arquivo)
        assert.equal(bytes.toString('ascii', 0, 4), 'RIFF', nome)
        assert.equal(bytes.toString('ascii', 8, 12), 'WEBP', nome)
        assert.ok((await stat(arquivo)).size < 512 * 1024, `${nome} deve ficar abaixo de 512 KiB`)
    }
})

test('telas e clima referenciam as cópias otimizadas', async () => {
    const fontes = [
        'src/componentes/TelaJogoSolo.tsx',
        'src/componentes/TelaPreparacao.tsx',
        'src/componentes/TelaAcessoConta.css',
        'src/componentes/FundoTelasSolo.css',
        'src/componentes/TelaPainelPerfilSolo.css',
        'src/dados/visuaisClimaticos.ts',
    ]
    const textos = await Promise.all(fontes.map((arquivo) => readFile(path.join(frontend, arquivo), 'utf8')))
    assert.ok(textos[0].includes('/cartas/guache-otimizada/'))
    assert.ok(textos[1].includes('/cartas/guache-otimizada/'))
    assert.ok(textos[2].includes('tela-entrada-biosdeck-fundo-otimizada.webp'))
    assert.ok(textos[3].includes('tela-perfil-caatinga-otimizada.webp'))
    assert.ok(textos[4].includes('fundo-interno-papel-sombra-otimizado.webp'))
    assert.ok(textos[5].includes('-otimizado.webp'))
})

test('fundos otimizados mantêm formato WebP e ficam abaixo de 700 KiB', async () => {
    const fundos = [
        'branding/tela-entrada-biosdeck-fundo-otimizada.webp',
        'branding/tela-perfil-caatinga-otimizada.webp',
        'perfis-solo/fundo-interno-papel-sombra-otimizado.webp',
        'caatinga-entardecer-otimizado.webp',
        'historia/missao-1-calor-escaldante-otimizado.webp',
        'historia/missao-2-temporal-otimizado.webp',
        'historia/missao-3-seca-forte-otimizado.webp',
        'historia/missao-4-tempo-seco-otimizado.webp',
        'historia/missao-5-chuva-fora-de-epoca-otimizado.webp',
    ]
    for (const relativo of fundos) {
        const arquivo = path.join(publicDir, relativo)
        const bytes = await readFile(arquivo)
        assert.equal(bytes.toString('ascii', 0, 4), 'RIFF', relativo)
        assert.equal(bytes.toString('ascii', 8, 12), 'WEBP', relativo)
        assert.ok((await stat(arquivo)).size < 700 * 1024, `${relativo} deve ficar abaixo de 700 KiB`)
    }
})
