import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync, statSync } from 'node:fs'
import { cartasCaatinga } from '../src/dados/cartasCaatinga.ts'
import { regrasPredacao } from '../src/dados/regrasPredacao.ts'
import { criarNovaCampanhaHistoria } from '../src/dados/baralhoInicialHistoria.ts'
import { normalizarProgressoCampanha } from '../src/dados/progressoCampanha.ts'
import { avaliarMissaoHistoria, progressoMissaoHistoria } from '../src/dados/regrasMissaoHistoria.ts'
import { bonusHabitatPorCarta, pontosHabitatNoBloco, pontuacaoAtual } from '../src/dados/regrasMissaoHistoria.ts'

test('cada carta usa a arte vertical WebP otimizada', () => {
    for (const carta of cartasCaatinga) {
        const arquivo = new URL(`../public/cartas/guache-otimizada/${carta.id}.webp`, import.meta.url)
        const bytes = readFileSync(arquivo)
        assert.equal(bytes.toString('ascii', 0, 4), 'RIFF', carta.nome)
        assert.equal(bytes.toString('ascii', 8, 12), 'WEBP', carta.nome)
        assert.ok(statSync(arquivo).size < 512 * 1024, `${carta.nome} deve ficar abaixo de 512 KiB`)
    }
})

test('Galo-da-campina usa ID próprio, atributos atualizados e continua presa válida', () => {
    const galo = cartasCaatinga.find((carta) => carta.id === 'galo-da-campina')
    assert.ok(galo)
    assert.equal(galo.nome, 'Galo-da-campina')
    assert.equal(galo.custo, 3)
    assert.equal(galo.pontosBase, 2)
    assert.equal(cartasCaatinga.some((carta) => carta.id === 'cardeal-do-nordeste'), false)
    for (const predador of ['cascavel', 'jaguatirica', 'gaviao-caboclo', 'suindara', 'mao-pelada']) {
        assert.ok(regrasPredacao[predador]?.presas.includes('galo-da-campina'), `${predador} reconhece o Galo-da-campina`)
    }
})

test('predadores selecionados mantêm os custos e pontos aprovados', () => {
    const esperados = new Map([
        ['cobra-coral', [3, 4]],
        ['gato-mourisco', [5, 5]],
        ['jaguatirica', [5, 3]],
        ['cobra-preta', [3, 3]],
        ['cascavel', [5, 3]],
        ['mao-pelada', [5, 3]],
        ['jiboia-da-caatinga', [5, 3]],
        ['suindara', [4, 4]],
        ['coruja-buraqueira', [4, 3]],
    ])
    for (const [id, [energia, pontos]] of esperados) {
        const carta = cartasCaatinga.find((item) => item.id === id)
        assert.ok(carta, id)
        assert.deepEqual([carta.custo, carta.pontosBase], [energia, pontos], id)
    }
})

test('cartas balanceadas mantêm custos e pontos aprovados e Pacamã recebe +1 por presa', () => {
    const esperados = new Map([
        ['capivara', [4, 4]],
        ['pira-tamandua', [3, 3]],
        ['curimata-pacu', [2, 2]],
        ['piau', [3, 2]],
        ['junco', [4, 3]],
        ['chapeu-de-couro', [3, 3]],
        ['pacama', [5, 8]],
        ['acara', [1, 2]],
        ['lentilha-dagua', [1, 2]],
    ])
    for (const [id, [energia, pontos]] of esperados) {
        const carta = cartasCaatinga.find((item) => item.id === id)
        assert.ok(carta, id)
        assert.deepEqual([carta.custo, carta.pontosBase], [energia, pontos], id)
    }
    assert.match(regrasPredacao.pacama.resumo, /Ganha \+1 ponto por alimentação/)
})

test('cartas da segunda revisão mantêm custos e pontos aprovados', () => {
    const esperados = new Map([
        ['mandacaru', [4, 3]],
        ['arara-azul-de-lear', [5, 7]],
        ['punare', [3, 2]],
        ['macambira', [3, 2]],
        ['calango', [2, 1]],
        ['malva', [1, 2]],
        ['chorozinho', [2, 3]],
        ['jurema-branca', [3, 3]],
        ['maracuja-do-mato', [3, 2]],
        ['iguana', [3, 4]],
        ['gato-mourisco', [5, 5]],
    ])
    for (const [id, [energia, pontos]] of esperados) {
        const carta = cartasCaatinga.find((item) => item.id === id)
        assert.ok(carta, id)
        assert.deepEqual([carta.custo, carta.pontosBase], [energia, pontos], id)
    }
})

