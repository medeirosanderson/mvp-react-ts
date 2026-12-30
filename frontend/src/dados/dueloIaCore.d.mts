import type { Carta, CartaDoBaralho } from '../tipos/Carta'
export type PreparacaoDuelo = {
    baralhoJogador: CartaDoBaralho[]
    baralhoIA: CartaDoBaralho[]
    maoJogador: CartaDoBaralho[]
    maoIA: CartaDoBaralho[]
    ofertaJogador: CartaDoBaralho[]
    ofertaIA: CartaDoBaralho[]
}
export function embaralharCopias(cartas: Carta[], aleatorio?: () => number): CartaDoBaralho[]
export function criarPreparacaoDuelo(cartas: Carta[], aleatorio?: () => number): PreparacaoDuelo
export function escolherOferta(preparacao: PreparacaoDuelo, lado: 'jogador' | 'ia', idsEscolhidos: string[]): PreparacaoDuelo
export function escolherOfertaIA(preparacao: PreparacaoDuelo): PreparacaoDuelo
