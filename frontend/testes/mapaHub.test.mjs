import { arteAtlasVale, iconesAtlasVale, marcadoresAtlas } from '../src/dados/atlasVale.ts'
import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { dimensoesWebpSemPerda } from './auxiliares/validarArteWebp.mjs'
import { avancoCaminhadaHub, caminhoHub, caminhoPorCliqueHub, caminhavel, distancia, inicioHub, localAoAlcance, locaisHub, passoHub, quadroCaminhadaHub, tamanhoMapa, trechoCaminhavel, zoomDoVale } from '../src/dados/mapaHub.ts'
import { arteExploradora, arteVale, primeiroPlanoVale } from '../src/dados/arteHub.ts'
import { trilhaCaatingaAberta } from '../src/dados/bairrosDoVale.ts'
import { brilhoDoPin, corredeirasVale, faseCorredeira, marcosDasTrilhas, proximidadeDoRio } from '../src/dados/ambientacaoVale.ts'

test('todos os locais são alcançáveis pela praça por caminhos caminháveis', () => {
    assert.equal(locaisHub.length, 6)
    for (const local of locaisHub) {
        const rota = caminhoHub(inicioHub, local.posicao)
        assert.ok(rota.length, local.id)
        assert.deepEqual(rota.at(-1), local.posicao)
        let anterior = inicioHub
        for (const ponto of rota) {
            for (let i = 0; i <= 20; i++) {
                const t = i / 20
                assert.ok(caminhavel({ x: anterior.x + (ponto.x - anterior.x) * t, y: anterior.y + (ponto.y - anterior.y) * t }), local.id)
            }
            anterior = ponto
        }
    }
})

test('os nomes dos locais usam as regiões aprovadas', () => {
    assert.equal(locaisHub.find(local => local.id === 'mata')?.nome, 'Mata das Serpentes')
    assert.equal(locaisHub.find(local => local.id === 'aberta')?.nome, 'Caatinga')
    assert.ok(!locaisHub.some(local => /Mata Ciliar|Caatinga Aberta/i.test(local.nome)))
})

test('caminhos conectam quaisquer dois locais e rejeitam cliques fora das trilhas', () => {
    for (const origem of locaisHub) for (const destino of locaisHub) {
        assert.ok(caminhoHub(origem.posicao, destino.posicao).length, origem.id + destino.id)
    }
    assert.equal(caminhavel({ x: 0, y: 0 }), false)
    assert.deepEqual(caminhoHub(inicioHub, { x: 0, y: 0 }), [])
})

test('o hub inclui terreno, personagem e camada de profundidade', () => {
    for (const caminho of [arteVale, arteExploradora, '/hub/marcador-local.svg']) {
        assert.ok(existsSync(new URL('../public' + caminho, import.meta.url)), caminho)
    }
    assert.ok(primeiroPlanoVale.length > 1)
})

test('telhados, água, coreto, pedras e ônibus bloqueiam a circulação', () => {
    for (const proibido of [
        { x: 382, y: 270 }, { x: 984, y: 322 }, { x: 1480, y: 510 },
        { x: 733, y: 428 }, { x: 784, y: 611 }, { x: 239, y: 595 }, { x: 345, y: 599 },
    ]) {
        assert.equal(caminhavel(proibido), false)
        assert.deepEqual(caminhoHub(inicioHub, proibido), [])
    }
    for (const passagem of [{ x: 1490, y: 437 }, { x: 742, y: 174 }, { x: 445, y: 394 }]) {
        assert.deepEqual(caminhoHub(inicioHub, passagem).at(-1), passagem)
    }
})

test('movimento manual desliza junto à borda e pode sair dela', () => {
    const entrada = { x: 438, y: 381 }
    assert.equal(trechoCaminhavel(entrada, { x: 435, y: 381 }), false)
    const contorno = passoHub(entrada, -1, 0, 3)
    assert.notDeepEqual(contorno, entrada)
    assert.ok(trechoCaminhavel(entrada, contorno))
    assert.ok(passoHub(contorno, 1, 0, 3).x > contorno.x)
})

