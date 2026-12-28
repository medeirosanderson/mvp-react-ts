import { cartasCaatinga } from './cartasCaatinga.ts'
import { cartasRecompensaHistoria, cartasRecompensaMultiplaHistoria } from './apresentacaoMissoesHistoria.ts'
import type { CampanhaHistoria } from '../tipos/CampanhaHistoria'
import type { Carta, HabitatCarta } from '../tipos/Carta'

// Fauna ameaçada que não entra no catálogo inicial da loja; poderá ser incluída
// numa etapa futura, mantendo a aquisição por desbloqueio de missão separada.
export const idsFaunaReservadaParaEtapaFutura = new Set([
    'ararinha-azul',
    'guigo-da-caatinga',
    'soldadinho-do-araripe',
    'tatu-bola',
])

const idsRecompensaDeMissao = new Set([
    ...Object.values(cartasRecompensaHistoria),
    ...Object.values(cartasRecompensaMultiplaHistoria).flat(),
])

export const cartasPesquisaveisDesdeInicio = cartasCaatinga.filter(
    (carta) => !idsRecompensaDeMissao.has(carta.id) && !idsFaunaReservadaParaEtapaFutura.has(carta.id),
)

export function custoPesquisaCarta(custoEnergia: number) {
    return custoEnergia * 2 * 10
}

export function correspondeHabitatPrincipal(carta: Carta, filtro: HabitatCarta | 'Todos') {
    return filtro === 'Todos' || carta.habitatPrincipal === filtro
}

export function pesquisarCopiaDeCarta(campanha: CampanhaHistoria, idCarta: string, quantidade: number): CampanhaHistoria {
    const carta = cartasCaatinga.find((item) => item.id === idCarta)
    if (!carta || !campanha.cartasPesquisaveis.includes(idCarta)) throw new Error('Esta carta ainda não está disponível para pesquisa.')
    if (!Number.isInteger(quantidade) || quantidade < 1) throw new Error('Escolha pelo menos uma cópia.')
    const custoTotal = custoPesquisaCarta(carta.custo) * quantidade
    if (custoTotal > campanha.pontosPesquisa) throw new Error('Você não tem Pontos de Pesquisa suficientes.')
    return {
        ...campanha,
        pontosPesquisa: campanha.pontosPesquisa - custoTotal,
        cartasNaColecao: {
            ...campanha.cartasNaColecao,
            [idCarta]: (campanha.cartasNaColecao[idCarta] ?? 0) + quantidade,
        },
    }
}
