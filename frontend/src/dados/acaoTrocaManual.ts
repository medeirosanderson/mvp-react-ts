export function acaoTrocaManual(ativa: boolean, cartasSelecionadas: number): 'iniciar' | 'cancelar' | 'confirmar' {
    if (!ativa) return 'iniciar'
    return cartasSelecionadas === 2 ? 'confirmar' : 'cancelar'
}
