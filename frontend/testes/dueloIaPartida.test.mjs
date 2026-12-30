import test from 'node:test'
import assert from 'node:assert/strict'
import { cartasCaatinga } from '../src/dados/cartasCaatinga.ts'
import { regrasPredacao } from '../src/dados/regrasPredacao.ts'
import {
    iniciarDuelo, confirmarPreparacao, escolherDesafio, colocarCarta, escolherCartaHabitat,
    passarTurno, jogarTurnoIA, comprarCarta, trocarCartas, descartarDaMao, alimentarPredador, resolverTrocaClima, pontuacaoAtual, maiorGrupo, compararResultado, moverCarta, removerCarta, resumoFinalParticipante, migrarDesafiosNoFinal, escolherDificuldadeIA, resolverExpulsaoPredador, cartasNoBaralho,
} from '../src/dados/dueloIaPartida.mjs'

const criarCarta = (id, tipo, pontosBase = 2) => ({ id, nome: id, tipo,
    habitats: ['Rocha'], habitatPrincipal: 'Rocha', custo: 1, pontosBase, climas: [], marcadores: [] })
const vegetacoes = Array.from({ length: 20 }, (_, i) => criarCarta(i === 0 ? 'carta-0' : `vegetacao-${i}`, 'Vegetação'))
const animaisComuns = [criarCarta('carta-1', 'Animal'), criarCarta('carta-2', 'Animal'), criarCarta('urubu-rei', 'Animal'),
    ...Array.from({ length: 31 }, (_, i) => criarCarta(`animal-${i}`, 'Animal'))]
const predadores = Object.keys(regrasPredacao).map(id => criarCarta(id, 'Animal'))
const cartas = [...vegetacoes, ...animaisComuns, ...predadores]
const sorteio = () => .1
const iniciar = () => {
    const inicial = iniciarDuelo(cartas, sorteio)
    return confirmarPreparacao(inicial, inicial.preparacao.ofertaJogador.slice(0, 3).map(c => c.idDaCopia), sorteio)
}

test('dificuldade é escolhida antes do duelo e persiste ao retomar uma partida', () => {
    const inicial = iniciarDuelo(cartas, sorteio)
    assert.equal(inicial.dificuldade, 'dificil')
    const escolhido = escolherDificuldadeIA(inicial, 'divindade')
    assert.equal(inicial.dificuldade, 'dificil')
    assert.equal(escolhido.dificuldade, 'divindade')
    const ids = escolhido.preparacao.ofertaJogador.slice(0, 3).map(c => c.idDaCopia)
    const pronto = confirmarPreparacao(JSON.parse(JSON.stringify(escolhido)), ids, sorteio)
    assert.equal(pronto.dificuldade, 'divindade')
    assert.throws(() => escolherDificuldadeIA(pronto, 'facil'), /antes do duelo/)
    assert.throws(() => escolherDificuldadeIA(inicial, 'impossivel'), /inválida/)
    const legado = structuredClone(pronto)
    delete legado.dificuldade
    assert.equal(migrarDesafiosNoFinal(legado).dificuldade, 'dificil')
})

test('níveis compartilham regras e mão; o fácil prioriza menos que o difícil', () => {
    const inicial = iniciarDuelo(cartas, () => .9)
    const ids = inicial.preparacao.ofertaJogador.slice(0, 3).map(c => c.idDaCopia)
    const base = confirmarPreparacao(inicial, ids, () => .9, {}, false)
    base.ia.ofertaDesafios = []
    base.ia.mao = [7, 6, 5, 4].map((pontos, indice) => ({
        idDaCopia: `nivel-${indice}`, carta: { ...cartas[indice + 1], id: `nivel-${indice}`, pontosBase: pontos },
    }))
    base.ia.baralho = []
    const resultados = Object.fromEntries(['facil', 'medio', 'dificil', 'divindade'].map(dificuldade => {
        const estado = jogarTurnoIA({ ...structuredClone(base), dificuldade }, () => .9)
        assert.equal(estado.vez, 'jogador')
        assert.equal(estado.dificuldade, dificuldade)
        assert.equal(estado.ia.animais.filter(Boolean).length + estado.ia.vegetacao.filter(Boolean).length, 1)
        assert.equal(estado.ia.mao.length, 3)
        return [dificuldade, estado]
    }))
    assert.ok(pontuacaoAtual(resultados.dificil.ia, base.clima) > pontuacaoAtual(resultados.facil.ia, base.clima))
    assert.ok(pontuacaoAtual(resultados.divindade.ia, base.clima) > 0)
})

