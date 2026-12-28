export function alternarCartaDaEscolha(selecionadas: string[], idDaCopia: string, limite: number): string[] {
    if (selecionadas.includes(idDaCopia)) return selecionadas.filter((id) => id !== idDaCopia)
    return selecionadas.length < limite ? [...selecionadas, idDaCopia] : selecionadas
}
