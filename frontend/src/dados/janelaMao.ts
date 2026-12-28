export const LIMITE_CARTAS_VISIVEIS = 6

export function limitarInicioMao(inicio: number, total: number, capacidade = LIMITE_CARTAS_VISIVEIS): number {
    return Math.max(0, Math.min(inicio, total - capacidade))
}

export function moverJanelaMao(inicio: number, total: number, direcao: -1 | 1, capacidade = LIMITE_CARTAS_VISIVEIS): number {
    return limitarInicioMao(limitarInicioMao(inicio, total, capacidade) + direcao * 2, total, capacidade)
}