test('penalidade de desafio fica pendente até o encerramento', () => {
    let estado = iniciar()
    estado.jogador.ofertaDesafios = []
    estado.jogador.desafio = { id: 'PONTOS_25', valor: 15, titulo: 'Teste', descricao: '', meta: 999 }
    for (let i = 0; i < 12; i++) estado = passarTurno(estado, 'jogador', sorteio)
    assert.equal(estado.jogador.resultadosDesafios[0].ajuste, -15)
    assert.equal(estado.jogador.pontos, 0)
    const antigo = structuredClone(estado)
    delete antigo.desafiosNoFinal
    antigo.jogador.pontos = -15
    const migrado = migrarDesafiosNoFinal(antigo)
    assert.equal(migrado.jogador.pontos, 0)
    assert.deepEqual(migrarDesafiosNoFinal(migrado), migrado)
    for (let bloco = 2; bloco <= 3; bloco++) {
        estado.jogador.ofertaDesafios = []
        estado.ia.ofertaDesafios = []
        estado.ia.desafio = null
        for (let i = 0; i < 12; i++) estado = passarTurno(estado, 'jogador', sorteio)
    }
    assert.equal(estado.fase, 'resultado')
    assert.equal(estado.jogador.pontos, -15)
    assert.deepEqual(migrarDesafiosNoFinal(estado), estado)
})

test('preparação separa os baralhos, IA age no próprio turno e as cartas não duplicam', () => {
    const estado = iniciar()
    assert.equal(estado.fase, 'jogo')
    assert.equal(estado.jogador.mao.length, 5)
    assert.equal(estado.ia.mao.length, 5)
    assert.equal(cartasNoBaralho(estado, 'jogador'), 45)
    assert.equal(cartasNoBaralho(estado, 'ia'), 45)
    assert.equal(estado.vez, 'jogador')
    assert.equal(new Set([...estado.jogador.baralho, ...estado.ia.baralho, ...estado.jogador.mao, ...estado.ia.mao].map(c => c.idDaCopia)).size, 100)
    const idObjetivo = estado.jogador.ofertaDesafios[0].id
    const comObjetivo = escolherDesafio(estado, 'jogador', idObjetivo)
    const apos = passarTurno(comObjetivo, 'jogador', sorteio)
    assert.equal(apos.vez, 'jogador')
    assert.equal(apos.rodada, 2)
    assert.equal(apos.ia.animais.filter(Boolean).length + apos.ia.vegetacao.filter(Boolean).length, 1)
})

test('descarte dos dois participantes volta embaralhado ao baralho no começo do bloco seguinte', () => {
    let estado = iniciar()
    estado = escolherDesafio(estado, 'jogador', estado.jogador.ofertaDesafios[0].id)
    const jogadorDescartada = { ...estado.jogador.mao[0] }
    const iaDescartada = { ...estado.ia.mao[0] }
    estado.jogador.mao.shift()
    estado.ia.mao.shift()
    estado.jogador.descarte.push(jogadorDescartada)
    estado.ia.descarte.push(iaDescartada)
    for (let i = 0; i < 12; i++) estado = passarTurno(estado, 'jogador', sorteio)
    assert.equal(estado.bloco, 2)
    assert.ok(estado.jogador.baralho.some(c => c.idDaCopia === jogadorDescartada.idDaCopia))
    assert.ok(estado.ia.baralho.some(c => c.idDaCopia === iaDescartada.idDaCopia))
    assert.equal(estado.jogador.descarte.length, 0)
    assert.equal(estado.ia.descarte.length, 0)
})

