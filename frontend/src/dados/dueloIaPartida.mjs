import { criarPreparacaoDuelo, escolherOferta, escolherOfertaIA } from './dueloIaCore.mjs'

export const CLIMAS_DUELO = ['SECA_FORTE', 'TEMPO_SECO', 'TEMPORAL', 'CHEIA', 'CALOR_ESCALDANTE', 'PRIMEIRAS_CHUVAS', 'CHUVA_FORA_DE_EPOCA', 'VENTO_FORTE', 'CALOR']
export const DIFICULDADES_IA = ['facil', 'medio', 'dificil', 'divindade']
const CLIMA_AFINIDADE = { SECA_FORTE: 'Seca', TEMPO_SECO: 'Seca', VENTO_FORTE: 'Seca', CALOR: 'Calor', CALOR_ESCALDANTE: 'Calor', TEMPORAL: 'Chuva', CHEIA: 'Chuva', PRIMEIRAS_CHUVAS: 'Chuva', CHUVA_FORA_DE_EPOCA: 'Chuva' }
const OBJETIVOS = [
    ['PONTOS_10', 5, 'Pontos de campo', 'Some 10 pontos após escolher.', 10],
    ['DOIS_ANIMAIS', 5, 'Fauna em campo', 'Adicione 2 animais após escolher.', 2],
    ['HABITAT_COMUM', 5, 'Habitat compartilhado', 'Tenha 2 animais do mesmo habitat.', 2],
    ['CLIMA_ATIVO', 5, 'Afinidade climática', 'Tenha 2 cartas com afinidade ao clima.', 2],
    ['CLIMAS_DIVERSOS', 5, 'Afinidades diversas', 'Tenha 2 afinidades climáticas diferentes.', 2],
    ['ANIMAL_E_VEGETACAO', 5, 'Fauna e flora', 'Adicione 1 animal e 1 vegetação.', 2],
    ['FAUNA_DIVERSA', 5, 'Fauna de dois habitats', 'Tenha 3 animais em 2 habitats.', 3],
    ['VINCULO_FRUTIFERO', 5, 'Conexão frutífera', 'Una consumidor de frutos e planta frutífera do mesmo habitat.', 2],
    ['PONTOS_17', 10, 'Pontuação em ascensão', 'Some 17 pontos após escolher.', 17],
    ['ADICOES_MISTAS', 10, 'Ecossistema em expansão', 'Adicione 2 animais e 1 vegetação.', 3],
    ['CAMPO_ABERTO', 10, 'Fauna de campo aberto', 'Tenha 3 animais de Campo aberto.', 3],
    ['PREDACAO_2', 10, 'Predador ativo', 'Alimente o mesmo predador 2 vezes.', 2],
    ['HABITAT_MISTO', 10, 'Ecossistema povoado', 'Tenha 1 vegetação e 2 animais do mesmo habitat.', 3],
    ['ADICOES_EQUILIBRADAS', 10, 'Fauna e flora em expansão', 'Adicione 2 animais e 2 vegetações.', 4],
    ['FAUNA_TRES_HABITATS', 10, 'Fauna de habitats diversos', 'Tenha 4 animais em 3 habitats.', 4],
    ['PREDADOR_APROVEITADOR', 10, 'Caçada compartilhada', 'Alimente 2 vezes um predador com aproveitador em campo.', 2],
    ['PONTOS_25', 15, 'Pontuação excepcional', 'Some 25 pontos após escolher.', 25],
    ['PREDACAO_4', 15, 'Predador eficiente', 'Alimente o mesmo predador 4 vezes.', 4],
    ['CONTRA_CLIMA', 15, 'Contra o clima', 'Tenha 3 animais sem afinidade ao clima.', 3],
    ['HABITATS_DIVERSOS', 15, 'Habitats diversos', 'Tenha 4 habitats de animais.', 4],
    ['HABITAT_COMPLETO', 15, 'Ecossistema completo', 'Tenha 2 vegetações e 4 animais do mesmo habitat.', 6],
    ['ECOSSISTEMA_SEIS_HABITATS', 15, 'Ecossistema amplo', 'Tenha 2 vegetações e 4 animais em 4 habitats.', 6],
    ['CINCO_ADICOES', 15, 'Expansão de campo', 'Adicione 5 cartas.', 5],
    ['DOIS_PREDADORES', 15, 'Duas estratégias de caça', 'Alimente 2 predadores.', 2],
].map(([id, valor, titulo, descricao, meta]) => ({ id, valor, titulo, descricao, meta }))

const PARCEIROS = {
    jacucaca: ['juazeiro', 'mandacaru'], juazeiro: ['jacucaca', 'soldadinho-do-araripe'], mandacaru: ['jacucaca', 'morcego-beija-flor'],
    moco: ['xique-xique', 'facheiro'], 'xique-xique': ['moco'], facheiro: ['moco', 'morcego-beija-flor'], 'morcego-beija-flor': ['mandacaru', 'facheiro'],
    'periquito-da-caatinga': ['umbuzeiro', 'oiticica'], oiticica: ['periquito-da-caatinga', 'guigo-da-caatinga'],
    'periquito-cara-suja': ['quixabeira', 'carnauba'], capivara: ['cagado', 'ingazeiro-de-margem'], cagado: ['capivara', 'curimata-pacu'],
    'curimata-pacu': ['cagado'], 'soldadinho-do-araripe': ['juazeiro', 'ingazeiro-de-margem'],
    'ingazeiro-de-margem': ['capivara', 'soldadinho-do-araripe'], 'guigo-da-caatinga': ['licuri', 'oiticica'], quati: ['umbuzeiro'],
    umbuzeiro: ['periquito-da-caatinga', 'quati'], 'veado-catingueiro': ['faveleira', 'marmeleiro-preto'], faveleira: ['veado-catingueiro'],
    'marmeleiro-preto': ['veado-catingueiro', 'abelha-jandaira'], 'abelha-jandaira': ['catingueira', 'marmeleiro-preto'],
    catingueira: ['abelha-jandaira'], 'arara-azul-de-lear': ['quipa', 'coroa-de-frade'], quipa: ['arara-azul-de-lear'],
    'coroa-de-frade': ['arara-azul-de-lear'], 'ararinha-azul': ['licuri', 'quixabeira'], licuri: ['ararinha-azul', 'guigo-da-caatinga'],
    quixabeira: ['ararinha-azul', 'periquito-cara-suja'], carnauba: ['periquito-cara-suja', 'sagui'], sagui: ['carnauba'],
    cutia: ['maracuja-do-mato'], caititu: ['maracuja-do-mato'], 'maracuja-do-mato': ['cutia', 'caititu'],
}
const CARTAS_COMPRA = new Set(['asa-branca', 'galo-da-campina', 'cagado', 'punare', 'chapeu-de-couro', 'tamandua-bandeira'])
const CARTAS_ACAO = new Set(['calango', 'macambira', 'piau', 'cancao', 'junco', 'pau-ferro', 'capim-de-raiz'])
const PREDADORES = new Set(['pacama', 'onca-parda', 'cascavel', 'cobra-coral', 'lontra-neotropical', 'traira', 'gato-mourisco', 'jaguatirica', 'carcara', 'jiboia-da-caatinga', 'seriema', 'gaviao-caboclo', 'suindara', 'coruja-buraqueira', 'mao-pelada', 'furao', 'jararaca', 'cobra-preta'])
export const PREDADORES_EXPULSAO = new Set(['traira', 'cobra-preta', 'suindara', 'carcara', 'cascavel'])

