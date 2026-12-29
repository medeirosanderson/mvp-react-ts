export const imagensMissao: Record<string, string> = {
    'missao-1': '/historia/missao-1-calor-escaldante-otimizado.webp',
    'missao-2': '/historia/missao-2-temporal-otimizado.webp',
    'missao-3': '/historia/missao-3-seca-forte-otimizado.webp',
    'missao-4': '/historia/missao-4-tempo-seco-otimizado.webp',
    'missao-5': '/historia/missao-5-chuva-fora-de-epoca-otimizado.webp',
    'missao-6': '/historia/serra-missoes/vida-entre-as-rochas.webp',
    'missao-7': '/historia/serra-missoes/mosaico-da-serra.webp',
    'missao-8': '/historia/serra-missoes/sinais-de-desequilibrio.webp',
    'missao-9': '/historia/serra-missoes/serra-em-alerta.webp',
    'missao-10': '/historia/missoes-mata-ciliar/vida-nas-margens.webp',
    'missao-11': '/historia/missoes-mata-ciliar/pulso-das-aguas.webp',
    'missao-12': '/historia/missoes-mata-ciliar/corredor-das-margens.webp',
    'missao-13': '/historia/missoes-mata-ciliar/cadeia-do-rio.webp',
    'missao-14': '/historia/missoes-mata-ciliar/cacada-nas-margens.webp',
    'missao-15': '/historia/missoes-caatinga-aberta/vida-que-resiste.webp',
    'missao-16': '/historia/missoes-caatinga-aberta/fogo-no-horizonte.webp',
    'missao-17': '/historia/missoes-caatinga-aberta/sombra-no-campo-aberto.webp',
    'missao-18': '/historia/missoes-caatinga-aberta/rastros-entre-espinhos.webp',
    'missao-19': '/historia/missoes-caatinga-aberta/pulso-da-caatinga.webp',
}

export const cartasRecompensaHistoria: Record<string, string> = {
    'missao-4': 'onca-parda',
    'missao-7': 'pira-tamandua',
    'missao-9': 'arara-azul-de-lear',
}

export const cartasRecompensaMultiplaHistoria: Record<string, string[]> = {
    'missao-12': ['lontra-neotropical'],
    'missao-14': ['carcara', 'cobra-coral'],
    'missao-17': ['faveleira', 'pereiro'],
    'missao-19': ['pau-ferro', 'jacucaca'],
}

export function cartaLiberadaNaVitoria(idMissao: string, primeiraVitoria: boolean): string | undefined {
    return primeiraVitoria ? cartasRecompensaHistoria[idMissao] : undefined
}

export function cartasLiberadasNaVitoria(idMissao: string, primeiraVitoria: boolean): string[] {
    if (!primeiraVitoria) return []
    const multiplas = cartasRecompensaMultiplaHistoria[idMissao]
    return multiplas ?? (cartasRecompensaHistoria[idMissao] ? [cartasRecompensaHistoria[idMissao]] : [])
}
