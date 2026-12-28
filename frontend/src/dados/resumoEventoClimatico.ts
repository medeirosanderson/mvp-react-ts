import type { EstadoJogoSolo } from '../tipos/Carta'

export const efeitosEventos: Record<string, string> = {
    SECA_FORTE: 'Afeta 1 campo de vegetação e 2 de animais. Cartas com afinidade Seca recebem +2 pontos na vegetação ou +1 nos animais. Cartas com afinidade Chuva perdem 1 ponto.',
    TEMPO_SECO: 'Afeta 1 campo de animal. Se um predador estiver nesse campo, concede +2 pontos à pontuação geral no fechamento do bloco.',
    TEMPORAL: 'Afeta 1 campo de vegetação e 2 de animais. Cartas com afinidade Chuva recebem +2 pontos na vegetação ou +1 nos animais. Cartas com afinidade Seca ou Calor perdem 1 ponto.',
    CHEIA: 'Afeta 2 campos de vegetação e 2 de animais. Cartas com afinidade Chuva recebem +1 ponto; cartas com afinidade Seca ou Calor perdem 1 ponto.',
    CALOR_ESCALDANTE: 'Afeta 2 campos de vegetação e 2 de animais. Cartas com afinidade Calor recebem +1 ponto; cartas com afinidade Chuva perdem 1 ponto.',
    PRIMEIRAS_CHUVAS: 'Afeta 1 campo de vegetação e 1 de animal. Cada carta afetada com afinidade Chuva recebe +2 pontos.',
    CHUVA_FORA_DE_EPOCA: 'Afeta 1 campo de vegetação. Uma planta Frutífera nesse campo recebe +2 pontos. No início, cada jogador recebe até duas cartas; com a mão cheia pode trocar duas ou recusar a troca.',
    VENTO_FORTE: 'Afeta 1 campo de vegetação e 1 de animal. Cada carta afetada com afinidade Seca recebe +2 pontos.',
    CALOR: 'Afeta 1 campo de vegetação e 1 de animal. Cartas com afinidade Calor recebem +2 pontos; cartas com afinidade Chuva perdem 1 ponto.',
}

function quantidadeEspacos(quantidade: number, singular: string, plural: string): string {
    return `${quantidade} ${quantidade === 1 ? singular : plural}`
}

export function resumoCamposAfetados(estado: Pick<EstadoJogoSolo, 'camposVegetacaoAfetados' | 'camposAnimaisAfetados'>): string {
    const vegetacao = estado.camposVegetacaoAfetados?.length ?? 0
    const animais = estado.camposAnimaisAfetados?.length ?? 0
    const total = vegetacao + animais
    if (total === 0) return 'Nenhum espaço do ecossistema é afetado por este clima.'

    const detalhes: string[] = []
    if (vegetacao > 0) detalhes.push(`${vegetacao} de vegetação`)
    if (animais > 0) detalhes.push(`${animais} de animais`)
    return `${quantidadeEspacos(total, 'slot afetado', 'slots afetados')}: ${detalhes.join(' e ')}.`
}
