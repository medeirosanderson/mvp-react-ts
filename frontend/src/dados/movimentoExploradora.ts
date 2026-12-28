const rumos = ['leste', 'sudeste', 'sul', 'sudoeste', 'oeste', 'noroeste', 'norte', 'nordeste'] as const
export type RumoExploradora = typeof rumos[number]

const arco = Math.PI / 4
const tolerancia = Math.PI / 40
export const folhaExploradora = { larguraQuadro: 96, alturaQuadro: 112, colunas: 4, linhas: 5 }

export function rumoExploradora(dx: number, dy: number, anterior: RumoExploradora): RumoExploradora {
    if (Math.hypot(dx, dy) <= .001) return anterior
    const angulo = Math.atan2(dy, dx)
    const diferenca = angulo - rumos.indexOf(anterior) * arco
    // Uma pequena margem evita oscilar entre duas poses ao raspar uma quina.
    if (Math.abs(Math.atan2(Math.sin(diferenca), Math.cos(diferenca))) <= arco / 2 + tolerancia) return anterior
    return rumos[(Math.round(angulo / arco) + rumos.length) % rumos.length]
}

const poses: Record<RumoExploradora, { linha: number; espelhar: boolean }> = {
    sul: { linha: 0, espelhar: false },
    norte: { linha: 1, espelhar: false },
    leste: { linha: 2, espelhar: false },
    oeste: { linha: 2, espelhar: true },
    sudeste: { linha: 3, espelhar: false },
    sudoeste: { linha: 3, espelhar: true },
    nordeste: { linha: 4, espelhar: false },
    noroeste: { linha: 4, espelhar: true },
}

export function desenhoExploradora(rumo: RumoExploradora, fase: number) {
    const pose = poses[rumo]
    return { quadro: pose.linha * folhaExploradora.colunas + fase, espelhar: pose.espelhar }
}