function sortearIndices(total, quantidade, aleatorio) {
    const indices = Array.from({ length: total }, (_, i) => i)
    for (let i = indices.length - 1; i > 0; i--) {
        const j = Math.floor(aleatorio() * (i + 1))
        ;[indices[i], indices[j]] = [indices[j], indices[i]]
    }
    return indices.slice(0, quantidade)
}
function camposAfetados(clima, aleatorio) {
    const tamanhos = { SECA_FORTE: [1, 2], TEMPO_SECO: [0, 1], TEMPORAL: [1, 2], CHEIA: [2, 2], CALOR_ESCALDANTE: [2, 2], PRIMEIRAS_CHUVAS: [1, 1], CHUVA_FORA_DE_EPOCA: [1, 0], VENTO_FORTE: [1, 1], CALOR: [1, 1] }[clima]
    return { vegetacao: sortearIndices(2, tamanhos[0], aleatorio), animais: sortearIndices(4, tamanhos[1], aleatorio) }
}
function ofertaObjetivos(usados, aleatorio) {
    return [5, 10, 15].map(valor => {
        const elegiveis = OBJETIVOS.filter(o => o.valor === valor && !usados.includes(o.id))
        return elegiveis[Math.floor(aleatorio() * elegiveis.length)]
    })
}
function participante(mao, baralho, clima, usados, aleatorio) {
    return { mao, baralho, descarte: [], vegetacao: [null, null], animais: [null, null, null, null], energia: 5, pontos: 0,
        desafio: null, ofertaDesafios: ofertaObjetivos(usados, aleatorio), resultadosDesafios: [],
        desafioInicio: 0, adicoesAnimal: 0, adicoesVegetacao: 0, predacoes: 0, cartasPontuadas: [],
        campos: camposAfetados(clima, aleatorio), acoes: 1, compraUsada: false, trocaUsada: false, turno: 1, energiaPendente: 0, climaTrocaPendente: 0,
        ofertaHabitat: [], habitatPendente: null, habitatsUsados: [], predacoesDoDesafio: {}, predacoesComAproveitador: {} }
}
export function iniciarDuelo(cartas, aleatorio = Math.random, dificuldade = 'dificil') {
    if (!DIFICULDADES_IA.includes(dificuldade)) throw new Error('Dificuldade da SábIA inválida.')
    const preparacao = criarPreparacaoDuelo(cartas, aleatorio)
    const clima = CLIMAS_DUELO[Math.floor(aleatorio() * CLIMAS_DUELO.length)]
    return { desafiosNoFinal: true, dificuldade, idLocal: globalThis.crypto.randomUUID(), fase: 'preparacao', preparacao, jogador: null, ia: null, primeiro: aleatorio() < .5 ? 'jogador' : 'ia',
        vez: null, clima, bloco: 1, rodada: 1, historico: [], resultado: null }
}
export function escolherDificuldadeIA(estado, dificuldade) {
    if (estado.fase !== 'preparacao') throw new Error('A dificuldade só pode mudar antes do duelo.')
    if (!DIFICULDADES_IA.includes(dificuldade)) throw new Error('Dificuldade da SábIA inválida.')
    return { ...estado, dificuldade }
}
export function migrarDesafiosNoFinal(estado) {
    if (estado.desafiosNoFinal || estado.fase === 'resultado') return estado.dificuldade ? estado : { ...estado, dificuldade: 'dificil' }
    const atualizado = structuredClone(estado)
    for (const participante of [atualizado.jogador, atualizado.ia]) {
        if (participante) participante.pontos -= participante.resultadosDesafios.reduce((total, r) => total + r.ajuste, 0)
    }
    atualizado.desafiosNoFinal = true
    atualizado.dificuldade ??= 'dificil'
    return atualizado
}
export function confirmarPreparacao(estado, idsEscolhidos, aleatorio = Math.random, regras = {}, automatizarIa = true) {
    if (estado.fase !== 'preparacao') throw new Error('Preparação já concluída.')
    let preparacao = escolherOferta(estado.preparacao, 'jogador', idsEscolhidos)
    preparacao = escolherOfertaIA(preparacao)
    const jogador = participante(preparacao.maoJogador, preparacao.baralhoJogador, estado.clima, [], aleatorio)
    const ia = participante(preparacao.maoIA, preparacao.baralhoIA, estado.clima, [], aleatorio)
    const proximo = { ...estado, fase: 'jogo', preparacao: null,
        jogador, ia, vez: estado.primeiro, historico: [`${estado.primeiro === 'jogador' ? 'Você' : 'A IA'} começa o duelo.`] }
    if (proximo.vez === 'ia' && automatizarIa) return jogarTurnoIA(proximo, aleatorio, regras)
    return proximo
}
export function escolherDesafio(estado, lado, id) {
    const proximo = structuredClone(estado)
    if (proximo.fase !== 'jogo' || proximo.vez !== lado) throw new Error('Não é a vez deste jogador.')
    const p = proximo[lado]
    const desafio = p.ofertaDesafios.find(o => o.id === id)
    if (!desafio || p.desafio) throw new Error('Objetivo indisponível.')
    p.desafio = desafio; p.ofertaDesafios = []; p.desafioInicio = pontuacaoAtual(p, proximo.clima)
    p.adicoesAnimal = 0; p.adicoesVegetacao = 0
    p.predacoesDoDesafio = {}; p.predacoesComAproveitador = {}
    return proximo
}
function cartasNoCampo(p) { return [...p.vegetacao, ...p.animais].filter(Boolean) }
function baralhoDo(estado, lado) { return estado[lado]?.baralho ?? estado.pilha ?? [] }
function descarteDo(estado, lado) { return estado[lado]?.descarte ?? estado.descarte }
export function cartasNoBaralho(estado, lado) { return baralhoDo(estado, lado).length }
function grupoHabitat(p, habitat) { return cartasNoCampo(p).filter(c => c.carta.habitatPrincipal === habitat) }
function bonusHabitat(qtd) { return qtd >= 6 ? 2 : qtd >= 4 ? 1 : 0 }
function energiaHabitat(qtd) { return qtd >= 5 ? 2 : qtd >= 2 ? 1 : 0 }
function bonusClima(carta, clima, afetada) {
    if (!afetada) return 0
    const tem = afinidade => carta.climas.includes(afinidade)
    const planta = carta.tipo === 'Vegetação'
    if (clima === 'SECA_FORTE') return (tem('Seca') ? planta ? 2 : 1 : 0) - (tem('Chuva') ? 1 : 0)
    if (clima === 'TEMPORAL') return (tem('Chuva') ? planta ? 2 : 1 : 0) - (tem('Seca') || tem('Calor') ? 1 : 0)
    if (clima === 'VENTO_FORTE') return tem('Seca') ? 2 : 0
    if (clima === 'PRIMEIRAS_CHUVAS') return tem('Chuva') ? 2 : 0
    if (clima === 'CHEIA') return (tem('Chuva') ? 1 : 0) - (tem('Seca') || tem('Calor') ? 1 : 0)
    if (clima === 'CALOR_ESCALDANTE') return (tem('Calor') ? 1 : 0) - (tem('Chuva') ? 1 : 0)
    if (clima === 'CALOR') return (tem('Calor') ? 2 : 0) - (tem('Chuva') ? 1 : 0)
    if (clima === 'CHUVA_FORA_DE_EPOCA') return planta && carta.marcadores.includes('Frutífera') ? 2 : 0
    return 0
}
export function pontosCarta(p, entrada, clima) {
    const cartas = cartasNoCampo(p)
    const carta = entrada.carta
    const posicao = carta.tipo === 'Vegetação' ? p.vegetacao.indexOf(entrada) : p.animais.indexOf(entrada)
    const afetada = (carta.tipo === 'Vegetação' ? p.campos.vegetacao : p.campos.animais).includes(posicao)
    const parceiros = PARCEIROS[carta.id] ?? []
    const combo = parceiros.reduce((total, id) => total + (cartas.some(c => c.carta.id === id) ? parceiros.length === 1 ? 2 : 1 : 0), 0)
    const climaPar = parceiros.reduce((total, id) => {
        const outro = cartas.find(c => c.carta.id === id)
        if (!outro) return total
        const animal = carta.tipo === 'Animal' ? entrada : outro
        const planta = carta.tipo === 'Vegetação' ? entrada : outro
        if (animal.carta.tipo !== 'Animal' || planta.carta.tipo !== 'Vegetação' ||
            !animal.carta.marcadores.includes('Consumidor de frutos') || !planta.carta.marcadores.includes('Frutífera') ||
            !animal.carta.habitats.some(h => planta.carta.habitats.includes(h))) return total
        return total + (p.campos.animais.includes(p.animais.indexOf(animal)) && p.campos.vegetacao.includes(p.vegetacao.indexOf(planta)) ? 1 : 0)
    }, 0)
    return Math.max(0, carta.pontosBase * (entrada.copias?.length ?? 1) + entrada.bonus + combo + climaPar +
        bonusHabitat(grupoHabitat(p, carta.habitatPrincipal).length) + bonusClima(carta, clima, afetada))
}
export function pontuacaoAtual(p, clima) {
    const pontosCampo = cartasNoCampo(p).reduce((total, c) => total + pontosCarta(p, c, clima) -
        c.copias.filter(copia => p.cartasPontuadas.includes(copia.idDaCopia)).length * c.carta.pontosBase, 0)
    const tempoSeco = clima === 'TEMPO_SECO' && p.animais.some((c, i) => c && p.campos.animais.includes(i) && c.predador) ? 2 : 0
    return p.pontos + pontosCampo + tempoSeco
}
function progressoDesafio(p, clima) {
    if (!p.desafio) return 0
    const id = p.desafio.id, animais = p.animais.filter(Boolean), vegetacao = p.vegetacao.filter(Boolean), campo = [...animais, ...vegetacao]
    const contagem = habitat => campo.filter(c => c.carta.habitatPrincipal === habitat).length
    const maisPredacoes = Math.max(0, ...Object.values(p.predacoesDoDesafio ?? {}))
    const maisAproveitador = Math.max(0, ...Object.values(p.predacoesComAproveitador ?? {}))
    const habitats = [...new Set(animais.map(c => c.carta.habitatPrincipal))]
    const mesmaComposicao = (a, v) => Math.max(0, ...habitats.map(h => Math.min(a, animais.filter(c => c.carta.habitatPrincipal === h).length) + Math.min(v, vegetacao.filter(c => c.carta.habitatPrincipal === h).length)))
    switch (id) {
        case 'PONTOS_10': case 'PONTOS_17': case 'PONTOS_25': return Math.max(0, pontuacaoAtual(p, clima) - p.desafioInicio)
        case 'DOIS_ANIMAIS': return p.adicoesAnimal
        case 'ANIMAL_E_VEGETACAO': return Math.min(1, p.adicoesAnimal) + Math.min(1, p.adicoesVegetacao)
        case 'ADICOES_MISTAS': return Math.min(2, p.adicoesAnimal) + Math.min(1, p.adicoesVegetacao)
        case 'ADICOES_EQUILIBRADAS': return Math.min(2, p.adicoesAnimal) + Math.min(2, p.adicoesVegetacao)
        case 'CINCO_ADICOES': return p.adicoesAnimal + p.adicoesVegetacao
        case 'PREDACAO_2': case 'PREDACAO_4': return maisPredacoes
        case 'PREDADOR_APROVEITADOR': return maisAproveitador
        case 'DOIS_PREDADORES': return Object.values(p.predacoesDoDesafio ?? {}).filter(q => q > 0).length
        case 'HABITAT_COMUM': return Math.max(0, ...habitats.map(h => animais.filter(c => c.carta.habitatPrincipal === h).length))
        case 'HABITAT_MISTO': return mesmaComposicao(2, 1)
        case 'HABITAT_COMPLETO': return mesmaComposicao(4, 2)
        case 'CAMPO_ABERTO': return animais.filter(c => c.carta.habitatPrincipal === 'Campo aberto').length
        case 'CLIMA_ATIVO': return campo.filter(c => c.carta.climas.includes(CLIMA_AFINIDADE[clima])).length
        case 'CONTRA_CLIMA': return animais.filter(c => !c.carta.climas.includes(CLIMA_AFINIDADE[clima])).length
        case 'CLIMAS_DIVERSOS': return new Set(campo.flatMap(c => c.carta.climas)).size
        case 'HABITATS_DIVERSOS': return habitats.length
        case 'FAUNA_DIVERSA': return habitats.length >= 2 ? animais.length : 0
        case 'FAUNA_TRES_HABITATS': return habitats.length >= 3 ? animais.length : 0
        case 'ECOSSISTEMA_SEIS_HABITATS': return new Set(campo.map(c => c.carta.habitatPrincipal)).size >= 4 ? Math.min(4, animais.length) + Math.min(2, vegetacao.length) : 0
        case 'VINCULO_FRUTIFERO': return animais.some(a => a.carta.marcadores.includes('Consumidor de frutos') && vegetacao.some(v => v.carta.marcadores.includes('Frutífera') && a.carta.habitats.some(h => v.carta.habitats.includes(h)))) ? 2 : 0
        default: return contagem('Rocha')
    }
}
export function progressoObjetivo(p, clima) { return p.desafio ? Math.min(p.desafio.meta, progressoDesafio(p, clima)) : 0 }

