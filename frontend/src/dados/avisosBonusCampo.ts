import type { CartaEmCampo, EstadoJogoSolo } from '../tipos/Carta'

export const DURACAO_AVISO_PARTIDA = 3000

export type FaixaBonus = {
    chave: string
    tipo: 'energia' | 'pontos' | 'colocacao'
    ganho: string
    origem: string
}

type FonteEnergia = { chave: string; origem: string; valor: number; cartas: CartaEmCampo[] }

export function fontesEnergiaPorTurno(estado: EstadoJogoSolo): FonteEnergia[] {
    const { vegetacaoEmCampo: plantas, animaisEmCampo: animais } = estado
    const campo = [...plantas, ...animais]
    const fontes: FonteEnergia[] = []
    const combo = (chave: string, origem: string, valor: number, ids: string[]) => {
        const cartas = campo.filter((carta) => ids.includes(carta.idCarta))
        if (cartas.length === ids.length) fontes.push({ chave, origem, valor, cartas })
    }
    combo('marmeleiro-jurema', 'Marmeleiro + Jurema', 1, ['marmeleiro-preto', 'jurema-preta'])
    combo('juazeiro-barauna', 'Juazeiro + Baraúna', 1, ['juazeiro', 'barauna'])
    combo('pereiro-faveleira', 'Pereiro + Faveleira', 2, ['pereiro', 'faveleira'])

    const peixes = animais.filter((c) => ['curimata-pacu', 'piau', 'traira', 'pira-tamandua'].includes(c.idCarta))
    if (peixes.length) {
        const lontra = animais.find((item) => item.idCarta === 'lontra-neotropical')
        if (lontra) fontes.push({ chave: lontra.idCarta, origem: lontra.carta.nome + ' + Peixes', valor: 1, cartas: [lontra, ...peixes] })
    }

    const habitats = new Map<string, CartaEmCampo[]>()
    for (const c of campo) {
        const habitat = c.carta.habitatPrincipal
        if (habitat) habitats.set(habitat, [...(habitats.get(habitat) ?? []), c])
    }
    for (const [habitat, cartas] of habitats) {
        if (cartas.length >= 2) fontes.push({ chave: 'grupo-' + habitat, origem: habitat + ' · grupo', valor: cartas.length >= 5 ? 2 : 1, cartas })
    }
    return fontes
}

export function ganhoDePontos(valor: number): string {
    return `+${valor} ${valor === 1 ? 'ponto' : 'pontos'}`
}

export function avisosAposJogada(
    anterior: EstadoJogoSolo,
    atual: EstadoJogoSolo,
    nomeClima: string,
    bonusClimatico: (carta: CartaEmCampo | undefined, estado: EstadoJogoSolo) => number,
): Record<string, FaixaBonus[]> {
    const avisos: Record<string, FaixaBonus[]> = {}
    const incluir = (id: string, faixa: FaixaBonus) => (avisos[id] ??= []).push(faixa)
    const cartasAntes = new Map([...anterior.vegetacaoEmCampo, ...anterior.animaisEmCampo].map((c) => [c.idCarta, c]))
    for (const carta of [...atual.vegetacaoEmCampo, ...atual.animaisEmCampo]) {
        const antes = cartasAntes.get(carta.idCarta)
        const pontos = carta.bonusPontos - (antes?.bonusPontos ?? 0)
        const clima = !antes || antes.posicao !== carta.posicao
            ? bonusClimatico(carta, atual) - bonusClimatico(antes, anterior)
            : 0
        if (clima > 0) incluir(carta.idCarta, { chave: 'clima', tipo: 'pontos', ganho: ganhoDePontos(clima), origem: nomeClima })
        // Pontos de grupo por habitat são calculados à parte e não entram em bonusPontos.
        if (pontos > clima) incluir(carta.idCarta, { chave: 'combo', tipo: 'pontos', ganho: ganhoDePontos(pontos - clima), origem: 'Combo de espécies' })
    }
    const fontesAntes = new Map(fontesEnergiaPorTurno(anterior).map((fonte) => [fonte.chave, fonte]))
    for (const fonte of fontesEnergiaPorTurno(atual)) {
        const antes = fontesAntes.get(fonte.chave)
        for (const carta of fonte.cartas) {
            const jaParticipava = antes?.cartas.some((c) => c.idCarta === carta.idCarta)
            const ganho = fonte.valor - (jaParticipava ? antes?.valor ?? 0 : 0)
            if (ganho > 0) incluir(carta.idCarta, { chave: fonte.chave, tipo: 'energia', ganho: `+${ganho} energia por turno`, origem: fonte.origem })
        }
    }
    return avisos
}
