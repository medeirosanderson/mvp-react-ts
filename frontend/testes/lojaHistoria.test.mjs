import test from 'node:test'
import assert from 'node:assert/strict'
import { cartasCaatinga } from '../src/dados/cartasCaatinga.ts'
import { cartasPesquisaveisDesdeInicio, correspondeHabitatPrincipal, custoPesquisaCarta, pesquisarCopiaDeCarta } from '../src/dados/catalogoLojaHistoria.ts'
import { criarNovaCampanhaHistoria } from '../src/dados/baralhoInicialHistoria.ts'
import { normalizarProgressoCampanha } from '../src/dados/progressoCampanha.ts'
import { regrasPredacao } from '../src/dados/regrasPredacao.ts'
import { efeitosEventos } from '../src/dados/resumoEventoClimatico.ts'
import { readFileSync } from 'node:fs'

const estilosLoja = readFileSync(new URL('../src/componentes/TelaLojaHistoria.css', import.meta.url), 'utf8')

test('catálogo inicial inclui as cartas comuns e deixa desbloqueios de missão e fauna reservada fora', () => {
    const ids = new Set(cartasPesquisaveisDesdeInicio.map((carta) => carta.id))
    const recompensasDeMissao = ['onca-parda', 'pira-tamandua', 'arara-azul-de-lear', 'lontra-neotropical', 'carcara', 'cobra-coral', 'faveleira', 'pereiro', 'pau-ferro', 'jacucaca']
    const faunaReservada = ['ararinha-azul', 'guigo-da-caatinga', 'soldadinho-do-araripe', 'tatu-bola']

    for (const id of [...recompensasDeMissao, ...faunaReservada]) assert.ok(!ids.has(id), id)
    assert.ok(ids.has('cascavel'))
    assert.ok(ids.has('mandacaru'))
    assert.equal(ids.size, cartasCaatinga.length - recompensasDeMissao.length - faunaReservada.length)
})

test('preço segue custo de energia multiplicado por vinte pontos de pesquisa', () => {
    assert.equal(custoPesquisaCarta(2), 40)
    assert.equal(custoPesquisaCarta(4), 80)
    assert.equal(custoPesquisaCarta(5), 100)
})

test('habitats da loja usam classificação principal aprovada para Licuri e Caroá', () => {
    const licuri = cartasCaatinga.find((carta) => carta.id === 'licuri')
    const caroa = cartasCaatinga.find((carta) => carta.id === 'caroa')
    const arara = cartasCaatinga.find((carta) => carta.id === 'arara-azul-de-lear')

    assert.equal(licuri?.habitatPrincipal, 'Árvores')
    assert.equal(caroa?.habitatPrincipal, 'Rocha')
    assert.equal(arara?.habitatPrincipal, 'Rocha')
    assert.equal(correspondeHabitatPrincipal(arara, 'Palmeiras'), false)
    assert.equal(correspondeHabitatPrincipal(arara, 'Rocha'), true)
})

test('Cutia, Caititu e Jaguatirica usam apenas o habitat Arbustos', () => {
    for (const id of ['cutia', 'caititu', 'jaguatirica']) {
        const carta = cartasCaatinga.find((item) => item.id === id)
        assert.equal(carta?.habitatPrincipal, 'Arbustos', id)
        assert.deepEqual(carta?.habitats, ['Arbustos'], id)
    }
    const asaBranca = cartasCaatinga.find((item) => item.id === 'asa-branca')
    assert.equal(asaBranca?.habitatPrincipal, 'Árvores')
})

test('Cascavel e Jiboia-da-Caatinga usam Rocha; Gato-mourisco usa Arbustos', () => {
    for (const [id, habitat] of [
        ['cascavel', 'Rocha'],
        ['jiboia-da-caatinga', 'Rocha'],
        ['gato-mourisco', 'Arbustos'],
    ]) {
        const carta = cartasCaatinga.find((item) => item.id === id)
        assert.equal(carta?.habitatPrincipal, habitat, id)
        assert.deepEqual(carta?.habitats, [habitat], id)
    }
})