test('uma rodada completa para cada lado encerra 3 blocos sem tocar no ranking', () => {
    let estado = iniciar()
    let turnosJogador = 0
    while (estado.fase === 'jogo' && turnosJogador < 40) {
        if (estado.jogador.ofertaDesafios.length) estado = escolherDesafio(estado, 'jogador', estado.jogador.ofertaDesafios[0].id)
        estado = passarTurno(estado, 'jogador', sorteio)
        turnosJogador++
    }
    assert.equal(turnosJogador, 36)
    assert.equal(estado.fase, 'resultado')
    assert.equal(estado.jogador.resultadosDesafios.length, 2)
    assert.equal(estado.ia.resultadosDesafios.length, 2)
    assert.ok(['jogador', 'ia', 'empate'].includes(estado.resultado.vencedor))
})

test('compra, troca e colocação usam apenas o baralho do jogador', () => {
    let estado = iniciar()
    estado = escolherDesafio(estado, 'jogador', estado.jogador.ofertaDesafios[0].id)
    const pilhaInicial = estado.jogador.baralho.length
    estado = comprarCarta(estado, 'jogador')
    assert.equal(estado.jogador.baralho.length, pilhaInicial - 1)
    assert.equal(estado.jogador.mao.length, 6)
    const primeira = estado.jogador.mao.find(c => c.carta.tipo === 'Animal')
    assert.ok(primeira)
    estado = colocarCarta(estado, 'jogador', primeira.idDaCopia, 0, sorteio, regrasPredacao)
    assert.equal(estado.jogador.animais[0].copia.idDaCopia, primeira.idDaCopia)
    assert.throws(() => colocarCarta(estado, 'jogador', estado.jogador.mao[0].idDaCopia, 1, sorteio), /Carta ou ação indisponível/)
})

test('mover troca cartas ocupadas e remover continua livre após a ação do turno', () => {
    const estado = iniciar()
    estado.jogador.animais[0] = { copia: { idDaCopia: 'um', carta: cartas[1] }, carta: cartas[1], copias: [{ idDaCopia: 'um', carta: cartas[1] }], bonus: 0 }
    estado.jogador.animais[1] = { copia: { idDaCopia: 'dois', carta: cartas[2] }, carta: cartas[2], copias: [{ idDaCopia: 'dois', carta: cartas[2] }], bonus: 0 }
    estado.jogador.acoes = 0
    const trocado = moverCarta(estado, 'jogador', 'Animal', 0, 1)
    assert.equal(trocado.jogador.animais[0].carta.id, cartas[2].id)
    assert.equal(trocado.jogador.animais[1].carta.id, cartas[1].id)
    assert.equal(trocado.jogador.acoes, 0)
    const removido = removerCarta(trocado, 'jogador', 'um')
    assert.equal(removido.jogador.animais[1], null)
})

test('resumo final conta cópias, habitat, carta mais valiosa, caçadas e desafios', () => {
    const estado = iniciar()
    const participante = estado.jogador
    const copia = (carta, idDaCopia) => ({ carta, idDaCopia })
    const entrada = (carta, ids) => ({ carta, copia: copia(carta, ids[0]), copias: ids.map(id => copia(carta, id)), bonus: 0 })
    const rochaVegetal = { ...cartas[0], nome: 'Planta de rocha', pontosBase: 2 }
    const rochaAnimal = { ...cartas[2], nome: 'Animal de rocha', pontosBase: 4 }
    const arvoreAnimal = { ...cartas[1], nome: 'Animal de árvore', habitats: ['Árvores'], habitatPrincipal: 'Árvores', pontosBase: 6 }
    participante.vegetacao[0] = entrada(rochaVegetal, ['v1'])
    participante.animais[0] = entrada(rochaAnimal, ['a1', 'a2'])
    participante.animais[1] = entrada(arvoreAnimal, ['a3'])
    participante.predacoes = 2
    participante.resultadosDesafios = [{ ajuste: 5 }, { ajuste: -10 }]
    const resumo = resumoFinalParticipante(participante, 'TEMPO_SECO')
    assert.equal(resumo.habitatPredominante, 'Rocha')
    assert.equal(resumo.cartasNoHabitat, 3)
    assert.deepEqual(resumo.cartaMaisValiosa, { nome: 'Animal de rocha', pontos: 8 })
    assert.deepEqual([resumo.vegetacoes, resumo.animais, resumo.totalCartas], [1, 3, 4])
    assert.deepEqual([resumo.predacoes, resumo.desafiosConcluidos, resumo.desafiosDisputados, resumo.saldoDesafios], [2, 1, 2, -5])
    const vazio = resumoFinalParticipante(iniciar().jogador, 'TEMPO_SECO')
    assert.equal(vazio.habitatPredominante, 'Nenhum')
    assert.equal(vazio.cartaMaisValiosa, null)
})

