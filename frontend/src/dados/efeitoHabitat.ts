export type EfeitoHabitatAtivo = {
    energiaPorTurno: number
    pontosPorCarta: number
    texto: string
    descricao: string
}

export function bonusEnergiaHabitat(quantidade: number): number {
    return quantidade >= 5 ? 2 : quantidade >= 2 ? 1 : 0
}

export function bonusPontosHabitat(quantidade: number): number {
    return quantidade >= 6 ? 2 : quantidade >= 4 ? 1 : 0
}

export function efeitoHabitatAtivo(quantidade: number, habitat: string | null | undefined): EfeitoHabitatAtivo | null {
    const energiaPorTurno = bonusEnergiaHabitat(quantidade)
    if (!habitat || energiaPorTurno === 0) return null

    const pontosPorCarta = bonusPontosHabitat(quantidade)
    const resumoPontos = pontosPorCarta > 0
        ? ` · +${pontosPorCarta} ${pontosPorCarta === 1 ? 'ponto' : 'pontos'} por carta`
        : ''
    const descricaoPontos = pontosPorCarta > 0
        ? ` e +${pontosPorCarta} ${pontosPorCarta === 1 ? 'ponto' : 'pontos'} por carta`
        : ''

    return {
        energiaPorTurno,
        pontosPorCarta,
        texto: `+${energiaPorTurno} energia/turno${resumoPontos}`,
        descricao: `${quantidade} cartas compartilham o habitat principal ${habitat}: o grupo concede +${energiaPorTurno} energia por turno no total${descricaoPontos}.`,
    }
}