test('cactos e Morcego-beija-flor usam apenas habitat Rocha', () => {
    const morcego = cartasCaatinga.find((carta) => carta.id === 'morcego-beija-flor')
    const cactos = ['mandacaru', 'facheiro', 'xique-xique', 'quipa', 'coroa-de-frade'].map((id) => cartasCaatinga.find((carta) => carta.id === id))
    const habitatsBaralho = readFileSync(new URL('../src/componentes/TelaBaralhoHistoria.tsx', import.meta.url), 'utf8')

    assert.deepEqual(morcego?.habitats, ['Rocha'])
    for (const carta of cactos) {
        assert.ok(carta, 'cada carta de cacto deve existir')
        assert.equal(carta.habitatPrincipal, 'Rocha', carta.nome)
        assert.ok(!carta.habitats.includes('Cactos'), carta.nome)
    }
    assert.doesNotMatch(habitatsBaralho, /'Cactos'/)
})

test('carta selecionada fica compacta para deixar respiro antes da linha de preço', () => {
    assert.match(estilosLoja, /\.ficha-compra-cabecalho\s*\{[^}]*margin-bottom:\s*22px;/)
    assert.match(estilosLoja, /\.carta-detalhe-loja\s*\{[^}]*width:\s*min\(100%, 260px\);[^}]*margin:\s*0 auto 24px;/)
})

test('texto auxiliar da compra mantém espaço abaixo do botão pesquisar', () => {
    assert.match(estilosLoja, /\.modal-limite-compra\s*\{[^}]*position:\s*fixed;[^}]*place-items:\s*center;/)
    assert.match(estilosLoja, /\.dialogo-limite-compra\s*\{[^}]*width:\s*min\(100%, 430px\);/)
    assert.match(estilosLoja, /\.ajuda-limite-compra\s*\{[^}]*justify-self:\s*center;/)
    assert.match(readFileSync(new URL('../src/componentes/TelaLojaHistoria.tsx', import.meta.url), 'utf8'), /role="dialog" aria-modal="true" aria-labelledby="titulo-limite-compra"/)
})

test('quantidade da compra fica visualmente centralizada e sem setas nativas', () => {
    assert.match(estilosLoja, /\.passo-compra-loja input\s*\{[^}]*text-align:\s*center;[^}]*text-align-last:\s*center;[^}]*appearance:\s*textfield;/)
})

test('compra abre alerta central por cinco segundos, fechável sem alterar o layout da loja', () => {
    const componenteLoja = readFileSync(new URL('../src/componentes/TelaLojaHistoria.tsx', import.meta.url), 'utf8')
    assert.match(componenteLoja, /setTimeout\(\(\) => setCompraConfirmada\(false\), 5000\)/)
    assert.match(componenteLoja, /className="alerta-compra-overlay"[\s\S]*?role="alertdialog" aria-modal="true"/)
    assert.match(componenteLoja, /A carta foi adicionada à sua coleção/)
    assert.match(estilosLoja, /\.alerta-compra-overlay\s*\{[^}]*position:\s*fixed;[^}]*place-items:\s*center;/)
})

test('pesquisa debita PP e coloca as cópias na coleção sem alterar o baralho', () => {
    const campanha = { ...criarNovaCampanhaHistoria(), pontosPesquisa: 210 }
    const baralhoAntes = { ...campanha.cartasNoBaralho }
    const saldoAntes = campanha.cartasNaColecao.cascavel ?? 0
    const atualizada = pesquisarCopiaDeCarta(campanha, 'cascavel', 2)

    assert.equal(atualizada.pontosPesquisa, 10)
    assert.equal(atualizada.cartasNaColecao.cascavel, saldoAntes + 2)
    assert.deepEqual(atualizada.cartasNoBaralho, baralhoAntes)
    assert.equal(campanha.pontosPesquisa, 210)
})

test('pesquisa rejeita cartas bloqueadas e saldo insuficiente', () => {
    const campanha = { ...criarNovaCampanhaHistoria(), pontosPesquisa: 20 }
    assert.throws(() => pesquisarCopiaDeCarta(campanha, 'onca-parda', 1), /não está disponível/)
    assert.throws(() => pesquisarCopiaDeCarta(campanha, 'cascavel', 1), /Pontos de Pesquisa suficientes/)
})