test('terceira carta do habitat libera uma escolha e devolve as outras duas', () => {
    let estado = iniciar()
    estado = escolherDesafio(estado, 'jogador', estado.jogador.ofertaDesafios[0].id)
    const p = estado.jogador
    const exemplos = cartas.filter(c => c.tipo === 'Animal' && c.habitatPrincipal === 'Rocha').slice(0, 3)
    p.mao = exemplos.map((c, i) => ({ carta: c, idDaCopia: `teste-${i}` }))
    p.energia = 12
    estado = colocarCarta(estado, 'jogador', 'teste-0', 0, sorteio)
    estado.jogador.acoes = 1
    estado = colocarCarta(estado, 'jogador', 'teste-1', 1, sorteio)
    estado.jogador.acoes = 1
    const tamanhoAntes = estado.jogador.baralho.length
    estado = colocarCarta(estado, 'jogador', 'teste-2', 2, sorteio, regrasPredacao)
    assert.equal(estado.jogador.ofertaHabitat.length, 3)
    assert.equal(estado.jogador.baralho.length, tamanhoAntes - 3)
    assert.throws(() => passarTurno(estado, 'jogador', sorteio), /Escolha primeiro/)
    estado = escolherCartaHabitat(estado, 'jogador', estado.jogador.ofertaHabitat[0].idDaCopia)
    assert.equal(estado.jogador.ofertaHabitat.length, 0)
    assert.equal(estado.jogador.baralho.length, tamanhoAntes - 1)
})

test('desempate considera cópias no maior grupo, depois desafios e predações', () => {
    const estado = iniciar()
    estado.jogador.pontos = estado.ia.pontos = 20
    const carta = cartas[1]
    estado.jogador.animais[0] = { carta, copia: { idDaCopia: 'x', carta }, copias: [{ idDaCopia: 'x', carta }, { idDaCopia: 'y', carta }], bonus: 0 }
    estado.ia.animais[0] = { carta, copia: { idDaCopia: 'z', carta }, copias: [{ idDaCopia: 'z', carta }], bonus: 0 }
    assert.equal(maiorGrupo(estado.jogador), 2)
    assert.equal(compararResultado(estado).vencedor, 'jogador')
    estado.ia.animais[0].copias.push({ idDaCopia: 'w', carta })
    estado.ia.resultadosDesafios.push({ ajuste: 5 })
    assert.equal(compararResultado(estado).criterio, 'pontos dos desafios')
})

test('troca é livre antes da ação; descarte credita energia somente no fim do turno', () => {
    let estado = iniciar()
    estado = escolherDesafio(estado, 'jogador', estado.jogador.ofertaDesafios[0].id)
    const copias = estado.jogador.mao.slice(0, 2).map(c => c.idDaCopia)
    estado = trocarCartas(estado, 'jogador', copias)
    assert.equal(estado.jogador.acoes, 1)
    assert.equal(estado.jogador.mao.length, 4)
    assert.equal(estado.jogador.descarte.length, 2)
    const energia = estado.jogador.energia
    estado = descartarDaMao(estado, 'jogador', estado.jogador.mao[0].idDaCopia)
    assert.equal(estado.jogador.energia, energia)
    assert.equal(estado.jogador.energiaPendente, 1)
    assert.throws(() => comprarCarta(estado, 'jogador'), /Compra indisponível/)
    estado = passarTurno(estado, 'jogador', sorteio)
    assert.equal(estado.jogador.energia, energia + 2)
})

