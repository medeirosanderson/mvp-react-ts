import { lerProgressoCarreiraSolo } from './emblemasSolo'
import type { PerfilSolo } from './perfisSolo'

export function faixaRankingSolo(media: number) {
    if (media >= 120) return 'Mestre dos Biomas'
    if (media >= 100) return 'Especialista em Biodiversidade'
    if (media >= 80) return 'Pesquisador de Ecossistemas'
    if (media >= 60) return 'Observador da Natureza'
    return 'Aprendiz de Campo'
}
export function resumoRankingSolo(idPerfil: string) {
    const carreira = lerProgressoCarreiraSolo(idPerfil)
    const recentes = carreira.pontuacoesRecentes
    const media = recentes.length ? recentes.reduce((soma, valor) => soma + valor, 0) / recentes.length : null
    return { media, recorde: carreira.recordeRanking ?? (carreira.partidasConcluidas ? carreira.maiorPontuacaoPartida : null),
        partidas: recentes.length, provisoria: recentes.length < 10,
        faixa: media === null ? 'Sem classificação' : faixaRankingSolo(media),
        historicoAnterior: carreira.partidasConcluidas > recentes.length && recentes.length < 10 }
}
export function classificacaoSolo(perfis: readonly PerfilSolo[]) {
    const linhas = perfis.map(perfil => ({ perfil, ...resumoRankingSolo(perfil.id) }))
    linhas.sort((a, b) => {
        if (a.media === null) return b.media === null ? 0 : 1
        if (b.media === null) return -1
        return b.media - a.media || (b.recorde ?? -Infinity) - (a.recorde ?? -Infinity)
    })
    return linhas.map((linha, indice) => {
        const primeiroIgual = linhas.findIndex(item => item.media === linha.media && item.recorde === linha.recorde)
        return { ...linha, posicao: linha.media === null ? null : (primeiroIgual < indice ? primeiroIgual : indice) + 1 }
    })
}
export function lerPerfisRankingSolo(ativo: PerfilSolo): PerfilSolo[] {
    try {
        const salvos: unknown = JSON.parse(localStorage.getItem('biosdeck.perfisConta.v1') ?? '[]')
        if (!Array.isArray(salvos)) return [ativo]
        const perfis = new Map<string, PerfilSolo>()
        for (const item of salvos) if (item && typeof item.id === 'string' && typeof item.nome === 'string' && Number.isInteger(item.avatar)) perfis.set(item.id, item)
        perfis.set(ativo.id, ativo)
        return [...perfis.values()]
    } catch { return [ativo] }
}
