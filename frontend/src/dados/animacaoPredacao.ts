export const PREDADORES_COM_ARTE = [
    'pacama', 'onca-parda', 'cascavel', 'cobra-coral', 'lontra-neotropical', 'traira',
    'gato-mourisco', 'jaguatirica', 'carcara', 'jiboia-da-caatinga', 'seriema',
    'gaviao-caboclo', 'suindara', 'coruja-buraqueira', 'mao-pelada', 'furao',
    'jararaca', 'cobra-preta',
] as const
export const DURACAO_EFEITO_PREDACAO = 1500

/** Mantém a mensagem fora da tela até a sequência visual terminar. */
export async function apresentarPredacaoAntesDoBonus(
    idPredador: string,
    mostrarEfeito: (id: string | null) => void,
    publicarBonus: () => void,
    esperar: (ms: number) => Promise<void>,
    movimentoReduzido = false,
) {
    if (!movimentoReduzido && PREDADORES_COM_ARTE.some(id => id === idPredador)) {
        mostrarEfeito(idPredador)
        try { await esperar(DURACAO_EFEITO_PREDACAO) }
        finally { mostrarEfeito(null) }
    }
    publicarBonus()
}
