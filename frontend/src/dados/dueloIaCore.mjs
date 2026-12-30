/** Cada espécie do catálogo entra com duas cópias físicas distintas. */
export function embaralharCopias(cartas, aleatorio = Math.random) {
    const pilha = cartas.flatMap(carta => [1, 2].map(numero => ({ idDaCopia: `${carta.id}-${numero}`, carta })))
    for (let indice = pilha.length - 1; indice > 0; indice--) {
        const outro = Math.floor(aleatorio() * (indice + 1))
        ;[pilha[indice], pilha[outro]] = [pilha[outro], pilha[indice]]
    }
    return pilha
}

const IDS_PREDADORES = new Set(['pacama', 'onca-parda', 'cascavel', 'cobra-coral', 'lontra-neotropical', 'traira', 'gato-mourisco', 'jaguatirica', 'carcara', 'jiboia-da-caatinga', 'seriema', 'gaviao-caboclo', 'suindara', 'coruja-buraqueira', 'mao-pelada', 'furao', 'jararaca', 'cobra-preta'])
const IDS_PREDADORES_EXPULSAO = ['traira', 'cobra-preta', 'suindara', 'carcara', 'cascavel']

function embaralharLista(itens, aleatorio) {
    const resultado = [...itens]
    for (let indice = resultado.length - 1; indice > 0; indice--) {
        const outro = Math.floor(aleatorio() * (indice + 1))
        ;[resultado[indice], resultado[outro]] = [resultado[outro], resultado[indice]]
    }
    return resultado
}

function cartasFisicas(pares, simples) {
    return [...pares.flatMap(carta => [1, 2].map(numero => ({ idDaCopia: `${carta.id}-${numero}`, carta }))),
        ...simples.map(carta => ({ idDaCopia: `${carta.id}-1`, carta }))]
}

function criarBaralhosEquilibrados(cartas, aleatorio) {
    const vegetacoes = embaralharLista(cartas.filter(carta => carta.tipo === 'Vegetação'), aleatorio)
    const animais = embaralharLista(cartas.filter(carta => carta.tipo === 'Animal' && !IDS_PREDADORES.has(carta.id)), aleatorio)
    const predadores = cartas.filter(carta => IDS_PREDADORES.has(carta.id))
    const predadoresObrigatorios = IDS_PREDADORES_EXPULSAO.map(id => predadores.find(carta => carta.id === id)).filter(Boolean)
    const demaisPredadores = embaralharLista(predadores.filter(carta => !IDS_PREDADORES_EXPULSAO.includes(carta.id)), aleatorio)
    const predadoresEscolhidos = [...predadoresObrigatorios, ...demaisPredadores.slice(0, 12 - predadoresObrigatorios.length)]
    if (vegetacoes.length < 20 || animais.length < 34 || predadoresObrigatorios.length !== IDS_PREDADORES_EXPULSAO.length || predadoresEscolhidos.length < 12)
        throw new Error('O catálogo precisa ter 20 vegetações, 34 animais não predadores e 12 predadores distintos para formar os baralhos do duelo.')

    const plantasPar = vegetacoes.slice(0, 14), plantasSimples = vegetacoes.slice(14, 20)
    const animaisPar = animais.slice(0, 20), animaisSimples = animais.slice(20, 34)
    const dividir = (pares, simples, predadoresDoBaralho) => embaralharLista([
        ...cartasFisicas(pares, simples),
        ...predadoresDoBaralho.map(carta => ({ idDaCopia: `${carta.id}-1`, carta })),
    ], aleatorio)
    return [
        dividir([...plantasPar.slice(0, 7), ...animaisPar.slice(0, 10)], [...plantasSimples.slice(0, 3), ...animaisSimples.slice(0, 7)], predadoresEscolhidos.slice(0, 6)),
        dividir([...plantasPar.slice(7, 14), ...animaisPar.slice(10, 20)], [...plantasSimples.slice(3, 6), ...animaisSimples.slice(7, 14)], predadoresEscolhidos.slice(6, 12)),
    ]
}

export function criarPreparacaoDuelo(cartas, aleatorio = Math.random) {
    if (new Set(cartas.map(carta => carta.id)).size !== cartas.length)
        throw new Error('O catálogo do duelo precisa conter espécies distintas.')
    const [baralhoJogador, baralhoIA] = criarBaralhosEquilibrados(cartas, aleatorio)
    const maoJogador = baralhoJogador.splice(0, 2)
    const maoIA = baralhoIA.splice(0, 2)
    const ofertaJogador = baralhoJogador.splice(0, 5)
    const ofertaIA = baralhoIA.splice(0, 5)
    return { baralhoJogador, baralhoIA, maoJogador, maoIA, ofertaJogador, ofertaIA }
}

export function escolherOferta(preparacao, lado, idsEscolhidos) {
    if (!['jogador', 'ia'].includes(lado)) throw new Error('Lado desconhecido.')
    const chaveOferta = lado === 'jogador' ? 'ofertaJogador' : 'ofertaIA'
    const chaveMao = lado === 'jogador' ? 'maoJogador' : 'maoIA'
    const oferta = preparacao[chaveOferta]
    if (idsEscolhidos.length !== 3 || new Set(idsEscolhidos).size !== 3 ||
        !idsEscolhidos.every(id => oferta.some(copia => copia.idDaCopia === id)))
        throw new Error('Escolha três cartas distintas da oferta.')
    const escolhidas = oferta.filter(copia => idsEscolhidos.includes(copia.idDaCopia))
    const devolvidas = oferta.filter(copia => !idsEscolhidos.includes(copia.idDaCopia))
    const chaveBaralho = lado === 'jogador' ? 'baralhoJogador' : 'baralhoIA'
    return { ...preparacao, [chaveMao]: [...preparacao[chaveMao], ...escolhidas], [chaveOferta]: [], [chaveBaralho]: [...preparacao[chaveBaralho], ...devolvidas] }
}

export function escolherOfertaIA(preparacao) {
    const habitatMao = preparacao.maoIA.map(copia => copia.carta.habitatPrincipal)
    const ordenadas = [...preparacao.ofertaIA].sort((a, b) => {
        const valor = copia => copia.carta.pontosBase - copia.carta.custo * .4 +
            (habitatMao.includes(copia.carta.habitatPrincipal) ? 2 : 0) +
            (copia.carta.tipo === 'Vegetação' && !preparacao.maoIA.some(item => item.carta.tipo === 'Vegetação') ? 2 : 0)
        return valor(b) - valor(a)
    })
    return escolherOferta(preparacao, 'ia', ordenadas.slice(0, 3).map(copia => copia.idDaCopia))
}
