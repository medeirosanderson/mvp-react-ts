export function comboEnergiaMarmeleiroJuremaAtivo(idsVegetacao: readonly string[]): boolean {
    return idsVegetacao.includes('marmeleiro-preto') && idsVegetacao.includes('jurema-preta')
}
