export function observarAtualizacoes(registro, documento, aoDisponibilizar = () => {}) {
    let encerrado = false
    let verificando = false

    const publicarSeDisponivel = () => {
        if (!encerrado && registro.waiting && documento.defaultView?.navigator?.serviceWorker?.controller) {
            aoDisponibilizar(registro.waiting)
        }
    }

    const aoEncontrarAtualizacao = () => {
        const instalando = registro.installing
        if (!instalando) return
        const aoMudarEstado = () => {
            if (instalando.state === 'installed') publicarSeDisponivel()
            if (instalando.state === 'installed' || instalando.state === 'redundant') {
                instalando.removeEventListener('statechange', aoMudarEstado)
            }
        }
        instalando.addEventListener?.('statechange', aoMudarEstado)
        aoMudarEstado()
    }

    const verificar = async () => {
        if (encerrado || verificando || documento.visibilityState === 'hidden') return
        verificando = true
        try {
            await registro.update()
            publicarSeDisponivel()
        } catch {
            // Uma falha de rede não deve interromper o jogo nem a checagem seguinte.
        } finally {
            verificando = false
        }
    }

    const aoVoltar = () => { void verificar() }
    registro.addEventListener?.('updatefound', aoEncontrarAtualizacao)
    documento.addEventListener('visibilitychange', aoVoltar)
    documento.defaultView?.addEventListener('focus', aoVoltar)
    const intervalo = globalThis.setInterval(aoVoltar, 60_000)
    publicarSeDisponivel()
    void verificar()

    return () => {
        encerrado = true
        globalThis.clearInterval(intervalo)
        registro.removeEventListener?.('updatefound', aoEncontrarAtualizacao)
        documento.removeEventListener('visibilitychange', aoVoltar)
        documento.defaultView?.removeEventListener('focus', aoVoltar)
    }
}
