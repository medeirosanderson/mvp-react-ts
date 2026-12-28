export function xpPorNovosMarcos(progressoFamilias) {
    return progressoFamilias.reduce((total, { conquistadosAntes, conquistadosAgora }) =>
        total + Math.max(0, conquistadosAgora - conquistadosAntes) * 20, 0)
}

export function fecharAvisoDaFila(avisos) {
    return avisos.slice(1)
}