test('cartas da terceira revisão mantêm custos e pontos aprovados', () => {
    const esperados = new Map([
        ['alfafinha-do-nordeste', [1, 2]],
        ['raposa-do-campo', [3, 4]],
        ['capim-panasco', [1, 2]],
        ['capim-de-raiz', [3, 3]],
        ['carcara', [4, 5]],
        ['seriema', [5, 5]],
        ['gaviao-caboclo', [4, 4]],
    ])
    for (const [id, [energia, pontos]] of esperados) {
        const carta = cartasCaatinga.find((item) => item.id === id)
        assert.ok(carta, id)
        assert.deepEqual([carta.custo, carta.pontosBase], [energia, pontos], id)
    }
})

test('cartas da quarta revisão mantêm valores e habitats aprovados', () => {
    const esperados = new Map([
        ['umburana-de-cambao', [2, 2]],
        ['periquito-da-caatinga', [3, 2]],
        ['quati', [3, 3]],
        ['barauna', [4, 3]],
        ['juazeiro', [4, 3]],
        ['pereiro', [4, 3]],
        ['licuri', [4, 3]],
        ['guigo-da-caatinga', [4, 3]],
        ['veado-catingueiro', [4, 4]],
        ['umbuzeiro', [3, 3]],
        ['pau-ferro', [3, 3]],
        ['onca-parda', [7, 8]],
        ['periquito-cara-suja', [5, 7]],
        ['jacucaca', [4, 5]],
        ['ararinha-azul', [6, 8]],
        ['soldadinho-do-araripe', [5, 7]],
    ])
    for (const [id, [energia, pontos]] of esperados) {
        const carta = cartasCaatinga.find((item) => item.id === id)
        assert.ok(carta, id)
        assert.deepEqual([carta.custo, carta.pontosBase], [energia, pontos], id)
    }
    assert.equal(cartasCaatinga.find((item) => item.id === 'jacucaca')?.habitatPrincipal, 'Arbustos')
    assert.equal(cartasCaatinga.find((item) => item.id === 'soldadinho-do-araripe')?.habitatPrincipal, 'Água')
})

test('bônus de predação aprovados aparecem no catálogo', () => {
    const esperados = new Map([
        ['cascavel', 1], ['jaguatirica', 1], ['mao-pelada', 1], ['jiboia-da-caatinga', 1],
        ['cobra-coral', 2], ['traira', 2], ['furao', 2], ['jararaca', 2],
        ['suindara', 1], ['coruja-buraqueira', 1],
    ])
    for (const [id, pontos] of esperados) {
        assert.match(regrasPredacao[id].resumo, new RegExp(`\\+${pontos} ponto`), id)
    }
})

test('saves da História migram o ID antigo do Galo-da-campina', () => {
    const campanha = criarNovaCampanhaHistoria()
    campanha.cartasNaColecao['cardeal-do-nordeste'] = 1
    campanha.cartasNoBaralho['cardeal-do-nordeste'] = 1
    const migrada = normalizarProgressoCampanha(campanha)
    assert.equal(migrada.cartasNaColecao['cardeal-do-nordeste'], undefined)
    assert.equal(migrada.cartasNaColecao['galo-da-campina'], 2)
    assert.equal(migrada.cartasNoBaralho['cardeal-do-nordeste'], undefined)
    assert.equal(migrada.cartasNoBaralho['galo-da-campina'], 2)
})

