import type { CampanhaHistoria } from '../tipos/CampanhaHistoria'
import { cartasPesquisaveisDesdeInicio } from './catalogoLojaHistoria.ts'

export const cartasIniciaisHistoria: Record<string, number> = {
    mandacaru: 2,
    juazeiro: 2,
    'capim-panasco': 1,
    'jurema-preta': 1,
    'marmeleiro-preto': 1,
    macambira: 1,
    prea: 2,
    moco: 2,
    calango: 2,
    'sapo-cururu': 1,
    'galo-da-campina': 1,
    cutia: 1,
    'periquito-da-caatinga': 1,
    cascavel: 1,
    caititu: 1,
    'morcego-beija-flor': 1,
    'abelha-jandaira': 1,
    'tatu-peba': 1,
    'tamandua-mirim': 1,
    cagado: 1,
    'coruja-buraqueira': 1,
    teiu: 1,
    capivara: 1,
    'asa-branca': 1,
    piau: 1,
    'curimata-pacu': 1,
    traira: 1,
    seriema: 1,
    suindara: 1,
    quati: 1,
}

export function criarNovaCampanhaHistoria(numeroEspaco: number | null = null): CampanhaHistoria {
    const copiaColecao = { ...cartasIniciaisHistoria }
    return {
        numeroEspaco,
        nome: '',
        salvoEm: null,
        pontosPesquisa: 0,
        missoesLiberadas: ['missao-1'],
        missoesConcluidas: [],
        recompensasConcedidas: [],
        cartasPesquisaveis: cartasPesquisaveisDesdeInicio.map((carta) => carta.id),
        cartasNaColecao: copiaColecao,
        cartasNoBaralho: { ...copiaColecao },
    }
}