test('predadores não recebem energia própria e Tempo Seco concede dois pontos gerais no bloco', () => {
    assert.match(regrasPredacao.cascavel.resumo, /\+1 ponto por predação/)
    assert.match(efeitosEventos.TEMPO_SECO, /\+2 pontos à pontuação geral no fechamento do bloco/)
    const partida = readFileSync(new URL('../src/componentes/TelaJogoSolo.tsx', import.meta.url), 'utf8')
    assert.match(partida, /chave: 'pontos-da-cascavel'[\s\S]*?texto: '\+1 ponto por predação'/)
    assert.doesNotMatch(partida, /chave: 'energia-da-cascavel'/)
})

test('Traíra recebe dois pontos por predação, sem energia própria', () => {
    assert.match(regrasPredacao.traira.resumo, /\+2 pontos por predação/)
    assert.ok(regrasPredacao.traira.presas.includes('acara'))
    const carta = readFileSync(new URL('../src/dados/cartasCaatinga.ts', import.meta.url), 'utf8')
    assert.match(carta, /traira.*recebe \+2 pontos/)
    assert.doesNotMatch(carta, /traira.*recebe \+2 pontos e \+1 energia/)
})

test('Onça-parda pode predar o Tamanduá-bandeira recém-adicionado ao catálogo', () => {
    assert.ok(regrasPredacao['onca-parda'].presas.includes('tamandua-bandeira'))
    assert.match(regrasPredacao['onca-parda'].resumo, /tamanduá-bandeira/)
})

test('predadores de serpentes e aves incluem as presas novas revisadas', () => {
    for (const predador of ['carcara', 'seriema', 'gaviao-caboclo']) {
        assert.ok(regrasPredacao[predador].presas.includes('jararaca'), `${predador} pode predar Jararaca`)
        assert.ok(regrasPredacao[predador].presas.includes('falsa-coral'), `${predador} pode predar Falsa-coral`)
    }
    assert.ok(regrasPredacao['cobra-coral'].presas.includes('falsa-coral'))
    for (const presa of ['asa-branca', 'galo-da-campina', 'periquito-da-caatinga']) {
        assert.ok(regrasPredacao['jiboia-da-caatinga'].presas.includes(presa))
    }
    assert.ok(!regrasPredacao['jiboia-da-caatinga'].presas.includes('caititu'))
    assert.ok(regrasPredacao['mao-pelada'].presas.includes('pitu'))
})

test('Juazeiro com Baraúna mantém o bônus recorrente sem depender de Aroeira removida', () => {
    const avisos = readFileSync(new URL('../src/dados/avisosBonusCampo.ts', import.meta.url), 'utf8')
    assert.match(avisos, /combo\('juazeiro-barauna', 'Juazeiro \+ Baraúna', 1, \['juazeiro', 'barauna'\]\)/)
    assert.doesNotMatch(avisos, /juazeiro-aroeira|\baroeira\b/)
})

test('save antigo recebe o catálogo inicial sem perder recompensas já liberadas', () => {
    const campanhaAntiga = {
        ...criarNovaCampanhaHistoria(),
        cartasPesquisaveis: ['mandacaru', 'onca-parda'],
        missoesConcluidas: ['missao-4'],
    }
    const normalizada = normalizarProgressoCampanha(campanhaAntiga)
    assert.ok(normalizada.cartasPesquisaveis.includes('facheiro'))
    assert.ok(normalizada.cartasPesquisaveis.includes('onca-parda'))
})

test('save antigo migra as quatro cartas removidas para as novas plantas sem perder cópias', () => {
    const campanha = {
        ...criarNovaCampanhaHistoria(),
        cartasPesquisaveis: ['aroeira', 'angico', 'pau-branco', 'sabia'],
        cartasNaColecao: { aroeira: 1, angico: 2, 'pau-branco': 1, sabia: 1 },
        cartasNoBaralho: { aroeira: 1, angico: 1, 'pau-branco': 1, sabia: 1 },
    }
    const migrada = normalizarProgressoCampanha(campanha)
    assert.deepEqual(migrada.cartasNaColecao, {
        'capim-panasco': 1, 'mata-pasto': 2, 'capim-de-raiz': 1, 'alfafinha-do-nordeste': 1,
    })
    assert.deepEqual(migrada.cartasNoBaralho, {
        'capim-panasco': 1, 'mata-pasto': 1, 'capim-de-raiz': 1, 'alfafinha-do-nordeste': 1,
    })
    assert.ok(migrada.cartasPesquisaveis.every((id) => !['aroeira', 'angico', 'pau-branco', 'sabia'].includes(id)))
})