test('Urubu-rei está cadastrado como oportunista, sem predação própria e com arte em guache', () => {
    const urubu = cartasCaatinga.find((carta) => carta.id === 'urubu-rei')
    assert.ok(urubu)
    assert.equal(urubu.tipo, 'Animal')
    assert.deepEqual(urubu.habitats, ['Rocha'])
    assert.deepEqual(urubu.climas, ['Calor'])
    assert.ok(urubu.marcadores.includes('Aproveitador'))
    assert.equal(urubu.efeito?.includes('concede +1 energia'), true)
    assert.equal(regrasPredacao['urubu-rei'], undefined)
    assert.equal(existsSync(new URL('../public/cartas/guache-otimizada/urubu-rei.webp', import.meta.url)), true)
})
test('a missão 4 só falha por ausência da onça depois de sua entrada', () => {
    const estado = { turnoNoBloco: 1, blocoAtual: 1, vegetacaoEmCampo: [], animaisEmCampo: [],
        energia: 3, pontuacaoGeral: 0, pontuacaoParcial: 0, jogoConcluido: false }
    const missao = { idMissao: 'missao-4', limiteTurnos: 40 }
    assert.equal(avaliarMissaoHistoria(missao, estado, false), null)
    assert.equal(avaliarMissaoHistoria(missao, estado, true)?.venceu, false)
})
test('a missão 4 aprova com 40 pontos junto das quatro alimentações e do combo vegetal', () => {
    const cartaEmCampo = (idCarta) => ({ idCarta, carta: cartasCaatinga.find(carta => carta.id === idCarta) })
    const estado = {
        turnoNoBloco: 1, blocoAtual: 1,
        vegetacaoEmCampo: [cartaEmCampo('marmeleiro-preto'), cartaEmCampo('jurema-preta')],
        animaisEmCampo: [{ ...cartaEmCampo('onca-parda'), alimentacoes: 4 }],
        energia: 3, pontuacaoGeral: 0, pontuacaoParcial: 0, jogoConcluido: false,
    }
    const missao = { idMissao: 'missao-4', limiteTurnos: 40 }
    estado.pontuacaoGeral = 39 - pontosHabitatNoBloco(estado)
    assert.equal(pontuacaoAtual(estado), 39)
    assert.equal(avaliarMissaoHistoria(missao, estado, true), null)

    estado.pontuacaoGeral += 1
    assert.equal(pontuacaoAtual(estado), 40)
    assert.equal(avaliarMissaoHistoria(missao, estado, true)?.venceu, true)
    assert.ok(progressoMissaoHistoria(missao, estado).linhas.includes('Pontuação: 40/40'))
})
test('nova campanha libera só a missão 1 e editar o deck preserva a coleção', () => {
    const campanha = criarNovaCampanhaHistoria()
    assert.deepEqual(campanha.missoesLiberadas, ['missao-1'])
    const inicial = campanha.cartasNaColecao.prea
    campanha.cartasNoBaralho.prea = 0
    assert.ok(inicial > 0)
    assert.equal(campanha.cartasNaColecao.prea, inicial)
})

test('habitat altera o valor de cada carta a partir de quatro cartas, uma vez por bloco', () => {
    for (const [quantidade, bonus] of [[1, 0], [2, 0], [3, 0], [4, 1], [5, 1], [6, 2]]) {
        const estado = {
            vegetacaoEmCampo: Array.from({ length: quantidade }, () => ({ carta: { habitatPrincipal: 'Árvores' } })),
            animaisEmCampo: [],
            pontuacaoGeral: 0,
            pontuacaoParcial: quantidade * 5,
            jogoConcluido: false,
        }
        assert.equal(bonusHabitatPorCarta(estado, 'Árvores'), bonus)
        assert.equal(pontosHabitatNoBloco(estado), quantidade * bonus)
        assert.equal(pontuacaoAtual(estado), quantidade * (5 + bonus))
    }
})

test('grupo de três libera a escolha de carta do habitat', () => {
    const tela = readFileSync(new URL('../src/componentes/TelaJogoSolo.tsx', import.meta.url), 'utf8')
    assert.match(tela, /QUANTIDADE_HABITAT_OFERTA|habitatEscolhaPendente/)
    assert.match(tela, /Você reuniu três cartas de habitat principal/)
    assert.match(tela, /As outras voltarão ao monte, que será embaralhado/)
})