function exigirVez(estado, lado) {
    if (estado.fase !== 'jogo' || estado.vez !== lado) throw new Error('Não é a vez deste jogador.')
    if (estado.expulsaoPendente) throw new Error('Escolha a presa que será descartada antes de continuar.')
    if (estado[lado].ofertaHabitat.length) throw new Error('Escolha primeiro a carta grátis do habitat.')
    if (estado[lado].climaTrocaPendente) throw new Error('Resolva primeiro a troca de cartas da chuva fora de época.')
}
export function resolverTrocaClima(estado, lado, ids = []) {
    const proximo = structuredClone(estado), p = proximo[lado]
    const baralho = baralhoDo(proximo, lado), descarte = descarteDo(proximo, lado)
    if (proximo.fase !== 'jogo' || proximo.vez !== lado || !p.climaTrocaPendente) throw new Error('Não há troca climática pendente.')
    if (ids.length !== 0 && (ids.length !== 2 || new Set(ids).size !== 2 || !ids.every(id => p.mao.some(c => c.idDaCopia === id)))) throw new Error('Escolha duas cartas para a troca climática ou recuse.')
    if (ids.length) {
        p.mao = p.mao.filter(c => { if (!ids.includes(c.idDaCopia)) return true; descarte.push(c); return false })
        for (let i = 0; i < 2 && baralho.length; i++) p.mao.push(baralho.shift())
    }
    p.climaTrocaPendente = 0
    return proximo
}
export function comprarCarta(estado, lado) {
    exigirVez(estado, lado)
    const proximo = structuredClone(estado), p = proximo[lado]
    const baralho = baralhoDo(proximo, lado)
    if (p.acoes < 1 || p.energia < 1 || p.mao.length >= 8 || baralho.length === 0) throw new Error('Compra indisponível.')
    p.energia--; p.mao.push(baralho.shift())
    return proximo
}
function descartarCartaDoCampo(estado, lado, idDaCopia) {
    const p = estado[lado]
    for (const campo of [p.vegetacao, p.animais]) {
        const indice = campo.findIndex(entrada => entrada?.copia.idDaCopia === idDaCopia)
        if (indice >= 0) {
            descarteDo(estado, lado).push(...campo[indice].copias)
            return campo.splice(indice, 1, null)[0]
        }
    }
    return null
}
export function colocarCarta(estado, lado, idDaCopia, posicao, aleatorio = Math.random, regras = {}) {
    exigirVez(estado, lado)
    const proximo = structuredClone(estado), p = proximo[lado]
    const baralho = baralhoDo(proximo, lado)
    const indice = p.mao.findIndex(c => c.idDaCopia === idDaCopia)
    if (indice < 0 || p.acoes < 1) throw new Error('Carta ou ação indisponível.')
    const copia = p.mao[indice], carta = copia.carta
    const campo = carta.tipo === 'Vegetação' ? p.vegetacao : p.animais
    if (!Number.isInteger(posicao) || posicao < 0 || posicao >= campo.length || p.energia < carta.custo) throw new Error('Espaço ou energia indisponível.')
    if (campo[posicao] && campo[posicao].carta.id !== carta.id) throw new Error('Esse espaço já está ocupado.')
    const antes = grupoHabitat(p, carta.habitatPrincipal).length
    const copiaExistente = campo.find(entrada => entrada?.carta.id === carta.id)
    p.mao.splice(indice, 1); p.energia -= carta.custo; p.acoes--
    if (copiaExistente) copiaExistente.copias.push(copia)
    else campo[posicao] = { copia, copias: [copia], carta, bonus: 0, alimentacoes: 0, predador: PREDADORES.has(carta.id) }
    if (carta.tipo === 'Vegetação') p.adicoesVegetacao++; else p.adicoesAnimal++
    if (CARTAS_ACAO.has(carta.id)) { p.acoes++; p.trocaUsada = false }
    const depois = grupoHabitat(p, carta.habitatPrincipal).length
    const ofertaHabitat = carta.habitatPrincipal && antes < 3 && depois >= 3 && !p.habitatsUsados.includes(carta.habitatPrincipal) && baralho.length
    if (CARTAS_COMPRA.has(carta.id) && baralho.length && p.mao.length < (ofertaHabitat ? 7 : 8)) p.mao.push(baralho.shift())
    if (ofertaHabitat) {
        p.habitatsUsados.push(carta.habitatPrincipal)
        p.habitatPendente = carta.habitatPrincipal
        p.ofertaHabitat = baralho.splice(0, Math.min(3, baralho.length))
    }
    proximo.historico = [`${lado === 'jogador' ? 'Você' : 'A IA'} colocou ${carta.nome}.`, ...proximo.historico].slice(0, 8)
    if (PREDADORES_EXPULSAO.has(carta.id)) {
        const ladoOponente = lado === 'jogador' ? 'ia' : 'jogador'
        const elegiveis = (proximo[ladoOponente]?.animais ?? []).filter(entrada => entrada && regras[carta.id]?.presas.includes(entrada.carta.id))
        if (elegiveis.length) {
            if (lado === 'ia') {
                const presa = [...elegiveis].sort((a, b) => pontosCarta(proximo[ladoOponente], b, proximo.clima) - pontosCarta(proximo[ladoOponente], a, proximo.clima))[0]
                descartarCartaDoCampo(proximo, ladoOponente, presa.copia.idDaCopia)
                proximo.historico = [`A SábIA expulsou ${presa.carta.nome} com ${carta.nome}.`, ...proximo.historico].slice(0, 8)
            } else {
                proximo.expulsaoPendente = { lado, ladoOponente, idPredador: carta.id, opcoes: elegiveis.map(entrada => entrada.copia.idDaCopia) }
            }
        }
    }
    return proximo
}
export function resolverExpulsaoPredador(estado, idPresa) {
    const pendente = estado.expulsaoPendente
    if (estado.fase !== 'jogo' || !pendente || pendente.lado !== 'jogador' || estado.vez !== 'jogador' || !pendente.opcoes.includes(idPresa))
        throw new Error('Escolha uma presa elegível para a expulsão.')
    const proximo = structuredClone(estado)
    const presa = descartarCartaDoCampo(proximo, pendente.ladoOponente, idPresa)
    if (!presa) throw new Error('A presa não está mais no ecossistema do oponente.')
    proximo.expulsaoPendente = null
    proximo.historico = [`${presa.carta.nome} fugiu do ecossistema da SábIA após a entrada do predador.`, ...proximo.historico].slice(0, 8)
    return proximo
}
export function escolherCartaHabitat(estado, lado, idDaCopia) {
    const proximo = structuredClone(estado), p = proximo[lado]
    if (proximo.fase !== 'jogo' || proximo.vez !== lado || !p.ofertaHabitat.length) throw new Error('Não há oferta de habitat pendente.')
    const escolha = p.ofertaHabitat.find(c => c.idDaCopia === idDaCopia)
    if (!escolha || p.mao.length >= 8) throw new Error('Carta da oferta indisponível.')
    p.mao.push(escolha)
    baralhoDo(proximo, lado).push(...p.ofertaHabitat.filter(c => c.idDaCopia !== idDaCopia))
    p.ofertaHabitat = []; p.habitatPendente = null
    return proximo
}
export function removerCarta(estado, lado, idDaCopia) {
    exigirVez(estado, lado)
    const proximo = structuredClone(estado), p = proximo[lado]
    for (const campo of [p.vegetacao, p.animais]) {
        const indice = campo.findIndex(c => c?.copia.idDaCopia === idDaCopia)
        if (indice < 0) continue
        descarteDo(proximo, lado).push(...campo[indice].copias); campo[indice] = null
        return proximo
    }
    throw new Error('Carta não encontrada no ecossistema.')
}
export function descartarDaMao(estado, lado, idDaCopia) {
    exigirVez(estado, lado)
    const proximo = structuredClone(estado), p = proximo[lado]
    const indice = p.mao.findIndex(c => c.idDaCopia === idDaCopia)
    if (p.acoes < 1 || indice < 0) throw new Error('Descarte indisponível.')
    descarteDo(proximo, lado).push(p.mao.splice(indice, 1)[0]); p.acoes--; p.energiaPendente++
    return proximo
}
export function moverCarta(estado, lado, tipo, origem, destino) {
    exigirVez(estado, lado)
    const proximo = structuredClone(estado), p = proximo[lado]
    if (!['Vegetação', 'Animal'].includes(tipo)) throw new Error('Movimento indisponível.')
    const campo = tipo === 'Vegetação' ? p.vegetacao : p.animais
    if (!Number.isInteger(origem) || !Number.isInteger(destino) || !campo[origem] || destino < 0 || destino >= campo.length) throw new Error('Destino indisponível.')
    ;[campo[origem], campo[destino]] = [campo[destino], campo[origem]]
    return proximo
}
export function trocarCartas(estado, lado, ids) {
    exigirVez(estado, lado)
    const proximo = structuredClone(estado), p = proximo[lado]
    const baralho = baralhoDo(proximo, lado), descarte = descarteDo(proximo, lado)
    if (p.trocaUsada || p.acoes < 1 || baralho.length === 0 || ids.length !== 2 || new Set(ids).size !== 2 || !ids.every(id => p.mao.some(c => c.idDaCopia === id))) throw new Error('Troca indisponível.')
    p.mao = p.mao.filter(c => { if (!ids.includes(c.idDaCopia)) return true; descarte.push(c); return false })
    p.mao.push(baralho.shift()); p.trocaUsada = true
    return proximo
}
export function alimentarPredador(estado, lado, idPredador, idPresa, regras) {
    exigirVez(estado, lado)
    const proximo = structuredClone(estado), p = proximo[lado]
    const predador = p.animais.find(c => c?.copia.idDaCopia === idPredador)
    const presa = p.mao.find(c => c.idDaCopia === idPresa)
    if (!predador || !presa || p.acoes < 1 || !regras[predador.carta.id]?.presas.includes(presa.carta.id)) throw new Error('Predação inválida.')
    p.mao = p.mao.filter(c => c.idDaCopia !== idPresa); descarteDo(proximo, lado).push(presa)
    const pontos = predador.carta.id === 'onca-parda' ? ['veado-catingueiro', 'capivara'].includes(presa.carta.id) ? 3 : 2
        : predador.carta.id === 'seriema' ? presa.carta.id === 'calango' ? 1 : 2
        : ['cascavel', 'jaguatirica', 'jiboia-da-caatinga', 'mao-pelada', 'pacama', 'suindara', 'coruja-buraqueira'].includes(predador.carta.id) ? 1 : 2
    predador.bonus += pontos; predador.alimentacoes++; predador.predador = true
    const maoPelada = p.animais.some(c => c && c.carta.id === 'mao-pelada' && c.copia.idDaCopia !== idPredador)
    const urubuProprio = p.animais.some(c => c?.carta.id === 'urubu-rei')
    const aproveitadores = Number(maoPelada) + Number(urubuProprio)
    p.energia = Math.min(12, p.energia + aproveitadores)
    const ladoOponente = lado === 'jogador' ? 'ia' : 'jogador'
    const oponente = proximo[ladoOponente]
    const urubuOponente = oponente?.animais?.some(c => c?.carta.id === 'urubu-rei')
    if (urubuOponente) oponente.pontos++
    p.predacoes++; p.acoes--
    p.predacoesDoDesafio[idPredador] = (p.predacoesDoDesafio[idPredador] ?? 0) + 1
    if (aproveitadores) p.predacoesComAproveitador[idPredador] = (p.predacoesComAproveitador[idPredador] ?? 0) + 1
    proximo.historico = [`${predador.carta.nome} predou ${presa.carta.nome}.`, ...proximo.historico].slice(0, 8)
    return proximo
}
export function maiorGrupo(p) {
    const habitats = cartasNoCampo(p).flatMap(c => Array(c.copias?.length ?? 1).fill(c.carta.habitatPrincipal))
    return Math.max(0, ...habitats.map(h => habitats.filter(outro => outro === h).length))
}
export function resumoFinalParticipante(p, clima) {
    const campo = cartasNoCampo(p)
    const quantidade = entrada => entrada.copias?.length ?? 1
    const habitats = new Map()
    for (const entrada of campo) {
        const habitat = entrada.carta.habitatPrincipal || 'Sem habitat'
        habitats.set(habitat, (habitats.get(habitat) ?? 0) + quantidade(entrada))
    }
    const maiorHabitat = Math.max(0, ...habitats.values())
    const habitatsPredominantes = [...habitats].filter(([, total]) => total === maiorHabitat).map(([nome]) => nome).sort((a, b) => a.localeCompare(b, 'pt-BR'))
    const cartaMaisValiosa = [...campo].sort((a, b) => pontosCarta(p, b, clima) - pontosCarta(p, a, clima) || a.carta.nome.localeCompare(b.carta.nome, 'pt-BR'))[0]
    const vegetacoes = p.vegetacao.filter(Boolean).reduce((total, entrada) => total + quantidade(entrada), 0)
    const animais = p.animais.filter(Boolean).reduce((total, entrada) => total + quantidade(entrada), 0)
    return {
        habitatPredominante: habitatsPredominantes.length ? habitatsPredominantes.join(' · ') : 'Nenhum',
        cartasNoHabitat: maiorHabitat,
        cartaMaisValiosa: cartaMaisValiosa ? { nome: cartaMaisValiosa.carta.nome, pontos: pontosCarta(p, cartaMaisValiosa, clima) } : null,
        vegetacoes, animais, totalCartas: vegetacoes + animais,
        predacoes: p.predacoes,
        desafiosConcluidos: p.resultadosDesafios.filter(resultado => resultado.ajuste > 0).length,
        desafiosDisputados: p.resultadosDesafios.length,
        saldoDesafios: p.resultadosDesafios.reduce((total, resultado) => total + resultado.ajuste, 0),
    }
}
export function compararResultado(estado) {
    const a = estado.jogador, b = estado.ia
    const criterios = [
        [a.pontos, b.pontos, 'pontuação'],
        [maiorGrupo(a), maiorGrupo(b), 'maior grupo de habitat'],
        [a.resultadosDesafios.reduce((n, x) => n + x.ajuste, 0), b.resultadosDesafios.reduce((n, x) => n + x.ajuste, 0), 'pontos dos desafios'],
        [a.predacoes, b.predacoes, 'predações'],
    ]
    for (const [jogador, ia, criterio] of criterios) if (jogador !== ia) return { vencedor: jogador > ia ? 'jogador' : 'ia', criterio }
    return { vencedor: 'empate', criterio: 'empate completo' }
}
export function energiaDeGrupos(p) {
    const cartas = cartasNoCampo(p)
    const tem = id => cartas.some(c => c.carta.id === id)
    const combos = (tem('juazeiro') && tem('barauna') ? 1 : 0) +
        (tem('marmeleiro-preto') && tem('jurema-preta') ? 1 : 0) +
        (tem('pereiro') && tem('faveleira') ? 2 : 0) +
        (tem('lontra-neotropical') && ['curimata-pacu', 'piau', 'traira', 'pira-tamandua'].some(tem) ? 1 : 0)
    return [...new Set(cartas.map(c => c.carta.habitatPrincipal))].reduce((total, habitat) => total + energiaHabitat(grupoHabitat(p, habitat).length), combos)
}
export function passarTurno(estado, lado, aleatorio = Math.random, regras = {}, automatizarIa = true) {
    exigirVez(estado, lado)
    const proximo = structuredClone(estado), p = proximo[lado]
    if (p.ofertaDesafios.length && !p.desafio) throw new Error('Escolha um objetivo antes de passar o turno.')
    p.energia = Math.min(12, p.energia + 1 + energiaDeGrupos(p) + p.energiaPendente)
    p.energiaPendente = 0
    p.progresso = progressoObjetivo(p, proximo.clima)
    if (lado === proximo.primeiro) proximo.vez = lado === 'jogador' ? 'ia' : 'jogador'
    else {
        if (proximo.rodada === 12) {
            for (const nome of ['jogador', 'ia']) {
                const participante = proximo[nome]
                const progresso = participante.desafio ? progressoObjetivo(participante, proximo.clima) : 0
                const valorCampo = pontuacaoAtual(participante, proximo.clima) - participante.pontos
                participante.pontos += valorCampo
                for (const entrada of cartasNoCampo(participante)) {
                    for (const copia of entrada.copias) if (!participante.cartasPontuadas.includes(copia.idDaCopia)) participante.cartasPontuadas.push(copia.idDaCopia)
                    entrada.bonus = 0
                }
                if (participante.desafio) {
                    const ajuste = progresso >= participante.desafio.meta ? participante.desafio.valor : -participante.desafio.valor
                    participante.resultadosDesafios.push({ bloco: proximo.bloco, carta: participante.desafio, progresso, ajuste })
                    participante.desafio = null
                }
            }
            if (proximo.bloco === 3) {
                for (const participante of [proximo.jogador, proximo.ia]) {
                    participante.pontos += participante.resultadosDesafios.reduce((total, r) => total + r.ajuste, 0)
                }
                proximo.fase = 'resultado'; proximo.resultado = compararResultado(proximo); proximo.vez = null
                return proximo
            }
            proximo.bloco++; proximo.rodada = 1
            const proximos = CLIMAS_DUELO.filter(clima => clima !== proximo.clima)
            proximo.clima = proximos[Math.floor(aleatorio() * proximos.length)]
            for (const nome of ['jogador', 'ia']) {
                const participante = proximo[nome]
                // Cada bloco renova a pilha com as cartas descartadas e as embaralha.
                participante.baralho.push(...participante.descarte)
                participante.descarte = []
                for (let i = participante.baralho.length - 1; i > 0; i--) {
                    const j = Math.floor(aleatorio() * (i + 1))
                    ;[participante.baralho[i], participante.baralho[j]] = [participante.baralho[j], participante.baralho[i]]
                }
                participante.campos = camposAfetados(proximo.clima, aleatorio)
                const baralho = baralhoDo(proximo, nome)
                if (proximo.clima === 'CHUVA_FORA_DE_EPOCA' && baralho.length) {
                    if (participante.mao.length >= 8) participante.climaTrocaPendente = 2
                    else for (let i = 0; i < 2 && participante.mao.length < 8 && baralho.length; i++) participante.mao.push(baralho.shift())
                }
                if (proximo.bloco === 3) participante.ofertaDesafios = ofertaObjetivos(participante.resultadosDesafios.map(r => r.carta.id), aleatorio)
            }
        } else proximo.rodada++
        proximo.vez = proximo.primeiro
    }
    const seguinte = proximo[proximo.vez]
    seguinte.acoes = 1; seguinte.compraUsada = false; seguinte.trocaUsada = false; seguinte.turno++
    if (proximo.vez === 'ia' && automatizarIa) return jogarTurnoIA(proximo, aleatorio, regras)
    return proximo
}

