import type { CartaEmCampo, EstadoJogoSolo } from '../tipos/Carta'
import { bonusPontosHabitat } from './efeitoHabitat.ts'
import { regrasPredacao } from './regrasPredacao.ts'

export type ParcelaPontuacao = { descricao: string; pontos: number }
export type DetalhamentoPontuacao = { parcelas: ParcelaPontuacao[]; total: number; bonusHabitat: number }

// Mesmo mapa de pares de pontuação usado pelo backend. Cada carta declara 1 ou 2 parceiros.
const parceirosCombo: Record<string, string[]> = {
    jacucaca: ['juazeiro', 'mandacaru'],
    juazeiro: ['jacucaca', 'soldadinho-do-araripe'],
    mandacaru: ['jacucaca', 'morcego-beija-flor'],
    moco: ['xique-xique', 'facheiro'],
    'xique-xique': ['moco'],
    facheiro: ['moco', 'morcego-beija-flor'],
    'morcego-beija-flor': ['mandacaru', 'facheiro'],
    'periquito-da-caatinga': ['umbuzeiro', 'oiticica'],
    oiticica: ['periquito-da-caatinga', 'guigo-da-caatinga'],
    'periquito-cara-suja': ['quixabeira', 'carnauba'],
    capivara: ['cagado', 'ingazeiro-de-margem'],
    cagado: ['capivara', 'curimata-pacu'],
    'curimata-pacu': ['cagado'],
    'soldadinho-do-araripe': ['juazeiro', 'ingazeiro-de-margem'],
    'ingazeiro-de-margem': ['capivara', 'soldadinho-do-araripe'],
    'guigo-da-caatinga': ['licuri', 'oiticica'],
    quati: ['umbuzeiro'],
    umbuzeiro: ['periquito-da-caatinga', 'quati'],
    'veado-catingueiro': ['faveleira', 'marmeleiro-preto'],
    faveleira: ['veado-catingueiro'],
    'marmeleiro-preto': ['veado-catingueiro', 'abelha-jandaira'],
    'abelha-jandaira': ['catingueira', 'marmeleiro-preto'],
    catingueira: ['abelha-jandaira'],
    'arara-azul-de-lear': ['quipa', 'coroa-de-frade'],
    quipa: ['arara-azul-de-lear'],
    'coroa-de-frade': ['arara-azul-de-lear'],
    'ararinha-azul': ['licuri', 'quixabeira'],
    licuri: ['ararinha-azul', 'guigo-da-caatinga'],
    quixabeira: ['ararinha-azul', 'periquito-cara-suja'],
    carnauba: ['periquito-cara-suja', 'sagui'],
    sagui: ['carnauba'],
    cutia: ['maracuja-do-mato'],
    caititu: ['maracuja-do-mato'],
    'maracuja-do-mato': ['cutia', 'caititu'],
}

function compartilhamHabitat(a: CartaEmCampo, b: CartaEmCampo): boolean {
    return a.carta.habitats.some(habitat => b.carta.habitats.includes(habitat))
}

export function detalharPontuacaoCarta(
    campo: CartaEmCampo,
    estado: EstadoJogoSolo,
    bonusClimatico: number,
    nomeClimaAtual = estado.eventoClimaticoAtual,
): DetalhamentoPontuacao {
    const todas = [...estado.vegetacaoEmCampo, ...estado.animaisEmCampo]
    const porId = new Map(todas.map(item => [item.idCarta, item]))
    const parcelas: ParcelaPontuacao[] = [{
        descricao: campo.idsDasCopias.length > 1 ? `Base (${campo.idsDasCopias.length} cópias)` : 'Valor base',
        pontos: campo.pontosBase,
    }]
    let bonusIdentificado = 0
    function acrescentar(descricao: string, pontos: number) {
        if (!pontos) return
        parcelas.push({ descricao, pontos })
        bonusIdentificado += pontos
    }

    const parceiros = parceirosCombo[campo.idCarta] ?? []
    const pontosPorPar = parceiros.length === 1 ? 2 : 1
    for (const idParceiro of parceiros) {
        const parceiro = porId.get(idParceiro)
        if (!parceiro) continue
        acrescentar(`Combo com ${parceiro.carta.nome}`, pontosPorPar)
        const [animal, planta] = campo.carta.tipo === 'Animal' ? [campo, parceiro] : [parceiro, campo]
        if (animal.carta.marcadores.includes('Consumidor de frutos') &&
            planta.carta.marcadores.includes('Frutífera') && compartilhamHabitat(animal, planta) &&
            estado.camposAnimaisAfetados.includes(animal.posicao) &&
            estado.camposVegetacaoAfetados.includes(planta.posicao)) {
            acrescentar(`Clima sobre o par com ${parceiro.carta.nome}`, 1)
        }
    }

    acrescentar(`Clima: ${nomeClimaAtual}`, bonusClimatico)
    const outros = campo.bonusPontos - bonusIdentificado
    if (outros) {
        const predacoesConfirmadas = campo.alimentacoes > 0 && outros === campo.alimentacoes
            && campo.idCarta === 'cascavel'
        const descricao = predacoesConfirmadas
            ? `Predações (${campo.alimentacoes} × 1 ponto)`
            : regrasPredacao[campo.idCarta] && outros > 0
                ? 'Pontos por predações'
                : 'Outros bônus registrados'
        parcelas.push({ descricao, pontos: outros })
    }

    const quantidadeHabitat = campo.carta.habitatPrincipal
        ? todas.filter(item => item.carta.habitatPrincipal === campo.carta.habitatPrincipal).length : 0
    const bonusHabitat = bonusPontosHabitat(quantidadeHabitat)
    if (bonusHabitat) parcelas.push({
        descricao: `Grupo ${campo.carta.habitatPrincipal} (${quantidadeHabitat} cartas)`,
        pontos: bonusHabitat,
    })

    return { parcelas, total: campo.pontosBase + campo.bonusPontos + bonusHabitat, bonusHabitat }
}
