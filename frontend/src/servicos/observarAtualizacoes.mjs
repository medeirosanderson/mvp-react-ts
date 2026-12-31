export function observarAtualizacoes(registro, documento, aoDisponibilizar = () => {}) {
    let encerrado = false
    let verificando = false
    let workerAcionado
    const janela = documento.defaultView
    const serviceWorker = janela?.navigator?.serviceWorker

    const ativarSeDisponivel = () => {
        const aguardando = registro.waiting
        if (encerrado || !aguardando || !serviceWorker?.controller || aguardando === workerAcionado) return
        workerAcionado = aguardando
        aoDisponibilizar(aguardando)
        // O worker novo já sabe pular a espera no install. A mensagem cobre
        // instalações antigas que ainda dependem do comando do cliente.
        aguardando.postMessage?.('ATIVAR_ATUALIZACAO')
    }

    const aoEncontrarAtualizacao = () => {
        const instalando = registro.installing
        if (!instalando) return
        const aoMudarEstado = () => {
            if (instalando.state === 'installed') ativarSeDisponivel()
            if (instalando.state === 'installed' || instalando.state === 'redundant') {
                instalando.removeEventListener?.('statechange', aoMudarEstado)
            }
        }
        instalando.addEventListener?.('statechange', aoMudarEstado)
        aoMudarEstado()
    }

    const verificar = async () => {
        if (encerrado || verificando) return
        verificando = true
        try {
            await registro.update()
            ativarSeDisponivel()
        } catch {
            // A próxima abertura fará uma nova tentativa se a rede falhar aqui.
        } finally {
            verificando = false
        }
    }

    registro.addEventListener?.('updatefound', aoEncontrarAtualizacao)
    ativarSeDisponivel()
    void verificar()

    return () => {
        encerrado = true
        registro.removeEventListener?.('updatefound', aoEncontrarAtualizacao)
    }
}