// A avaliação recebe apenas o próprio campo e mão. O monte é vazio nas projeções:
// efeitos de compra são estimados, sem revelar cartas futuras nem consumir o sorteio real.
function projecaoIA(estado) {
    const ia = structuredClone(estado.ia)
    ia.climaTrocaPendente = 0; ia.ofertaHabitat = []; ia.acoes = Math.max(1, ia.acoes); ia.baralho = []; ia.descarte = []
    const jogador = estado.jogador ? structuredClone(estado.jogador) : null
    if (jogador) { jogador.mao = []; jogador.baralho = []; jogador.descarte = []; jogador.ofertaHabitat = []; jogador.ofertaDesafios = [] }
    return { ...estado, jogador, ia, historico: [] }
}
function valorEcossistemaIA(estado) {
    const p = estado.ia
    const horizonte = Math.min(8, (3 - estado.bloco) * 12 + 13 - estado.rodada)
    const pesoEnergia = .12 + .055 * horizonte
    const multiplicadorPontos = 1 + .35 * (3 - estado.bloco)
    const pontosRival = estado.jogador ? pontuacaoAtual(estado.jogador, estado.clima) : 0
    const pontos = (pontuacaoAtual(p, estado.clima) - pontosRival) * multiplicadorPontos
    let objetivo = 0
    if (p.desafio) {
        const fracao = progressoObjetivo(p, estado.clima) / p.desafio.meta
        objetivo = p.desafio.valor * (fracao >= 1 ? 2 : fracao * .85)
    }
    return pontos + energiaDeGrupos(p) * horizonte * .65 + p.energia * pesoEnergia + objetivo
}

