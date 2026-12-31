export function mesclarPerfisConta(perfisLocais, perfisRemotos, limite = 5) {
    const locais = Array.isArray(perfisLocais) ? perfisLocais : []
    const remotos = Array.isArray(perfisRemotos) ? perfisRemotos : []
    const resultado = remotos.slice(0, limite)

    for (const perfil of locais) {
        if (resultado.length >= limite) break
        if (!perfil || typeof perfil.id !== 'string') continue
        const nome = normalizarNome(perfil.nome)
        if (!nome) continue
        const indice = resultado.findIndex(remoto => remoto?.id === perfil.id || normalizarNome(remoto?.nome) === nome)
        if (indice >= 0) {
            // Uma edição local feita offline vence uma cópia mais antiga; empates mantêm a cópia da conta.
            const remoto = resultado[indice]
            const dataLocal = Number(perfil.atualizadoEm) || 0
            const dataRemota = Number(remoto?.atualizadoEm) || 0
            if (dataLocal > dataRemota) resultado[indice] = perfil
            continue
        }
        resultado.push(perfil)
    }
    return resultado
}

function normalizarNome(nome) {
    return typeof nome === 'string' ? nome.trim().toLocaleLowerCase('pt-BR') : ''
}