test('pontos base de carta já colocada não são contados novamente no bloco seguinte', () => {
    let estado = iniciar()
    estado.jogador.ofertaDesafios = []
    const copia = estado.jogador.mao.find(c => c.carta.tipo === 'Animal')
    assert.ok(copia)
    estado = colocarCarta(estado, 'jogador', copia.idDaCopia, 0, sorteio)
    for (let i = 0; i < 12; i++) estado = passarTurno(estado, 'jogador', sorteio)
    assert.equal(estado.bloco, 2)
    assert.equal(estado.jogador.pontos, 2)
    assert.equal(pontuacaoAtual(estado.jogador, estado.clima), 2)
})

test('ordem inicial sorteada também permite que a IA jogue primeiro', () => {
    const inicial = iniciarDuelo(cartas, () => .9)
    assert.equal(inicial.primeiro, 'ia')
    const pronto = confirmarPreparacao(inicial, inicial.preparacao.ofertaJogador.slice(0, 3).map(c => c.idDaCopia), () => .9)
    assert.equal(pronto.vez, 'jogador')
    assert.equal(pronto.rodada, 1)
    assert.equal(pronto.ia.vegetacao.filter(Boolean).length + pronto.ia.animais.filter(Boolean).length, 1)
})

test('a vez da IA permanece visível até o avanço explícito, nas duas ordens de início', () => {
    const inicialIa = iniciarDuelo(cartas, () => .9)
    const prontoIa = confirmarPreparacao(inicialIa, inicialIa.preparacao.ofertaJogador.slice(0, 3).map(c => c.idDaCopia), () => .9, {}, false)
    assert.equal(prontoIa.vez, 'ia')
    assert.equal(prontoIa.ia.vegetacao.filter(Boolean).length + prontoIa.ia.animais.filter(Boolean).length, 0)
    const aposIa = jogarTurnoIA(prontoIa, () => .9)
    assert.equal(aposIa.vez, 'jogador')
    const inicioJogador = iniciar()
    const comObjetivo = escolherDesafio(inicioJogador, 'jogador', inicioJogador.jogador.ofertaDesafios[0].id)
    const aguardandoIa = passarTurno(comObjetivo, 'jogador', sorteio, {}, false)
    assert.equal(aguardandoIa.vez, 'ia')
    assert.equal(aguardandoIa.ia.vegetacao.filter(Boolean).length + aguardandoIa.ia.animais.filter(Boolean).length, 0)
    assert.equal(jogarTurnoIA(aguardandoIa, sorteio).vez, 'jogador')
})

test('pilha vazia bloqueia compra e troca, mas permite concluir a partida', () => {
    let estado = iniciar()
    estado = escolherDesafio(estado, 'jogador', estado.jogador.ofertaDesafios[0].id)
    estado.jogador.baralho = []
    estado.jogador.descarte.push({ idDaCopia: 'descartada', carta: cartas[0] })
    assert.throws(() => comprarCarta(estado, 'jogador'), /Compra indisponível/)
    assert.throws(() => trocarCartas(estado, 'jogador', estado.jogador.mao.slice(0, 2).map(c => c.idDaCopia)), /Troca indisponível/)
    estado = passarTurno(estado, 'jogador', sorteio)
    assert.equal(estado.jogador.baralho.length, 0)
    assert.equal(estado.vez, 'jogador')
})

test('predação válida consome presa da mão e não cria energia sem aproveitador', () => {
    let estado = iniciar()
    estado = escolherDesafio(estado, 'jogador', estado.jogador.ofertaDesafios[0].id)
    const predador = { ...cartas[1], id: 'cascavel', tipo: 'Animal' }
    const presa = { ...cartas[2], id: 'prea', tipo: 'Animal' }
    const copiaPredador = { idDaCopia: 'predador', carta: predador }
    estado.jogador.animais[0] = { copia: copiaPredador, copias: [copiaPredador], carta: predador, bonus: 0, alimentacoes: 0, predador: true }
    estado.jogador.mao = [{ idDaCopia: 'presa', carta: presa }]
    const energia = estado.jogador.energia
    estado = alimentarPredador(estado, 'jogador', 'predador', 'presa', { cascavel: { presas: ['prea'] } })
    assert.equal(estado.jogador.animais[0].bonus, 1)
    assert.equal(estado.jogador.energia, energia)
    assert.equal(estado.jogador.predacoes, 1)
    assert.equal(estado.jogador.mao.length, 0)
    assert.equal(estado.jogador.descarte.at(-1).idDaCopia, 'presa')
})

