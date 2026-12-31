const chaveCarreira = idPerfil => `biosdeck.carreiraSolo.v1:${idPerfil}`

export function lerCarreiraSoloLocal(idPerfil) {
    try {
        const valor = localStorage.getItem(chaveCarreira(idPerfil))
        return valor === null ? null : JSON.parse(valor)
    } catch { return null }
}

export function gravarCarreiraSoloLocal(idPerfil, carreira) {
    localStorage.setItem(chaveCarreira(idPerfil), JSON.stringify(carreira))
}
