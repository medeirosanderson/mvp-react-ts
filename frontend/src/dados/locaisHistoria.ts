export type LocalHistoria = 'centro' | 'serra' | 'mata' | 'aberta'

const locaisPorMissao: Record<string, LocalHistoria> = {
    'missao-1': 'centro', 'missao-2': 'centro', 'missao-3': 'centro',
    'missao-4': 'centro', 'missao-5': 'centro',
    'missao-6': 'serra', 'missao-7': 'serra', 'missao-8': 'serra', 'missao-9': 'serra',
    'missao-10': 'mata', 'missao-11': 'mata', 'missao-12': 'mata', 'missao-13': 'mata', 'missao-14': 'mata',
    'missao-15': 'aberta', 'missao-16': 'aberta', 'missao-17': 'aberta', 'missao-18': 'aberta', 'missao-19': 'aberta',
}

export function localDaMissao(id: string): LocalHistoria {
    return locaisPorMissao[id] ?? 'centro'
}

export function missoesDoLocal<T extends { id: string }>(missoes: T[], local: LocalHistoria): T[] {
    return missoes.filter((missao) => localDaMissao(missao.id) === local)
}