test('os cinco animais habilitadores descrevem a compra adicional sem outro efeito específico', () => {
    const habilitadores = new Set(['asa-branca', 'galo-da-campina', 'cagado', 'punare', 'tamandua-bandeira'])
    for (const carta of cartasCaatinga.filter((item) => habilitadores.has(item.id))) {
        assert.match(carta.efeito ?? '', /compre uma carta do baralho/i, carta.id)
        assert.match(carta.efeito ?? '', /limite de oito cartas/i, carta.id)
        assert.equal(carta.marcadores.some((marcador) => ['Aproveitador', 'Consumidor de frutos', 'Frutífera'].includes(marcador)), false, carta.id)
    }
    assert.match(cartasCaatinga.find((carta) => carta.id === 'moco')?.efeito ?? '', /Xique-xique e Facheiro/)
    assert.equal(cartasCaatinga.find((carta) => carta.id === 'tatu-peba')?.efeito, null)
})

test('descarte consome a ação e deixa energia pendente; as ações auxiliares ficam disponíveis antes da ação principal', () => {
    const tela = readFileSync(new URL('../src/componentes/TelaJogoSolo.tsx', import.meta.url), 'utf8')
    assert.match(tela, /const podeMoverCarta = !acoesDoTurnoBloqueadas/)
    assert.match(tela, /disabled=\{acoesDoTurnoBloqueadas \|\| estado\.jogoConcluido \|\| trocaPendente \|\| modoTrocaManual \|\| estado\.energia < 1/)
    assert.match(tela, /await descartarCartaApi\(estado\.idPartida, idCartaSelecionada\)/)
    assert.match(tela, /estado\.acaoPrincipalRealizada \|\| estado\.jogoConcluido \|\| baixandoCarta \|\| descartandoCarta/)
    const indicadores = readFileSync(new URL('../src/componentes/IndicadoresMesa.tsx', import.meta.url), 'utf8')
    assert.match(indicadores, /const reserva = `\+\$\{ganhoPorTurno\} de energia por turno`/)
    assert.match(tela, /const acoesDoTurnoBloqueadas = estado\.acaoPrincipalRealizada/)
    assert.match(tela, /remocaoIndisponivel=\{acoesDoTurnoBloqueadas/)
    assert.match(tela, /disabled=\{acoesDoTurnoBloqueadas \|\| trocandoCartasManual/)
    assert.match(tela, /acoesDoTurnoBloqueadas \? 'botao-encerrar-em-destaque' : ''/)
    const estilo = readFileSync(new URL('../src/componentes/TelaJogoSolo.css', import.meta.url), 'utf8')
    assert.match(estilo, /animation: brilho-encerrar-turno 1\.6s ease-in-out infinite alternate/)
    assert.match(estilo, /prefers-reduced-motion: reduce[\s\S]*?botao-encerrar-em-destaque:not\(:disabled\)[\s\S]*?animation: none/)
    assert.match(tela, /trocaManualJaUsada \|\| estado\.mao\.length < 2/)
    assert.match(tela, /sem gastar energia; uma vez por turno, renovada por cartas de \+1 ação/)
})

test('carta grátis usa registro central e bônus simples ficam sobre as cartas', () => {
    const tela = readFileSync(new URL('../src/componentes/TelaJogoSolo.tsx', import.meta.url), 'utf8')
    assert.match(tela, /className="modal-alerta-efeito-campo"/)
    assert.match(tela, /className="carta-recebida-alerta"/)
    assert.match(tela, /uma carta grátis do topo do baralho/)
    assert.match(tela, /className="faixas-bonus-carta"/)
    assert.match(tela, /faixasBonus=\{faixasPorCarta\[carta\.idCarta\]\}/)
    assert.match(tela, /faixa\.tipo === 'energia' && <IconeEnergia \/>/)
    assert.doesNotMatch(tela, /progresso-energia/)
    assert.match(tela, /setAvisoDeTurno\(null\), DURACAO_AVISO_PARTIDA/)
    assert.match(tela, /setAvisoNovoClima\(null\), DURACAO_AVISO_PARTIDA/)
})

test('turno, clima e progresso ficam no topo compacto, sem barra antiga abaixo da mão', () => {
    const tela = readFileSync(new URL('../src/componentes/TelaJogoSolo.tsx', import.meta.url), 'utf8')
    const indicadores = readFileSync(new URL('../src/componentes/IndicadoresMesa.tsx', import.meta.url), 'utf8')
    const estilo = readFileSync(new URL('../src/componentes/MesaCompacta.css', import.meta.url), 'utf8')
    assert.match(tela, /turno=\{turnoAtual\} limite=\{limiteTurnosVisivel\}/)
    assert.match(indicadores, /Turno \{turno\}\{limite != null && ` de \$\{limite\}`\}/)
    assert.match(indicadores, /<div className="mesa-periodo">[\s\S]*?mesa-clima[\s\S]*?mesa-turno\.png/)
    assert.match(estilo, /\.mesa-periodo,\s*\.mesa-recursos\s*\{[^}]*flex-wrap:nowrap/)
    assert.doesNotMatch(tela, /<progress className="(?:barra-progresso-turno-mao|progresso-turno)"/)
})

test('o aviso da carta grátis mostra só a arte e identifica o nome no texto', () => {
    const tela = readFileSync(new URL('../src/componentes/TelaJogoSolo.tsx', import.meta.url), 'utf8')
    const aviso = tela.slice(tela.indexOf('{registroCarta && !avisoColocacaoBonus'), tela.indexOf('document.body,', tela.indexOf('{registroCarta && !avisoColocacaoBonus')))
    assert.match(aviso, /className="arte-carta-recebida"/)
    assert.doesNotMatch(aviso, /<CartaVisual|<IndicadoresCarta/)
    assert.match(aviso, /liberou <strong>\{registroCarta.carta.nome\}<\/strong>/)
})

test('os dois bônus de carta têm rótulos e destaques distintos nos detalhes de partida', () => {
    const tela = readFileSync(new URL('../src/componentes/TelaJogoSolo.tsx', import.meta.url), 'utf8')
    const estilo = readFileSync(new URL('../src/componentes/TelaJogoSolo.css', import.meta.url), 'utf8')
    assert.match(tela, /cartasQueRevelamCartaAoBaixar\.has\(carta\.id\)[\s\S]*?tipo: 'compra', titulo: 'Carta grátis'/)
    assert.match(tela, /cartaHabilitaColocacaoBonus\(carta\.id\)[\s\S]*?tipo: 'colocacao', titulo: '\+1 ação no turno'/)
    assert.match(tela, /detalhes-bonus-carta detalhes-bonus-\$\{bonusDaCarta\.tipo\}/)
    assert.match(tela, /!bonusDaCarta && !regrasPredacao\[carta\.id\]/)
    assert.match(estilo, /\.detalhes-bonus-compra\s*\{[^}]*background: #dcefff;/)
    assert.match(estilo, /\.detalhes-bonus-colocacao\s*\{[^}]*background: #fff0bd;/)
})

test('objetivos distinguem metas numéricas, condições e informações auxiliares', () => {
    const estado = { turnoNoBloco: 13, blocoAtual: 1, vegetacaoEmCampo: [], animaisEmCampo: [],
        energia: 5, pontuacaoGeral: 27, pontuacaoParcial: 0, jogoConcluido: false }
    const progresso = (idMissao) => progressoMissaoHistoria({ idMissao, limiteTurnos: 20 }, estado).objetivos
    assert.deepEqual(progresso('missao-1').map(({ tipo, rotulo, atual, total }) => [tipo, rotulo, atual, total]), [
        ['meta', 'Campos ocupados', 0, 6], ['meta', 'Pontuação', 27, 25],
    ])
    assert.equal(progresso('missao-4').find(objetivo => objetivo.rotulo === 'Onça-parda no ecossistema').concluida, false)
    assert.deepEqual(progresso('missao-2').find(objetivo => objetivo.tipo === 'nota'), { tipo: 'nota', texto: 'Energia disponível: 5' })
    assert.equal(progresso('missao-13').find(objetivo => objetivo.rotulo === 'Combo de vegetação').concluida, false)
})

test('a partida abre objetivos em uma janela modal com barras limitadas à meta e status de condições', () => {
    const tela = readFileSync(new URL('../src/componentes/TelaJogoSolo.tsx', import.meta.url), 'utf8')
    assert.match(tela, /janelaObjetivos\.current\?\.showModal\(\)/)
    assert.match(tela, /<dialog ref=\{janelaObjetivos\}/)
    assert.match(tela, /value=\{Math\.min\(objetivo\.total, Math\.max\(0, objetivo\.atual\)\)\}/)
    assert.match(tela, /objetivo\.concluida \? 'Concluído' : 'Pendente'/)
})
