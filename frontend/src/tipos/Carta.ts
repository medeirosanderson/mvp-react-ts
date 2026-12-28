export type TipoCarta = 'Animal' | 'Vegetação'

export type HabitatCarta =
    | 'Água'
    | 'Arbustos'
    | 'Árvores'
    | 'Campo aberto'
    | 'Rocha'

export type ClimaCarta = 'Seca' | 'Chuva' | 'Calor' | 'Frio'

export type Carta = {
    id: string
    nome: string
    tipo: TipoCarta
    biomaNatural: string
    habitats: HabitatCarta[]
    habitatPrincipal: HabitatCarta | null
    climas: ClimaCarta[]
    custo: number
    pontosBase: number
    copiasNoBaralho: number
    tamanhoMedioCm: number
    efeito: string | null
    marcadores: string[]
}

export type CartaDoBaralho = {
    idDaCopia: string
    carta: Carta
}

export type CartaEmCampo = {
    idCarta: string
    carta: Carta
    idsDasCopias: string[]
    pontosBase: number
    bonusPontos: number
    alimentacaoUsada: boolean
    pontosRegistradosNoBloco: number
    alimentacoes: number
    posicao: number
}

export type VisaoPreparacaoJogador = {
    numeroJogador: number
    maoInicial: CartaDoBaralho[]
    fileira: CartaDoBaralho[]
}

export type ProgressoSerra = {
    observacoesConcluidas: number
    turnosObservacao: number
    rodadasContidas: number
    faseIncendio: 'INATIVO' | 'AVISO' | 'FOGO'
    /** Campo sorteado para a próxima ignição ou propagação. */
    campoAviso: number | null
    focos: number[]
    turnoProximoEvento: number
    venceu: boolean
    falhou: boolean
    motivo: string
    turnoMinimoParaConcluirCacadas?: number | null
    armazenamentosEnergia?: number
}

export type EstadoJogoSolo = {
    progressoSerra?: ProgressoSerra | null
    idPartida: number
    mao: CartaDoBaralho[]
    baralhoRestante: CartaDoBaralho[]
    descarte: CartaDoBaralho[]
    vegetacaoEmCampo: CartaEmCampo[]
    animaisEmCampo: CartaEmCampo[]
    energia: number
    pontuacaoGeral: number
    pontuacaoParcial: number
    blocoAtual: number
    turnoNoBloco: number
    limiteTurnosBlocoSolo?: number
    desafiosSolo?: DesafiosSoloVisao | null
    acaoPrincipalRealizada: boolean
    jogoConcluido: boolean
    eventoClimaticoAtual: string
    eventosClimaticosRestantes: string[]
    cartasTrocaClimaticaPendente: number
    energiaPendente: number
    camposVegetacaoAfetados: number[]
    camposAnimaisAfetados: number[]
    movimentoDoTurno: boolean
    trocaManualUsadaNoTurno?: boolean
    habitatsColocacaoBonus?: string[]
    habitatEscolhaPendente?: string | null
    cartasOfertaHabitat?: CartaDoBaralho[]
}

export type CartaObjetivoSolo = {
    id: string
    titulo: string
    descricao: string
    valor: number
    meta: number
}

export type DesafiosSoloVisao = {
    oferta: CartaObjetivoSolo[]
    escolhido: CartaObjetivoSolo | null
    progresso: number
    cumprido: boolean
    resultados: { bloco: number; carta: CartaObjetivoSolo; progresso: number; cumprido: boolean; ajuste: number }[]
}
