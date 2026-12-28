export function xpParaAlcancarNivel(nivel) {
    if (nivel <= 1) return 0
    let total = 0
    for (let proximo = 2; proximo <= Math.min(nivel, 20); proximo += 1) {
        const xpDoNivel = proximo <= 10
            ? 600 + (proximo - 2) * 150
            : 1800 + (proximo - 10) * 200
        total += xpDoNivel
    }
    return total
}

export function nivelAtualSolo(xp) {
    let nivel = 1
    for (let proximo = 2; proximo <= 20; proximo += 1) {
        if (xp < xpParaAlcancarNivel(proximo)) break
        nivel = proximo
    }
    return nivel
}

export function progressoNivelSolo(xp) {
    const nivel = nivelAtualSolo(xp)
    const inicio = xpParaAlcancarNivel(nivel)
    const proximo = nivel < 20 ? xpParaAlcancarNivel(nivel + 1) : null
    return {
        nivel,
        inicio,
        proximo,
        atual: proximo === null ? 0 : Math.max(0, Math.min(xp - inicio, proximo - inicio)),
        necessario: proximo === null ? 0 : proximo - inicio,
        percentual: proximo === null ? 100 : Math.max(0, Math.min(100, (xp - inicio) / (proximo - inicio) * 100)),
    }
}

export function niveisAlcancadosSolo(xpAntes, xpDepois) {
    const niveis = []
    for (let nivel = 2; nivel <= 20; nivel += 1) {
        const marco = xpParaAlcancarNivel(nivel)
        if (xpAntes < marco && xpDepois >= marco) niveis.push({ nivel, xpTotal: marco })
    }
    return niveis
}

export function xpBaseDaPartidaSolo(pontuacao) {
    return Math.floor(Math.max(0, pontuacao) / 10) * 5
}

export function moedasBaseDaPartidaSolo(pontuacao) {
    return Math.floor(Math.max(0, pontuacao) / 5) * 2
}
