import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile, readdir } from 'node:fs/promises'
import { marcoVisualEmblemaSolo, marcosVisuaisEmblemaSolo } from '../src/dados/emblemaSoloArte.mjs'
import { fecharAvisoDaFila, xpPorNovosMarcos } from '../src/dados/emblemasSoloCore.mjs'
import { moedasBaseDaPartidaSolo, nivelAtualSolo, niveisAlcancadosSolo, progressoNivelSolo, xpBaseDaPartidaSolo, xpParaAlcancarNivel } from '../src/dados/progressaoSoloCore.mjs'

test('a carreira concede 20 XP apenas pelos marcos novos, inclusive marcos múltiplos', () => {
    assert.equal(xpPorNovosMarcos([
        { conquistadosAntes: 0, conquistadosAgora: 1 },
        { conquistadosAntes: 2, conquistadosAgora: 5 },
    ]), 80)
    assert.equal(xpPorNovosMarcos([
        { conquistadosAntes: 3, conquistadosAgora: 3 },
        { conquistadosAntes: 6, conquistadosAgora: 2 },
    ]), 0)
})

test('fechar um aviso remove só o primeiro e preserva a ordem dos demais', () => {
    const fila = [{ id: 'pontuacao-100' }, { id: 'predacao-3' }, { id: 'partida-1' }]
    assert.deepEqual(fecharAvisoDaFila(fila), [{ id: 'predacao-3' }, { id: 'partida-1' }])
    assert.deepEqual(fecharAvisoDaFila([{ id: 'unico' }]), [])
})

test('a carreira Solo usa os marcos de nível aprovados até o nível 20', () => {
    assert.equal(xpParaAlcancarNivel(2), 600)
    assert.equal(xpParaAlcancarNivel(3), 1350)
    assert.equal(xpParaAlcancarNivel(10), 10800)
    assert.equal(xpParaAlcancarNivel(11), 12800)
    assert.equal(xpParaAlcancarNivel(20), 39800)
    assert.equal(nivelAtualSolo(599), 1)
    assert.equal(nivelAtualSolo(600), 2)
    assert.equal(nivelAtualSolo(39800), 20)
    assert.deepEqual(niveisAlcancadosSolo(590, 1400), [
        { nivel: 2, xpTotal: 600 }, { nivel: 3, xpTotal: 1350 },
    ])
    assert.deepEqual(progressoNivelSolo(600), {
        nivel: 2, inicio: 600, proximo: 1350, atual: 0, necessario: 750, percentual: 0,
    })
})

test('os emblemas Solo usam marcos aprovados e contam os dois ecossistemas únicos', async () => {
    const fonte = await readFile(new URL('../src/dados/emblemasSolo.ts', import.meta.url), 'utf8')
    assert.match(fonte, /id: 'pontuacao-partida'.*marcos: \[60, 80, 100, 120, 150\]/)
    assert.match(fonte, /id: 'predacao-partida'.*marcos: \[3, 5, 7, 12, 15\]/)
    assert.match(fonte, /id: 'predacao-carreira'.*marcos: \[25, 50, 100, 250, 500\]/)
    assert.match(fonte, /id: 'animais-raros-carreira'.*marcos: \[1, 5, 10, 25, 50, 100\]/)
    assert.match(fonte, /id: 'ecossistema-raro'.*marcos: \[1\]/)
    assert.match(fonte, /id: 'ecossistema-multicultural'.*marcos: \[1\]/)
    assert.match(fonte, /registrarAnimalRaroColocado\(idPartida: number\)/)
    assert.match(fonte, /new Set\(estado\.animaisEmCampo\.map\(animal => animal\.carta\.habitatPrincipal\)\)\.size === 4/)
})

test('partida converte pontuação em XP e moedas pelos intervalos aprovados', () => {
    assert.equal(xpBaseDaPartidaSolo(109), 50)
    assert.equal(xpBaseDaPartidaSolo(120), 60)
    assert.equal(moedasBaseDaPartidaSolo(100), 40)
    assert.equal(moedasBaseDaPartidaSolo(120), 48)
})

test('o catálogo publicado contém as 59 artes transparentes de marcos', async () => {
    const raiz = new URL('../public/perfis-solo/emblemas/', import.meta.url)
    const familias = await readdir(raiz, { withFileTypes: true })
    const imagens = (await Promise.all(familias.filter(item => item.isDirectory()).map(async familia =>
        (await readdir(new URL(`${familia.name}/`, raiz))).map(arquivo => `${familia.name}/${arquivo}`)
    ))).flat()
    assert.equal(imagens.length, 59)
    assert.ok(imagens.every(arquivo => arquivo.endsWith('.webp')))
})

test('as três novas famílias de emblemas têm artes próprias', async () => {
    for (const familia of ['animais-raros-carreira', 'ecossistema-raro', 'ecossistema-multicultural']) {
        const arte = await readFile(new URL(`../public/perfis-solo/emblemas/${familia}.png`, import.meta.url))
        assert.equal(arte.subarray(1, 4).toString(), 'PNG')
    }
})

test('cada carta com raridade de conservação tem emblema PNG próprio', async () => {
    const raridades = ['pacama', 'arara-azul-de-lear', 'ararinha-azul', 'soldadinho-do-araripe', 'periquito-cara-suja', 'jacucaca']
    for (const id of raridades) {
        const arte = await readFile(new URL(`../public/perfis-solo/emblemas/conservacao-${id}.png`, import.meta.url))
        assert.equal(arte.subarray(1, 4).toString(), 'PNG')
    }
})

test('os estágios de emblema usam arquivos de arte que existem após a mudança dos marcos', async () => {
    const pasta = new URL('../public/perfis-solo/emblemas/', import.meta.url)
    const familias = [
        ['pontuacao-partida', [60, 80, 100, 120, 150]],
        ['predacao-partida', [3, 5, 7, 12, 15]],
        ['predacao-carreira', [25, 50, 100, 250, 500]],
    ]
    for (const [familia, marcos] of familias) {
        const visuais = marcosVisuaisEmblemaSolo(familia, marcos)
        for (let etapa = 1; etapa <= marcos.length; etapa += 1) {
            const marco = marcoVisualEmblemaSolo(familia, etapa, marcos)
            await readFile(new URL(`${familia}/${marco}.webp`, pasta))
        }
    }
})

test('a arte central conserva dimensão fixa enquanto a arte da etapa cresce ao redor', async () => {
    const css = await readFile(new URL('../src/componentes/EmblemaSolo.css', import.meta.url), 'utf8')
    assert.match(css, /--emblema-base:\s*74px/)
    assert.match(css, /width:\s*calc\(var\(--emblema-base\) \+ var\(--crescimento-aro\)\)/)
})
