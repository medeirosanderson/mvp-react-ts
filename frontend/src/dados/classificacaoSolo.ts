export type NivelSolo = { minimo: number; nome: string }

export const NIVEIS_SOLO: readonly NivelSolo[] = [
    { minimo: 20, nome: 'Aprendiz de Campo' },
    { minimo: 40, nome: 'Observador da Natureza' },
    { minimo: 60, nome: 'Pesquisador de Ecossistemas' },
    { minimo: 80, nome: 'Especialista em Biodiversidade' },
    { minimo: 100, nome: 'Mestre dos Biomas' },
]

export function classificarPontuacaoSolo(pontos: number): NivelSolo | null {
    for (let indice = NIVEIS_SOLO.length - 1; indice >= 0; indice--) {
        if (pontos >= NIVEIS_SOLO[indice].minimo) return NIVEIS_SOLO[indice]
    }
    return null
}
