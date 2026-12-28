/** Cada espécie do catálogo entra com duas cópias físicas distintas. */
export function embaralharCopias(cartas, aleatorio = Math.random) {
    const pilha = cartas.flatMap(carta => [1, 2].map(numero => ({ idDaCopia: `${carta.id}-${numero}`, carta })))
    for (let indice = pilha.length - 1; indice > 0; indice--) {
        const outro = Math.floor(aleatorio() * (indice + 1))
        ;[pilha[indice], pilha[outro]] = [pilha[outro], pilha[indice]]
    }
    return pilha
}

export function criarPreparacaoDuelo(cartas, aleatorio = Math.random) {
    if (cartas.length < 14 || new Set(cartas.map(carta => carta.id)).size !== cartas.length)
        throw new Error('O catálogo do duelo precisa conter espécies distintas suficientes.')
    const pilha = embaralharCopias(cartas, aleatorio)
    const maoJogador = pilha.splice(0, 2)
    const maoIA = pilha.splice(0, 2)
    const ofertaJogador = pilha.splice(0, 5)
    const ofertaIA = pilha.splice(0, 5)
    return { pilha, maoJogador, maoIA, ofertaJogador, ofertaIA }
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
    return { ...preparacao, [chaveMao]: [...preparacao[chaveMao], ...escolhidas], [chaveOferta]: [], pilha: [...preparacao.pilha, ...devolvidas] }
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
