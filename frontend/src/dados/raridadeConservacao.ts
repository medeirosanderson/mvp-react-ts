export type CategoriaAmeacaConservacao = 'VU' | 'EN' | 'CR (PE)'

export type RaridadeConservacao = {
    sigla: 'VU' | 'EN' | 'CR'
    categoria: string
    detalhe?: string
}

const raridadesPorCarta: Record<string, RaridadeConservacao> = {
    pacama: { sigla: 'VU', categoria: 'Vulnerável' },
    'arara-azul-de-lear': { sigla: 'VU', categoria: 'Vulnerável' },
    'ararinha-azul': { sigla: 'CR', categoria: 'Criticamente em Perigo', detalhe: 'Possivelmente Extinta na Natureza' },
    'soldadinho-do-araripe': { sigla: 'EN', categoria: 'Em Perigo' },
    'periquito-cara-suja': { sigla: 'EN', categoria: 'Em Perigo' },
    jacucaca: { sigla: 'VU', categoria: 'Vulnerável' },
}

export function raridadeConservacaoCarta(idCarta: string): RaridadeConservacao | null {
    return raridadesPorCarta[idCarta] ?? null
}

export const idsCartasRaridadeConservacao = Object.freeze(Object.keys(raridadesPorCarta))