test('a loja pode ser alcançada pela praça sem contornar o quarteirão', () => {
    const loja = locaisHub.find(local => local.id === 'loja').posicao
    const rota = caminhoHub(inicioHub, loja)
    assert.deepEqual(rota.at(-1), loja)
    const percurso = rota.reduce((total, p, indice) => total + distancia(rota[indice - 1] ?? inicioHub, p), 0)
    assert.ok(percurso < distancia(inicioHub, loja) * 1.4)
})

test('ponto de interação exige proximidade e acesso pelo chão', () => {
    for (const local of locaisHub) assert.equal(localAoAlcance(local.posicao)?.id, local.id)
    assert.equal(localAoAlcance({ x: 430, y: 350 }), undefined)
    assert.equal(localAoAlcance({ x: 445, y: 394 })?.id, 'centro')
    assert.equal(localAoAlcance(inicioHub), undefined)
})

test('a rua do bairro leste e a margem formam um circuito até a ponte', () => {
    const rua = { x: 1289, y: 254 }
    const ponte = { x: 1408, y: 435 }
    const rota = caminhoHub(rua, ponte)
    assert.deepEqual(rota.at(-1), ponte)
    const percurso = rota.reduce((total, ponto, indice) => total + distancia(rota[indice - 1] ?? rua, ponto), 0)
    assert.ok(percurso < 285, 'a passagem pela margem evita uma volta por dentro da cidade')
    for (const ponto of [{ x: 1434, y: 198 }, { x: 1402, y: 353 }, { x: 402, y: 374 }]) {
        assert.deepEqual(caminhoHub(inicioHub, ponto).at(-1), ponto)
    }
})

test('a trilha da Caatinga termina no ponto de interação', () => {
    const acesso = locaisHub.find(local => local.id === 'aberta')
    const [x, y] = trilhaCaatingaAberta.pontos.at(-1)
    assert.deepEqual(acesso.posicao, { x, y })
    const curva = { x: 800, y: 782 }
    const caminho = [inicioHub, ...caminhoHub(inicioHub, acesso.posicao)]
    const indice = caminho.findIndex(ponto => ponto.y >= curva.y)
    assert.ok(indice > 0)
    const anterior = caminho[indice - 1], seguinte = caminho[indice]
    const fracao = (curva.y - anterior.y) / (seguinte.y - anterior.y)
    const cruzamento = anterior.x + (seguinte.x - anterior.x) * fracao
    assert.ok(Math.abs(cruzamento - curva.x) <= trilhaCaatingaAberta.largura)
    assert.equal(localAoAlcance(acesso.posicao)?.id, 'aberta')
    assert.equal(caminhavel({ x: 730, y: 922 }), false)
})

test('o atlas mapeia os seis destinos para marcadores e icones validos', () => {
    assert.match(arteAtlasVale, /atlas-vale-do-sapoti-placa-menor\.webp$/)
    assert.deepEqual(Object.keys(marcadoresAtlas).sort(), locaisHub.map(({ id }) => id).sort())
    const icones = readFileSync(new URL('../public' + iconesAtlasVale, import.meta.url), 'utf8')
    for (const [id, { x, y }] of Object.entries(marcadoresAtlas)) {
        assert.ok(x > 0 && x < 100 && y > 0 && y < 100, id)
        assert.ok(icones.includes(`<symbol id="${id}"`), id)
    }
    const { largura, altura } = dimensoesWebpSemPerda(arteAtlasVale.slice(1))
    assert.deepEqual({ largura, altura }, { largura: 1671, altura: 941 })
})

test('o mapa e a legenda abrem diretamente o mesmo destino da campanha', () => {
    const tela = readFileSync(new URL('../src/componentes/TelaHub.tsx', import.meta.url), 'utf8')
    const historia = readFileSync(new URL('../src/componentes/ModoHistoria.tsx', import.meta.url), 'utf8')
    assert.match(tela, /hub-ilustracao[\s\S]*?onClick=\{\(\) => props.aoEntrar\(id\)\}/)
    assert.match(tela, /hub-legenda[\s\S]*?onClick=\{\(\) => props.aoEntrar\(id\)\}/)
    assert.match(historia, /aoEntrar=\{entrarNoHub\}/)
    assert.match(tela, /aria-pressed=\{somAtivo\}/)
    assert.doesNotMatch(tela, /Phaser|hub-interagir/)
})

