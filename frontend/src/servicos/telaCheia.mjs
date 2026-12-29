// Chamar somente em resposta a uma ação explícita do jogador.
export function precisaAcaoTelaCheia({ standalone, fullscreen, fullscreenElement, fullscreenEnabled }) {
    return standalone && !fullscreen && !fullscreenElement && fullscreenEnabled
}

export async function solicitarTelaCheia(documento) {
    if (documento.fullscreenElement) return true
    if (!documento.fullscreenEnabled || !documento.documentElement?.requestFullscreen) return false
    try {
        await documento.documentElement.requestFullscreen()
        return true
    } catch { return false }
}
