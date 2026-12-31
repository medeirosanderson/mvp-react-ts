export const LIMITE_PERFIS_SOLO = 5
export const BARALHOS_INICIAIS_SOLO = ['Bosque', 'Pedras Secas', 'Rios e Matas'] as const

export const AVATARES_SOLO = [
    ['carcara', 'Carcará'], ['tatu-peba', 'Tatu-peba'], ['asa-branca', 'Asa-branca'],
    ['onca-parda', 'Onça-parda'], ['moco', 'Mocó'], ['prea', 'Preá'],
    ['sagui', 'Sagui-do-nordeste'], ['gato-mourisco', 'Gato-mourisco'], ['jaguatirica', 'Jaguatirica'],
    ['jiboia', 'Jiboia'], ['cascavel', 'Cascavel'], ['iguana', 'Iguana'],
    ['cancao', 'Cancão'], ['punare', 'Punaré'], ['arara-azul-lear', 'Arara-azul-de-Lear'],
    ['mandacaru', 'Mandacaru'], ['xique-xique', 'Xique-xique'], ['juazeiro', 'Juazeiro'],
    ['umbuzeiro', 'Umbuzeiro'], ['barauna', 'Baraúna'], ['aroeira', 'Aroeira'],
    ['jurema-preta', 'Jurema-preta'], ['macambira', 'Macambira'], ['caroa', 'Caroá'], ['angico', 'Angico'],
] as const

export type EmblemaEventoSolo = {
    id: string
    familia: string
    nome: string
    descricao: string
}

const AVATARES_SOLO_REENQUADRADOS = new Set([
    'asa-branca', 'onca-parda', 'moco', 'prea', 'sagui', 'gato-mourisco',
    'jaguatirica', 'jiboia', 'cascavel', 'iguana', 'cancao', 'punare',
    'arara-azul-lear', 'xique-xique', 'juazeiro', 'umbuzeiro', 'barauna',
    'aroeira', 'jurema-preta', 'macambira', 'caroa', 'angico',
])

export type PerfilSolo = {
    id: string
    nome: string
    avatar: number
    baralho: string
    xp: number
    moedas?: number
    colecao?: Record<string, number>
    emblemasConservacao?: string[]
    /** Emblemas especiais de eventos que já foram liberados para este perfil. */
    emblemasEventos?: EmblemaEventoSolo[]
    /** Progresso Solo sincronizado junto com o perfil da conta. */
    carreiraSolo?: import('./emblemasSolo').ProgressoCarreiraSolo
    presets?: import('./baralhosSolo').PresetSolo[]
    presetAtivoId?: string
    partidaEmAndamentoId?: number
    slot?: number
    duelosIaBonusIds?: string[]
    atualizadoEm?: number
}

export function distribuirPerfisSolo(perfis: readonly PerfilSolo[]) {
    const slots = Array<PerfilSolo | null>(LIMITE_PERFIS_SOLO).fill(null)
    const semSlot: PerfilSolo[] = []
    for (const perfil of perfis) {
        const { slot } = perfil
        if (slot !== undefined && Number.isInteger(slot) && slot >= 0 && slot < slots.length && !slots[slot]) {
            slots[slot] = perfil
        } else {
            semSlot.push(perfil)
        }
    }
    for (const perfil of semSlot) {
        const slot = slots.indexOf(null)
        if (slot === -1) break
        slots[slot] = { ...perfil, slot }
    }
    return slots
}

export function avatarDoPerfil(indice: number) {
    const [id, nome] = AVATARES_SOLO[indice] ?? AVATARES_SOLO[0]
    const base = AVATARES_SOLO_REENQUADRADOS.has(id)
        ? '/avatares-perfil/reenquadrados/' + id + '.webp'
        : '/avatares-perfil/' + id + '.webp'
    return { id, imagem: base, nome }
}
