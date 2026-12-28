export function energiaRodapeCarta(propria: number, compartilhada: number) {
    const total = Math.max(0, propria) + Math.max(0, compartilhada)
    const texto = total > 0 ? `+${total}` : '—'
    const descricao = total > 0
        ? `+${total} de energia por turno no total (${propria} da carta e ${compartilhada} da sinergia compartilhada).`
        : 'Sem efeito de energia por turno.'

    return { total, texto, descricao }
}
