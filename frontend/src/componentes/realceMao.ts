export type RealceMao = 'habitat' | 'clima' | 'ambos'

export function realceMao(id: string, campo: (string | null)[], afetados: number[] | undefined, favoravel: boolean, habitatCompartilhado: boolean): RealceMao | undefined {
    // Cópias se fundem na posição da espécie, mesmo quando há outros espaços livres.
    const existente = campo.indexOf(id)
    if (existente < 0 && !campo.includes(null)) return
    const aproveitaClima = favoravel && afetados?.some(posicao =>
        existente >= 0 ? posicao === existente : campo[posicao] === null
    )
    const ampliaHabitat = existente < 0 && habitatCompartilhado
    if (aproveitaClima) return ampliaHabitat ? 'ambos' : 'clima'
    return ampliaHabitat ? 'habitat' : undefined
}
