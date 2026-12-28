import type { Carta } from '../tipos/Carta'

export const DESCRICAO_ACAO_EXTRA = 'Ao entrar, concede +1 ação neste turno e renova a troca 2 por 1. Permite jogar em qualquer habitat pelo custo normal.'

export function descricaoAlimentacaoFrutos(carta: Pick<Carta, 'marcadores' | 'habitatPrincipal'>): string | null {
    if (!carta.marcadores.includes('Consumidor de frutos')) return null
    return `Ganha +1 ponto por planta Frutífera do mesmo habitat (${carta.habitatPrincipal ?? 'habitat principal'}). Se os dois campos forem afetados pelo clima, cada carta ganha mais +1 ponto.`
}
