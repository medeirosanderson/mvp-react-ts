// Marcos visuais antigos não mudam quando os requisitos de conquista são rebalanceados.
const MARCOS_VISUAIS_EMBLEMAS_SOLO = {
    'pontuacao-partida': [60, 100, 120, 140, 150],
    'predacao-partida': [3, 5, 7, 10, 15],
    'predacao-carreira': [3, 5, 10, 20, 40],
}

export function marcosVisuaisEmblemaSolo(familia, marcosProgresso = []) {
    return MARCOS_VISUAIS_EMBLEMAS_SOLO[familia] ?? marcosProgresso
}

export function marcoVisualEmblemaSolo(familia, etapa, marcosProgresso = []) {
    const marcos = marcosVisuaisEmblemaSolo(familia, marcosProgresso)
    return marcos[Math.max(0, etapa - 1)] ?? marcos[0] ?? 1
}
