import { cartasCaatinga } from './cartasCaatinga.ts'
import { regrasPredacao } from './regrasPredacao.ts'
import { CARTAS_BARALHOS_INICIAIS_SOLO, type CartasPresetSolo } from './baralhosSolo.ts'

export const QUANTIDADES_BARALHO_INICIAL = {
    vegetacoes: 8,
    predadores: 1,
    animais: 21,
} as const

export type RascunhoBaralhoInicial = {
    vegetacoes: CartasPresetSolo
    predador: string | null
    animais: CartasPresetSolo
}

export const rascunhoBaralhoVazio = (): RascunhoBaralhoInicial => ({ vegetacoes: {}, predador: null, animais: {} })

export const idsCartasPermitidasBaralhoInicial = new Set(
    Object.values(CARTAS_BARALHOS_INICIAIS_SOLO).flatMap(cartas => Object.keys(cartas)),
)
const cartasPermitidas = cartasCaatinga.filter(carta => idsCartasPermitidasBaralhoInicial.has(carta.id))
const vegetacoes = cartasPermitidas.filter(carta => carta.tipo === 'Vegetação')
const predadores = cartasPermitidas.filter(carta => carta.tipo === 'Animal' && Boolean(regrasPredacao[carta.id]))
const animaisSemPredacao = cartasPermitidas.filter(carta => carta.tipo === 'Animal' && !regrasPredacao[carta.id])

export const cartasVegetacaoInicial = vegetacoes
export const cartasPredadorasIniciais = predadores
export const cartasAnimaisIniciais = animaisSemPredacao

export function contarCopias(cartas: CartasPresetSolo) {
    return Object.values(cartas).reduce((soma, quantidade) => soma + quantidade, 0)
}

export function cartasDoRascunhoInicial(rascunho: RascunhoBaralhoInicial): CartasPresetSolo {
    return {
        ...rascunho.vegetacoes,
        ...(rascunho.predador ? { [rascunho.predador]: 1 } : {}),
        ...rascunho.animais,
    }
}

export function validarRascunhoBaralhoInicial(rascunho: RascunhoBaralhoInicial): string | null {
    if (contarCopias(rascunho.vegetacoes) !== QUANTIDADES_BARALHO_INICIAL.vegetacoes) return 'Escolha exatamente 8 cartas de vegetação.'
    if (!rascunho.predador) return 'Escolha exatamente 1 predador.'
    if (contarCopias(rascunho.animais) !== QUANTIDADES_BARALHO_INICIAL.animais) return 'Escolha exatamente 21 outros animais.'
    for (const grupo of [rascunho.vegetacoes, rascunho.animais]) {
        if (Object.values(grupo).some(quantidade => quantidade < 0 || quantidade > 2)) return 'Cada espécie pode ter no máximo duas cópias.'
    }
    if (!predadores.some(carta => carta.id === rascunho.predador)) return 'O predador escolhido não está disponível.'
    if (Object.keys(rascunho.vegetacoes).some(id => !vegetacoes.some(carta => carta.id === id))) return 'A seleção de vegetações contém uma carta inválida.'
    if (Object.keys(rascunho.animais).some(id => !animaisSemPredacao.some(carta => carta.id === id))) return 'A seleção de animais contém um predador ou uma carta inválida.'
    return null
}

function embaralhar<T>(itens: T[], aleatorio: () => number) {
    const resultado = [...itens]
    for (let indice = resultado.length - 1; indice > 0; indice--) {
        const outro = Math.floor(aleatorio() * (indice + 1))
        ;[resultado[indice], resultado[outro]] = [resultado[outro], resultado[indice]]
    }
    return resultado
}

function sortearCopias(ids: string[], quantidade: number, aleatorio: () => number): CartasPresetSolo {
    const fichas = embaralhar(ids.flatMap(id => [id, id]), aleatorio).slice(0, quantidade)
    return fichas.reduce<CartasPresetSolo>((resultado, id) => {
        resultado[id] = (resultado[id] ?? 0) + 1
        return resultado
    }, {})
}

export function sortearBaralhoInicial(aleatorio: () => number = Math.random): RascunhoBaralhoInicial {
    return {
        vegetacoes: sortearVegetacoesIniciais(aleatorio),
        predador: sortearPredadorInicial(aleatorio),
        animais: sortearAnimaisIniciais(aleatorio),
    }
}

export function sortearVegetacoesIniciais(aleatorio: () => number = Math.random): CartasPresetSolo {
    return sortearCopias(vegetacoes.map(carta => carta.id), QUANTIDADES_BARALHO_INICIAL.vegetacoes, aleatorio)
}

export function sortearPredadorInicial(aleatorio: () => number = Math.random): string {
    return embaralhar(predadores.map(carta => carta.id), aleatorio)[0]
}

export function sortearAnimaisIniciais(aleatorio: () => number = Math.random): CartasPresetSolo {
    return sortearCopias(animaisSemPredacao.map(carta => carta.id), QUANTIDADES_BARALHO_INICIAL.animais, aleatorio)
}