test('Urubu-rei acompanha predações dos dois ecossistemas: energia ao dono e ponto ao rival', () => {
    let estado = iniciar()
    estado.jogador.ofertaDesafios = []
    const cascavel = cartas.find(c => c.id === 'cascavel')
    const urubu = cartas.find(c => c.id === 'urubu-rei')
    estado.jogador.animais[0] = { carta: cascavel, copia: { idDaCopia: 'pred-j', carta: cascavel }, copias: [], bonus: 0, alimentacoes: 0, predador: true }
    estado.jogador.animais[1] = { carta: urubu, copia: { idDaCopia: 'urubu-j', carta: urubu }, copias: [], bonus: 0, alimentacoes: 0 }
    estado.ia.animais[0] = { carta: urubu, copia: { idDaCopia: 'urubu-ia', carta: urubu }, copias: [], bonus: 0, alimentacoes: 0 }
    estado.jogador.mao.push({ idDaCopia: 'presa-j', carta: criarCarta('prea', 'Animal') })
    const energiaInicial = estado.jogador.energia
    const pontosIa = estado.ia.pontos
    estado = alimentarPredador(estado, 'jogador', 'pred-j', 'presa-j', regrasPredacao)
    assert.equal(estado.jogador.energia, energiaInicial + 1)
    assert.equal(estado.ia.pontos, pontosIa + 1)

    estado.vez = 'ia'
    estado.ia.acoes = 1
    estado.ia.animais[1] = { carta: cascavel, copia: { idDaCopia: 'pred-ia', carta: cascavel }, copias: [], bonus: 0, alimentacoes: 0, predador: true }
    estado.ia.mao.push({ idDaCopia: 'presa-ia', carta: criarCarta('prea', 'Animal') })
    const energiaJogador = estado.jogador.energia
    const pontosJogador = estado.jogador.pontos
    estado = alimentarPredador(estado, 'ia', 'pred-ia', 'presa-ia', regrasPredacao)
    assert.equal(estado.jogador.energia, energiaJogador)
    assert.equal(estado.jogador.pontos, pontosJogador + 1)
})

test('predador de expulsão descarta uma presa do rival e nunca a alimenta', () => {
    let estado = iniciar()
    estado.jogador.ofertaDesafios = []
    const traira = cartas.find(c => c.id === 'traira')
    const prey = criarCarta('acara', 'Animal')
    const copiaPredador = { idDaCopia: 'traira-j', carta: traira }
    const copiaPresa = { idDaCopia: 'acara-ia', carta: prey }
    estado.jogador.mao.push(copiaPredador)
    estado.ia.animais[0] = { copia: copiaPresa, copias: [copiaPresa], carta: prey, bonus: 0, alimentacoes: 0, predador: false }
    estado.jogador.animais[1] = { copia: { idDaCopia: 'acara-propria', carta: prey }, copias: [{ idDaCopia: 'acara-propria', carta: prey }], carta: prey, bonus: 0, alimentacoes: 0, predador: false }

    estado = colocarCarta(estado, 'jogador', copiaPredador.idDaCopia, 0, sorteio, regrasPredacao)
    assert.ok(estado.expulsaoPendente)
    assert.equal(estado.ia.animais[0].carta.id, 'acara')
    assert.equal(estado.jogador.animais[1].carta.id, 'acara')
    assert.throws(() => passarTurno(estado, 'jogador', sorteio), /Escolha a presa/)
    estado = resolverExpulsaoPredador(estado, copiaPresa.idDaCopia)
    assert.equal(estado.ia.animais[0], null)
    assert.equal(estado.ia.descarte.at(-1).idDaCopia, copiaPresa.idDaCopia)
    assert.equal(estado.jogador.animais[1].carta.id, 'acara')
    assert.equal(estado.jogador.predacoes, 0)
    assert.equal(estado.ia.predacoes, 0)
    assert.equal(estado.expulsaoPendente, null)
})

