export const IDS_CARTAS_COM_COLOCACAO_BONUS = ['calango', 'macambira', 'piau', 'cancao', 'junco', 'pau-ferro', 'capim-de-raiz'] as const

const cartasComColocacaoBonus = new Set<string>(IDS_CARTAS_COM_COLOCACAO_BONUS)

export function cartaHabilitaColocacaoBonus(idCarta: string): boolean {
    return cartasComColocacaoBonus.has(idCarta)
}

export function custoColocacaoCarta(custoNormal: number, _bonusAtivo = false): number {
    return custoNormal
}