export function analisarJogadasIA(estado, regras = {}, permitirSemEnergia = false) {
    const base = projecaoIA(estado)
    if (permitirSemEnergia) base.ia.energia = 12
    const valorAntes = valorEcossistemaIA(base)
    const opcoes = []
    for (const copia of base.ia.mao) {
        if (copia.carta.custo > base.ia.energia) continue
        const campo = copia.carta.tipo === 'Vegetação' ? base.ia.vegetacao : base.ia.animais
        const fundida = campo.findIndex(c => c?.carta.id === copia.carta.id)
        for (let posicao = 0; posicao < campo.length; posicao++) {
            if (fundida >= 0 && posicao !== fundida) continue
            const atual = campo[posicao]
            const remover = atual && atual.carta.id !== copia.carta.id ? atual.copia.idDaCopia : null
            const livre = remover ? removerCarta(base, 'ia', remover) : base
            const depois = colocarCarta(livre, 'ia', copia.idDaCopia, posicao, () => .5)
            const utilidadeExtra = (CARTAS_COMPRA.has(copia.carta.id) ? .8 : 0) +
                (CARTAS_ACAO.has(copia.carta.id) && depois.ia.mao.some(c => c.carta.custo <= depois.ia.energia) ? 1.2 : 0)
            opcoes.push({ tipo: 'colocar', id: copia.idDaCopia, posicao, remover,
                valor: valorEcossistemaIA(depois) - valorAntes + utilidadeExtra })
        }
    }
    for (const predador of base.ia.animais.filter(Boolean)) {
        for (const presa of base.ia.mao.filter(c => regras[predador.carta.id]?.presas.includes(c.carta.id))) {
            const depois = alimentarPredador(base, 'ia', predador.copia.idDaCopia, presa.idDaCopia, regras)
            opcoes.push({ tipo: 'alimentar', id: presa.idDaCopia, predador: predador.copia.idDaCopia,
                valor: valorEcossistemaIA(depois) - valorAntes })
        }
    }
    return opcoes.sort((a, b) => b.valor - a.valor)
}
function valorCartasNaMaoIA(estado, regras) {
    const valores = new Map(estado.ia.mao.map(c => [c.idDaCopia, -Infinity]))
    for (const opcao of analisarJogadasIA(estado, regras, true)) {
        valores.set(opcao.id, Math.max(valores.get(opcao.id), opcao.valor))
    }
    return [...estado.ia.mao].sort((a, b) => valores.get(a.idDaCopia) - valores.get(b.idDaCopia))
        .map(c => ({ copia: c, valor: valores.get(c.idDaCopia) }))
}
function ajustarPosicoesIA(estado) {
    let atual = estado
    // Movimentos são gratuitos. Só aceita melhora estrita, sem oscilar entre posições.
    for (let passo = 0; passo < 5; passo++) {
        let melhor = atual, valor = valorEcossistemaIA(atual)
        for (const tipo of ['Vegetação', 'Animal']) {
            const campo = tipo === 'Vegetação' ? atual.ia.vegetacao : atual.ia.animais
            for (let i = 0; i < campo.length; i++) for (let j = i + 1; j < campo.length; j++) {
                if (!campo[i] && !campo[j]) continue
                const candidato = moverCarta(atual, 'ia', tipo, campo[i] ? i : j, campo[i] ? j : i)
                const pontos = valorEcossistemaIA(candidato)
                if (pontos > valor + .01) { melhor = candidato; valor = pontos }
            }
        }
        if (melhor === atual) break
        atual = melhor
    }
    return atual
}
function escolherObjetivoIA(estado, regras) {
    let melhor = null, valor = -Infinity
    for (const oferta of estado.ia.ofertaDesafios) {
        const candidato = escolherDesafio(estado, 'ia', oferta.id)
        const progresso = progressoObjetivo(candidato.ia, candidato.clima) / oferta.meta
        const jogadas = analisarJogadasIA(candidato, regras, true)
        // Objetivo já completo vale o saldo seguro; os demais competem pelo progresso
        // presente e pela melhor jogada conhecida, descontando a penalidade de falha.
        const estimativa = progresso >= 1 ? oferta.valor :
            oferta.valor * (progresso - .6) + (jogadas[0]?.valor ?? 0)
        if (estimativa > valor) { melhor = candidato; valor = estimativa }
    }
    return melhor ?? estado
}
function jogadaDaDificuldade(estado, regras, aleatorio) {
    const opcoes = analisarJogadasIA(estado, regras)
    const melhor = opcoes[0]
    const dificuldade = estado.dificuldade ?? 'dificil'
    if (!melhor || dificuldade === 'dificil') return melhor
    const viaveis = opcoes.filter(opcao => opcao.valor > .1)
    if (dificuldade === 'facil') {
        // Considera poucas espécies, sem comparar todas as combinações de campo.
        const cartasDistintas = viaveis.filter((opcao, indice, lista) =>
            lista.findIndex(outra => outra.id === opcao.id && outra.tipo === opcao.tipo) === indice).slice(0, 4)
        return cartasDistintas[Math.floor(aleatorio() * cartasDistintas.length)] ?? melhor
    }
    if (dificuldade === 'medio') {
        const alternativa = viaveis.find(opcao => opcao.id !== melhor.id && opcao.valor >= melhor.valor - 1.5)
        return alternativa && aleatorio() < .3 ? alternativa : melhor
    }
    // Divindade avalia uma segunda jogada possível com a própria mão. Não vê a pilha.
    let escolhida = melhor, maiorValor = melhor.valor
    for (const opcao of viaveis.slice(0, 4)) {
        try {
            let simulado = projecaoIA(estado)
            if (opcao.tipo === 'alimentar') simulado = alimentarPredador(simulado, 'ia', opcao.predador, opcao.id, regras)
            else {
                if (opcao.remover) simulado = removerCarta(simulado, 'ia', opcao.remover)
                simulado = colocarCarta(simulado, 'ia', opcao.id, opcao.posicao, () => .5, regras)
            }
            simulado.ia.ofertaHabitat = []
            simulado.ia.acoes = 1
            simulado.ia.energia += 1 + energiaDeGrupos(simulado.ia)
            const proxima = analisarJogadasIA(simulado, regras)[0]?.valor ?? 0
            const valor = opcao.valor + Math.max(0, proxima) * .35
            if (valor > maiorValor + .01) { escolhida = opcao; maiorValor = valor }
        } catch { /* projeção indisponível: conserva a jogada legal já avaliada */ }
    }
    return escolhida
}
export function jogarTurnoIA(estado, aleatorio = Math.random, regras = {}) {
    let proximo = estado
    if (proximo.vez !== 'ia' || proximo.fase !== 'jogo') return proximo
    const dificuldade = proximo.dificuldade ?? 'dificil'
    if (proximo.ia.climaTrocaPendente) {
        const piores = valorCartasNaMaoIA(proximo, regras).slice(0, 2)
        const ids = piores.length === 2 && piores.every(c => c.valor < 2) ? piores.map(c => c.copia.idDaCopia) : []
        proximo = resolverTrocaClima(proximo, 'ia', ids)
    }
    if (proximo.ia.ofertaDesafios.length) {
        if (dificuldade === 'facil') proximo = escolherDesafio(proximo, 'ia', proximo.ia.ofertaDesafios[0].id)
        else proximo = escolherObjetivoIA(proximo, regras)
    }
    if (dificuldade === 'dificil' || dificuldade === 'divindade') proximo = ajustarPosicoesIA(proximo)
    let compras = 0
    for (let passo = 0; passo < 16 && proximo.ia.acoes > 0; passo++) {
        const p = proximo.ia
        const melhor = jogadaDaDificuldade(proximo, regras, aleatorio)
        const reservas = valorCartasNaMaoIA(proximo, regras)
        const piores = reservas.slice(0, 2)
        if (dificuldade !== 'facil' && !p.trocaUsada && cartasNoBaralho(proximo, 'ia') && piores.length === 2 && piores.every(c => c.valor < (dificuldade === 'medio' ? 0 : 1.5))) {
            proximo = trocarCartas(proximo, 'ia', piores.map(c => c.copia.idDaCopia))
            continue
        }
        const custoMelhor = melhor?.tipo === 'colocar' ? p.mao.find(c => c.idDaCopia === melhor.id).carta.custo : 0
        // Reserva energia para a melhor colocação e limita compras especulativas.
        if (compras < (dificuldade === 'facil' || dificuldade === 'medio' ? 1 : 2) && p.mao.length < (dificuldade === 'facil' ? 2 : dificuldade === 'medio' ? 4 : 5) && p.energia > 1 && cartasNoBaralho(proximo, 'ia') &&
            (!(melhor?.valor > .1) || p.energia >= custoMelhor + 2)) {
            proximo = comprarCarta(proximo, 'ia'); compras++
            continue
        }
        if (melhor?.valor > .1) {
            if (melhor.tipo === 'alimentar') proximo = alimentarPredador(proximo, 'ia', melhor.predador, melhor.id, regras)
            else {
                if (melhor.remover) proximo = removerCarta(proximo, 'ia', melhor.remover)
                proximo = colocarCarta(proximo, 'ia', melhor.id, melhor.posicao, aleatorio, regras)
                if (proximo.ia.ofertaHabitat.length) {
                    const oferta = proximo.ia.ofertaHabitat
                    const paraAvaliar = projecaoIA(proximo)
                    paraAvaliar.ia.ofertaHabitat = []
                    paraAvaliar.ia.mao = oferta
                    paraAvaliar.ia.acoes = 1
                    const escolhida = valorCartasNaMaoIA(paraAvaliar, regras).at(-1).copia
                    proximo = escolherCartaHabitat(proximo, 'ia', escolhida.idDaCopia)
                }
            }
            if (dificuldade === 'dificil' || dificuldade === 'divindade') proximo = ajustarPosicoesIA(proximo)
            continue
        }
        // Converte uma carta sem uso em energia; preserva cartas úteis para o próximo turno.
        if (p.energia < 5 && piores.length && piores[0].valor <= 0 && estado.rodada < 12) {
            proximo = descartarDaMao(proximo, 'ia', piores[0].copia.idDaCopia)
        }
        break
    }
    return passarTurno(proximo, 'ia', aleatorio, regras, false)
}