test('a SábIA escolhe e descarta uma presa elegível ao baixar predador de expulsão', () => {
    let estado = iniciar()
    const presa = criarCarta('calango', 'Animal')
    const copiaPresa = { idDaCopia: 'prea-j', carta: presa }
    estado.jogador.animais[0] = { copia: copiaPresa, copias: [copiaPresa], carta: presa, bonus: 0, alimentacoes: 0, predador: false }
    const cobra = cartas.find(c => c.id === 'cobra-preta')
    const copiaPredador = { idDaCopia: 'cobra-ia', carta: cobra }
    estado.ia.mao.push(copiaPredador)
    estado.vez = 'ia'
    estado.ia.acoes = 1
    estado = colocarCarta(estado, 'ia', copiaPredador.idDaCopia, 0, sorteio, regrasPredacao)
    assert.equal(estado.jogador.animais[0], null)
    assert.equal(estado.jogador.descarte.at(-1).idDaCopia, copiaPresa.idDaCopia)
    assert.equal(estado.jogador.predacoes, 0)
    assert.equal(estado.ia.predacoes, 0)
    assert.equal(estado.expulsaoPendente, undefined)
})

test('mão cheia na chuva fora de época pode recusar ou trocar duas cartas sem ação', () => {
    let estado = iniciar()
    estado = escolherDesafio(estado, 'jogador', estado.jogador.ofertaDesafios[0].id)
    estado.jogador.mao.push(...estado.jogador.baralho.splice(0, 3))
    estado.jogador.climaTrocaPendente = 2
    assert.throws(() => comprarCarta(estado, 'jogador'), /troca de cartas da chuva/)
    const recusado = resolverTrocaClima(estado, 'jogador')
    assert.equal(recusado.jogador.climaTrocaPendente, 0)
    assert.equal(recusado.jogador.mao.length, 8)
    const ids = estado.jogador.mao.slice(0, 2).map(c => c.idDaCopia)
    const trocado = resolverTrocaClima(estado, 'jogador', ids)
    assert.equal(trocado.jogador.mao.length, 8)
    assert.equal(trocado.jogador.acoes, 1)
    assert.equal(trocado.jogador.baralho.length, estado.jogador.baralho.length - 2)
})

test('catálogo real alimenta um duelo completo com dois baralhos de 50 e predação legal', () => {
    assert.equal(cartasCaatinga.length, 100)
    const inicial = iniciarDuelo(cartasCaatinga, sorteio)
    let estado = confirmarPreparacao(inicial, inicial.preparacao.ofertaJogador.slice(0, 3).map(c => c.idDaCopia), sorteio, regrasPredacao)
    assert.equal(new Set([...estado.jogador.baralho, ...estado.ia.baralho, ...estado.jogador.mao, ...estado.ia.mao].map(c => c.idDaCopia)).size, 100)
    for (let turno = 0; turno < 36; turno++) {
        if (estado.jogador.ofertaDesafios.length) estado = escolherDesafio(estado, 'jogador', estado.jogador.ofertaDesafios[0].id)
        estado = passarTurno(estado, 'jogador', sorteio, regrasPredacao)
    }
    assert.equal(estado.fase, 'resultado')
    assert.equal(estado.jogador.resultadosDesafios.length, 2)
    assert.equal(estado.ia.resultadosDesafios.length, 2)
})


test('identidade local é única e sobrevive à preparação e à serialização offline', () => {
    const inicial = iniciarDuelo(cartas, sorteio)
    const outra = iniciarDuelo(cartas, sorteio)
    assert.notEqual(inicial.idLocal, outra.idLocal)
    const salvo = JSON.parse(JSON.stringify(inicial))
    const partida = confirmarPreparacao(salvo, salvo.preparacao.ofertaJogador.slice(0, 3).map(c => c.idDaCopia), sorteio)
    assert.equal(partida.idLocal, inicial.idLocal)
})
