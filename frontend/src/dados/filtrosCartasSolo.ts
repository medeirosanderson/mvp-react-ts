import type { Carta } from '../tipos/Carta'
import { raridadeConservacaoCarta } from './raridadeConservacao.ts'
import { regrasPredacao } from './regrasPredacao.ts'

export type SelecoesFiltroCartasSolo = {
    tipos: string[]
    habitats: string[]
    climas: string[]
    caracteristicas: string[]
}

function correspondeAAlguma(selecionados: string[], valoresCarta: string[]): boolean {
    return selecionados.length === 0 || selecionados.some(valor => valoresCarta.includes(valor))
}

export function cartaCorrespondeFiltrosSolo(carta: Carta | undefined, nome: string, selecoes: SelecoesFiltroCartasSolo, busca: string): boolean {
    if (!nome.toLocaleLowerCase('pt-BR').includes(busca.trim().toLocaleLowerCase('pt-BR'))) return false
    if (!carta) return selecoes.tipos.length === 0 && selecoes.habitats.length === 0 && selecoes.climas.length === 0 && selecoes.caracteristicas.length === 0

    const caracteristicasCarta: string[] = []
    if (regrasPredacao[carta.id]) caracteristicasCarta.push('Predadores')
    if (carta.marcadores.includes('Aproveitador')) caracteristicasCarta.push('Oportunistas')
    if (raridadeConservacaoCarta(carta.id)) caracteristicasCarta.push('Ameaçadas ou extintas')
    if (carta.marcadores.includes('Frutífera')) caracteristicasCarta.push('Frutíferas')

    return correspondeAAlguma(selecoes.tipos, [carta.tipo])
        && correspondeAAlguma(selecoes.habitats, carta.habitats)
        && correspondeAAlguma(selecoes.climas, carta.climas)
        && correspondeAAlguma(selecoes.caracteristicas, caracteristicasCarta)
}

