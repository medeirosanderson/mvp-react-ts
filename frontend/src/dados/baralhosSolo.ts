export type CartasPresetSolo = Record<string, number>
export type PresetSolo = { id: string; nome: string; cartas: CartasPresetSolo }

export const LIMITE_CARTAS_PRESET_SOLO = 50
export const MINIMO_CARTAS_PRESET_SOLO = 30
export const NIVEIS_DESBLOQUEIO_PRESET_SOLO = [1, 5, 10, 20] as const

export const CARTAS_BARALHOS_INICIAIS_SOLO: Record<string, CartasPresetSolo> = {
    Bosque: {
        jaguatirica: 2, cutia: 2, 'tamandua-mirim': 2, quati: 2, 'tatu-peba': 2, prea: 2,
        'guigo-da-caatinga': 2, 'abelha-jandaira': 2, cancao: 1, iguana: 1,
        jaritataca: 1, pitu: 1, junco: 2, umbuzeiro: 2, 'capim-panasco': 2, juazeiro: 2, 'jurema-preta': 2,
    },
    'Pedras Secas': {
        punare: 2, 'cascudo-preto': 2, acara: 1, cascavel: 2, calango: 1, 'tatu-bola': 2,
        'sapo-cururu': 2, moco: 2, prea: 2, teiu: 2, caititu: 1, 'tamandua-mirim': 1,
        'chapeu-de-couro': 2, 'lentilha-dagua': 2, mandacaru: 2, 'xique-xique': 2, facheiro: 2,
    },
    'Rios e Matas': {
        matrinxa: 2, 'pacu-do-sao-francisco': 1, traira: 2, 'curimata-pacu': 2, piau: 1,
        'pira-tamandua': 2, capivara: 2, cagado: 2, 'asa-branca': 1, 'sapo-cururu': 2,
        pitu: 1, 'cascudo-preto': 1, 'guigo-da-caatinga': 1, ninfeia: 2, taboa: 1,
        'ingazeiro-de-margem': 2, juazeiro: 2, umbuzeiro: 2, catingueira: 1,
    },
}

export function copiaCartasPresetSolo(cartas: CartasPresetSolo): CartasPresetSolo {
    return Object.fromEntries(Object.entries(cartas).filter(([id, quantidade]) => typeof id === 'string' && Number.isInteger(quantidade) && quantidade > 0).map(([id, quantidade]) => [id, Math.min(2, quantidade)]))
}

export function totalCartasPresetSolo(cartas: CartasPresetSolo) {
    return Object.values(cartas).reduce((total, quantidade) => total + quantidade, 0)
}

export function validarPresetSolo(cartas: CartasPresetSolo, colecao: CartasPresetSolo) {
    const total = totalCartasPresetSolo(cartas)
    if (total < MINIMO_CARTAS_PRESET_SOLO) return `O preset precisa ter pelo menos ${MINIMO_CARTAS_PRESET_SOLO} cartas.`
    if (total > LIMITE_CARTAS_PRESET_SOLO) return `O preset pode ter no máximo ${LIMITE_CARTAS_PRESET_SOLO} cartas.`
    for (const [id, quantidade] of Object.entries(cartas)) {
        if (quantidade > 2) return 'Cada espécie pode aparecer no máximo duas vezes no preset.'
        if (quantidade > (colecao[id] ?? 0)) return 'O preset não pode usar mais cópias do que as que estão na coleção.'
    }
    return null
}

export function dadosIniciaisBaralhoSolo(nomeBaralho: string) {
    const cartas = copiaCartasPresetSolo(CARTAS_BARALHOS_INICIAIS_SOLO[nomeBaralho] ?? CARTAS_BARALHOS_INICIAIS_SOLO.Bosque)
    return { colecao: { ...cartas }, presets: [{ id: 'preset-1', nome: nomeBaralho, cartas: { ...cartas } }], presetAtivoId: 'preset-1' }
}

export function limitePresetsSolo(nivel: number) {
    return NIVEIS_DESBLOQUEIO_PRESET_SOLO.filter(nivelNecessario => nivel >= nivelNecessario).length
}

export function migrarPresetsSolo(perfil: { baralho: string; colecao?: CartasPresetSolo; presets?: PresetSolo[]; presetAtivoId?: string }) {
    const iniciais = dadosIniciaisBaralhoSolo(perfil.baralho)
    const substituicoesCartas: Record<string, string> = {
        'cardeal-do-nordeste': 'galo-da-campina',
        aroeira: 'capim-panasco',
        angico: 'mata-pasto',
        'pau-branco': 'capim-de-raiz',
        sabia: 'alfafinha-do-nordeste',
    }
    const migrarCartas = (cartas: CartasPresetSolo) => Object.entries(cartas).reduce<CartasPresetSolo>((resultado, [id, quantidade]) => {
        const destino = substituicoesCartas[id] ?? id
        resultado[destino] = (resultado[destino] ?? 0) + quantidade
        return resultado
    }, {})
    const colecao = migrarCartas(copiaCartasPresetSolo(perfil.colecao ?? iniciais.colecao))
    const recebidos = Array.isArray(perfil.presets) ? perfil.presets : iniciais.presets
    const presets = recebidos.slice(0, 4).flatMap(preset => {
        if (typeof preset?.id !== 'string' || typeof preset?.nome !== 'string' || !preset.nome.trim()) return []
        const cartas = migrarCartas(copiaCartasPresetSolo(preset.cartas ?? iniciais.presets[0].cartas))
        return [{ id: preset.id, nome: preset.nome.trim().slice(0, 24), cartas: validarPresetSolo(cartas, colecao) ? { ...iniciais.presets[0].cartas } : cartas }]
    })
    if (presets.length === 0) presets.push(...iniciais.presets)
    const presetAtivoId = presets.some(preset => preset.id === perfil.presetAtivoId) ? perfil.presetAtivoId! : presets[0].id
    return { colecao: colecao && Object.keys(colecao).length ? colecao : { ...iniciais.colecao }, presets, presetAtivoId }
}
