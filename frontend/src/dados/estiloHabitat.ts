import type { HabitatCarta } from '../tipos/Carta'

const classesSeloHabitat: Record<HabitatCarta, string> = {
    'Água': 'habitat-agua',
    'Arbustos': 'habitat-arbustos',
    'Árvores': 'habitat-arvores',
    'Campo aberto': 'habitat-campo-aberto',
    'Rocha': 'habitat-rocha',
}

export function classeSeloHabitat(habitat: HabitatCarta | null): string {
    return habitat ? classesSeloHabitat[habitat] : 'habitat-nao-definido'
}
