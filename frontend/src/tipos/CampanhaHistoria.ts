export type CampanhaHistoria = {
    numeroEspaco: number | null
    nome: string
    salvoEm: string | null
    pontosPesquisa: number
    missoesLiberadas: string[]
    missoesConcluidas: string[]
    recompensasConcedidas: string[]
    cartasPesquisaveis: string[]
    cartasNaColecao: Record<string, number>
    cartasNoBaralho: Record<string, number>
}

export type CampanhaSlotHistoria = {
    numeroEspaco: number
    ocupado: boolean
    nome: string | null
    ultimaMissaoConcluida: string | null
    salvoEm: string | null
    pontosPesquisa: number
}

export type ConfiguracaoPartidaHistoria = {
    idMissao: string
    personagemId: string
    clima: string
    limiteTurnos: number
    personagemNome: string
    personagemFuncao: string
}
