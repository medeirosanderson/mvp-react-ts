import type { CampanhaHistoria } from '../tipos/CampanhaHistoria'
import { cartasPesquisaveisDesdeInicio } from './catalogoLojaHistoria.ts'

export function normalizarProgressoCampanha(campanha: CampanhaHistoria): CampanhaHistoria {
    const substituicoesCartas: Record<string, string> = {
        'cardeal-do-nordeste': 'galo-da-campina',
        aroeira: 'capim-panasco',
        angico: 'mata-pasto',
        'pau-branco': 'capim-de-raiz',
        sabia: 'alfafinha-do-nordeste',
    }
    const migrarCartas = (cartas: Record<string, number>) => Object.entries(cartas).reduce<Record<string, number>>((resultado, [id, quantidade]) => {
        const destino = substituicoesCartas[id] ?? id
        resultado[destino] = (resultado[destino] ?? 0) + quantidade
        return resultado
    }, {})
    const liberadas = ['missao-1']
    const concluidas = new Set(campanha.missoesConcluidas ?? [])
    for (let numero = 1; numero < 9 && concluidas.has(`missao-${numero}`); numero++) {
        liberadas.push(`missao-${numero + 1}`)
    }
    if (concluidas.has('missao-9')) liberadas.push('missao-10', 'missao-11', 'missao-12')
    if (concluidas.has('missao-12')) liberadas.push('missao-15', 'missao-16')
    if (concluidas.has('missao-16')) liberadas.push('missao-13', 'missao-14')
    if (concluidas.has('missao-14')) liberadas.push('missao-17', 'missao-18', 'missao-19')
    return {
        ...campanha,
        missoesLiberadas: [...new Set(liberadas)],
        // Atualiza saves antigos com o catálogo inicial revisado, sem apagar
        // desbloqueios de missão ou cartas já pesquisadas.
        cartasPesquisaveis: [...new Set([
            ...cartasPesquisaveisDesdeInicio.map((carta) => carta.id),
            ...(campanha.cartasPesquisaveis ?? []).map((id) => substituicoesCartas[id] ?? id),
        ])],
        cartasNaColecao: migrarCartas(campanha.cartasNaColecao ?? {}),
        cartasNoBaralho: migrarCartas(campanha.cartasNoBaralho ?? {}),
    }
}
