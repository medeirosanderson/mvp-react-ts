export const arteAtlasVale = '/hub/regiao-inicial/atlas-vale-do-sapoti-placa-menor.webp'
export const iconesAtlasVale = '/hub/regiao-inicial/icones-atlas.svg'

// Posicao da ponta de cada marcador, em porcentagem da ilustracao.
export const marcadoresAtlas = {
    centro: { x: 15.2, y: 41, cor: '#3d5325' },
    loja: { x: 38, y: 50, cor: '#783b2c' },
    serra: { x: 46.1, y: 22, cor: '#78501f' },
    aberta: { x: 37.7, y: 77, cor: '#78501f' },
    mata: { x: 89, y: 37.5, cor: '#344f2a' },
    rodoviaria: { x: 67.1, y: 60.5, cor: '#23515e' },
} as const satisfies Record<import('./mapaHub.ts').IdLocalHub, { x: number; y: number; cor: string }>
