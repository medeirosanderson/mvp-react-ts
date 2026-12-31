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
            const escolhido = dataLocal > dataRemota ? perfil : remoto
            const carreiraLocal = perfil?.carreiraSolo
            const carreiraRemota = remoto?.carreiraSolo
            const dataCarreiraLocal = Number(carreiraLocal?.atualizadoEm) || 0
            const dataCarreiraRemota = Number(carreiraRemota?.atualizadoEm) || 0
            const carreira = carreiraLocal && carreiraRemota
                ? dataCarreiraLocal === dataCarreiraRemota ? escolhido?.carreiraSolo
                    : dataCarreiraLocal > dataCarreiraRemota ? carreiraLocal : carreiraRemota
                : carreiraLocal ?? carreiraRemota
            resultado[indice] = carreira ? { ...escolhido, carreiraSolo: carreira } : escolhido
            continue
        }
        resultado.push(perfil)
    }
    return resultado
}

export function anexarCarreiraSoloLocal(perfil, carreiraLocal) {
    if (!perfil || !carreiraLocal) return perfil
    const carreiraConta = perfil.carreiraSolo
    const dataLocal = Number(carreiraLocal.atualizadoEm) || Number(perfil.atualizadoEm) || 0
    const dataConta = Number(carreiraConta?.atualizadoEm) || 0
    if (carreiraConta && dataLocal <= dataConta) return perfil
    const carreira = Number.isFinite(carreiraLocal.atualizadoEm)
        ? carreiraLocal : { ...carreiraLocal, atualizadoEm: dataLocal || undefined }
    return { ...perfil, carreiraSolo: carreira }
}

function normalizarNome(nome) {
    return typeof nome === 'string' ? nome.trim().toLocaleLowerCase('pt-BR') : ''
}
