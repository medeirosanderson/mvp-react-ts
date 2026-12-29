export function observarAtualizacoes(registro, documento) {
    let encerrado = false
    let verificando = false

    const verificar = async () => {
        if (encerrado || verificando || documento.visibilityState === 'hidden') return
        verificando = true
        try {
            await registro.update()
        } catch {
            // Uma falha de rede não deve interromper o jogo nem a checagem seguinte.
        } finally {
            verificando = false
        }
    }

    const aoVoltar = () => { void verificar() }
    documento.addEventListener('visibilitychange', aoVoltar)
    void verificar()

    return () => {
        encerrado = true
        documento.removeEventListener('visibilitychange', aoVoltar)
    }
}
