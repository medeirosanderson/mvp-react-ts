import { cartasCaatinga } from './cartasCaatinga.ts'
import { idsCartasRaridadeConservacao, raridadeConservacaoCarta } from './raridadeConservacao.ts'
import type { EmblemaEventoSolo, PerfilSolo } from './perfisSolo'

export type EmblemaRaroSolo = {
    idCarta: string
    familia: string
    nome: string
    descricao: string
    origem: 'Loja Solo' | 'Evento'
    raridade: string
}

/** Registra uma recompensa especial de evento sem criar duplicatas no perfil. */
export function registrarEmblemaEventoSolo<T extends Pick<PerfilSolo, 'emblemasEventos'>>(perfil: T, emblema: EmblemaEventoSolo): T {
    const atuais = perfil.emblemasEventos ?? []
    if (atuais.some(item => item.id === emblema.id)) return perfil
    return { ...perfil, emblemasEventos: [...atuais, emblema] }
}

/** Catálogo de recompensas especiais já implementadas. Novas recompensas de eventos entram aqui. */
export function emblemasRarosConquistados(perfil: Pick<PerfilSolo, 'emblemasConservacao' | 'emblemasEventos'>): EmblemaRaroSolo[] {
    const conquistados = new Set(perfil.emblemasConservacao ?? [])
    const daLoja = idsCartasRaridadeConservacao
        .filter(id => conquistados.has(id))
        .flatMap<EmblemaRaroSolo>(id => {
            const carta = cartasCaatinga.find(item => item.id === id)
            const raridade = raridadeConservacaoCarta(id)
            if (!carta || !raridade) return []
            return [{
                idCarta: id,
                familia: `conservacao-${id}`,
                nome: carta.nome,
                descricao: `Emblema liberado ao comprar esta carta na Loja Solo · ${raridade.sigla} — ${raridade.categoria}`,
                origem: 'Loja Solo' as const,
                raridade: raridade.sigla,
            }]
        })
    const deEventos: EmblemaRaroSolo[] = (perfil.emblemasEventos ?? []).map((emblema: EmblemaEventoSolo) => ({
            idCarta: emblema.id,
            familia: emblema.familia,
            nome: emblema.nome,
            descricao: emblema.descricao,
            origem: 'Evento' as const,
            raridade: 'Evento',
        }))
    return [...daLoja, ...deEventos]
}