test('a interface fica sobre o atlas e o realce dos pinos preserva o fundo transparente', () => {
    const tela = readFileSync(new URL('../src/componentes/TelaHub.tsx', import.meta.url), 'utf8')
    const estilo = readFileSync(new URL('../src/componentes/TelaHub.css', import.meta.url), 'utf8')
    assert.match(tela, /className="hub-atlas">\s*<header className="hub-cabecalho">/)
    assert.match(estilo, /\.hub-cabecalho\s*\{[^}]*position: absolute/)
    assert.match(estilo, /\.hub-legenda\s*\{[^}]*position: absolute/)
    assert.match(estilo, /\.hub-tela \.hub-pin:is\(:hover, :active, :focus-visible\)\s*\{[^}]*background: transparent/)
})

test('marcos das trilhas preservam as dimensões do mapa e as ondulações ficam no rio', () => {
    const marcos = readFileSync(new URL('../public' + marcosDasTrilhas, import.meta.url), 'utf8')
    assert.ok(marcos.includes(`viewBox="0 0 ${tamanhoMapa.largura} ${tamanhoMapa.altura}"`))
    assert.ok(!marcos.includes('<text'))
    for (const { x, y, dx, dy } of corredeirasVale) {
        assert.equal(caminhavel({ x, y }), false)
        assert.equal(caminhavel({ x: x + dx, y: y + dy }), false)
        assert.equal(proximidadeDoRio(x, y), 1)
    }
})

test('som da água aumenta perto da ponte e os efeitos ficam estáticos com movimento reduzido', () => {
    assert.equal(proximidadeDoRio(inicioHub.x, inicioHub.y), 0)
    assert.ok(proximidadeDoRio(1360, 435) > 0 && proximidadeDoRio(1360, 435) < 1)
    assert.equal(proximidadeDoRio(1490, 437), 1)
    for (const efeito of [tempo => brilhoDoPin(tempo, true), tempo => faseCorredeira(tempo, 2, true)]) {
        assert.equal(efeito(0), efeito(600))
    }
    assert.notEqual(brilhoDoPin(0, false), brilhoDoPin(600, false))
    assert.notEqual(faseCorredeira(0, 2, false), faseCorredeira(600, 2, false))
})

test('clique junto à rua aproxima o alvo sem aceitar telhado ou água distante', () => {
    const clique = { x: 1320, y: 398 }
    assert.equal(caminhavel(clique), false)
    const destino = caminhoPorCliqueHub(inicioHub, clique).at(-1)
    assert.ok(destino && caminhavel(destino) && distancia(destino, clique) <= 6.01)
    assert.deepEqual(caminhoPorCliqueHub(inicioHub, { x: 382, y: 270 }), [])
    assert.deepEqual(caminhoPorCliqueHub(inicioHub, { x: 1480, y: 510 }), [])
})

test('caminhada mantém velocidade e cadência coerentes em taxas de quadros diferentes', () => {
    for (const fps of [30, 60, 120]) {
        const avanco = avancoCaminhadaHub(1000 / fps)
        assert.ok(Math.abs(avanco * fps - 48) < .01)
        const quadros = Array.from({ length: fps + 1 }, (_, i) => quadroCaminhadaHub(i * avanco, true))
        const transicoes = quadros.filter((quadro, i) => i > 0 && quadro !== quadros[i - 1])
        assert.ok(transicoes.length >= 7 && transicoes.length <= 8)
    }
    assert.equal(quadroCaminhadaHub(24, false), 0)
    assert.equal(avancoCaminhadaHub(1000), avancoCaminhadaHub(34))
})

test('enquadramento mantém mais área nativa à vista em janelas desktop e retrato', () => {
    assert.ok(zoomDoVale(1366, 630) <= 1.25)
    assert.ok(zoomDoVale(1920, 940) <= 1.75)
    assert.ok(zoomDoVale(390, 600) >= 600 / 941)
})
