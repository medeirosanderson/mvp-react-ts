import { fetchApi } from './urlApi.ts'
import { gravarPerfisContaLocais, lerPerfisContaLocais } from './perfisContaApi.ts'
import type { DueloEstado } from '../dados/dueloIaPartida.mjs'

export type RegistroDueloIa = {
    id: string; vencedor: 'jogador' | 'ia' | 'empate'; pontosJogador: number; pontosIa: number
    dificuldade: 'facil' | 'medio' | 'dificil' | 'divindade'; versao: number; estado?: DueloEstado
    criadoEm: string; autorizacaoId?: string; sincronizado: boolean; bonusValidado: boolean
    xpGanho: number; moedasGanhas: number
    xpPorPontuacao?: number; moedasPorPontuacao?: number; bonusVitoriaXp?: number; bonusVitoriaMoedas?: number
}
const chave = (contaId: string) => `biosdeck.resultadosIa.v2.${contaId}`
export const EVENTO_RESULTADO_IA_SINCRONIZADO = 'biosdeck:resultado-ia-sincronizado'
function ler(contaId: string): RegistroDueloIa[] {
    try {
        const atual = localStorage.getItem(chave(contaId))
        if (atual !== null) { const dados = JSON.parse(atual); return Array.isArray(dados) ? dados : [] }
        const antigos = JSON.parse(localStorage.getItem(`biosdeck.resultadosIa.v1.${contaId}`) ?? '[]')
        if (!Array.isArray(antigos)) return []
        const migrados = antigos.map(registro => ({ ...registro, dificuldade: 'dificil', criadoEm: new Date().toISOString(),
            estado: undefined, autorizacaoId: undefined, bonusValidado: false, xpGanho: 0, moedasGanhas: 0 }))
        localStorage.setItem(chave(contaId), JSON.stringify(migrados))
        return migrados
    }
    catch { return [] }
}
function snapshotResultado(estado: DueloEstado): DueloEstado {
    const participante = (p: NonNullable<DueloEstado['jogador']>) => ({ ...p, mao: [], ofertaDesafios: [], ofertaHabitat: [],
        vegetacao: p.vegetacao.map(entrada => entrada ? { ...entrada,
            copia: { idDaCopia: entrada.copia?.idDaCopia ?? entrada.copias[0]?.idDaCopia ?? '', carta: entrada.carta },
            copias: entrada.copias.map(copia => ({ idDaCopia: copia.idDaCopia, carta: entrada.carta })) } : null),
        animais: p.animais.map(entrada => entrada ? { ...entrada,
            copia: { idDaCopia: entrada.copia?.idDaCopia ?? entrada.copias[0]?.idDaCopia ?? '', carta: entrada.carta },
            copias: entrada.copias.map(copia => ({ idDaCopia: copia.idDaCopia, carta: entrada.carta })) } : null) })
    return { ...estado, preparacao: null, pilha: null, descarte: [], historico: [],
        jogador: estado.jogador ? participante(estado.jogador) : null,
        ia: estado.ia ? participante(estado.ia) : null }
}
export function registrarResultadoIa(contaId: string, estado: DueloEstado, perfilId?: string): void {
    if (estado.fase !== 'resultado' || !estado.idLocal || !estado.resultado || !estado.jogador || !estado.ia) return
    const registros = ler(contaId)
    if (registros.some(r => r.id === estado.idLocal)) return
    const registro: RegistroDueloIa = { id: estado.idLocal, vencedor: estado.resultado.vencedor,
        pontosJogador: estado.jogador.pontos, pontosIa: estado.ia.pontos, dificuldade: estado.dificuldade ?? 'dificil',
        versao: 1, estado: snapshotResultado(estado), criadoEm: new Date().toISOString(), autorizacaoId: estado.autorizacaoId,
        sincronizado: false, bonusValidado: false, xpGanho: 0, moedasGanhas: 0 }
    // Perfil identifica o destino do crédito local quando o servidor confirmar o resultado.
    if (perfilId) (registro as RegistroDueloIa & { perfilId?: string }).perfilId = perfilId
    const historico = [registro, ...registros]
    const recentes = historico.slice(0, 10)
    const pendentes = historico.filter(r => !r.sincronizado && !recentes.some(recente => recente.id === r.id))
    localStorage.setItem(chave(contaId), JSON.stringify([...recentes, ...pendentes]))
}
export function listarHistoricoDueloIa(contaId: string): RegistroDueloIa[] { return ler(contaId).slice(0, 10) }
export async function consultarHistoricoDueloIa(contaId: string): Promise<RegistroDueloIa[]> {
    try {
        const resposta = await fetchApi('/api/conta/resultados-ia', { credentials: 'same-origin' })
        if (!resposta.ok) return listarHistoricoDueloIa(contaId)
        const remoto = await resposta.json() as { partidaId: string; dificuldade: RegistroDueloIa['dificuldade']; vencedor: RegistroDueloIa['vencedor']; pontosJogador: number; pontosIa: number; bonusValidado: boolean; xpGanho: number; moedasGanhas: number; xpPorPontuacao?: number; moedasPorPontuacao?: number; bonusVitoriaXp?: number; bonusVitoriaMoedas?: number; recebidoEm: string }[]
        const locais = ler(contaId)
        const combinados = remoto.map(item => {
            const local = locais.find(r => r.id === item.partidaId)
            return { id: item.partidaId, vencedor: item.vencedor, pontosJogador: item.pontosJogador, pontosIa: item.pontosIa,
                dificuldade: item.dificuldade, versao: 1, estado: local?.estado, criadoEm: item.recebidoEm,
                autorizacaoId: local?.autorizacaoId, sincronizado: true, bonusValidado: item.bonusValidado,
                xpGanho: item.xpGanho, moedasGanhas: item.moedasGanhas, xpPorPontuacao: item.xpPorPontuacao,
                moedasPorPontuacao: item.moedasPorPontuacao, bonusVitoriaXp: item.bonusVitoriaXp,
                bonusVitoriaMoedas: item.bonusVitoriaMoedas,
                ...(local && 'perfilId' in local ? { perfilId: (local as RegistroDueloIa & { perfilId?: string }).perfilId } : {}) } satisfies RegistroDueloIa
        })
        const remotosIds = new Set(combinados.map(r => r.id))
        const historico = [...locais.filter(r => !remotosIds.has(r.id)), ...combinados]
            .sort((a, b) => Date.parse(b.criadoEm) - Date.parse(a.criadoEm)).slice(0, 10)
        localStorage.setItem(chave(contaId), JSON.stringify(historico))
        return historico
    } catch { return listarHistoricoDueloIa(contaId) }
}

export async function autorizarDueloIa(dificuldade: RegistroDueloIa['dificuldade'], partidaId: string): Promise<string | null> {
    if (!navigator.onLine) return null
    try {
        const resposta = await fetchApi('/api/conta/resultados-ia/autorizacoes', { method: 'POST', credentials: 'same-origin',
            headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ dificuldade, partidaId }) })
        if (!resposta.ok) return null
        const corpo = await resposta.json() as { id?: string }
        return typeof corpo.id === 'string' ? corpo.id : null
    } catch { return null }
}

const emCurso = new Map<string, Promise<void>>()
export function sincronizarResultadosIa(contaId: string, partidaPrioritaria?: string): Promise<void> {
    const existente = emCurso.get(contaId)
    if (existente) return partidaPrioritaria
        ? existente.then(() => sincronizarResultadosIa(contaId, partidaPrioritaria))
        : existente
    const sincronizacao = executarSincronizacaoResultadosIa(contaId, partidaPrioritaria)
    const compartilhada = sincronizacao.finally(() => {
        if (emCurso.get(contaId) === compartilhada) emCurso.delete(contaId)
    })
    emCurso.set(contaId, compartilhada)
    return compartilhada
}

async function executarSincronizacaoResultadosIa(contaId: string, partidaPrioritaria?: string): Promise<void> {
    try {
        for (const registro of ler(contaId).filter(r => !r.sincronizado && (!partidaPrioritaria || r.id === partidaPrioritaria))) {
            const resposta = await fetchApi('/api/conta/resultados-ia', { method: 'POST', credentials: 'same-origin',
                headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ contaId, id: registro.id,
                    autorizacaoId: registro.autorizacaoId ?? null, dificuldade: registro.dificuldade,
                    vencedor: registro.vencedor, pontosJogador: registro.pontosJogador, pontosIa: registro.pontosIa, versao: registro.versao }) })
            if (!resposta.ok) break
            const recompensa = await resposta.json().catch(() => null) as { bonusValidado?: boolean; xpGanho?: number; moedasGanhas?: number; xpPorPontuacao?: number; moedasPorPontuacao?: number; bonusVitoriaXp?: number; bonusVitoriaMoedas?: number } | null
            const xpGanho = recompensa?.xpGanho ?? 0
            const moedasGanhas = recompensa?.moedasGanhas ?? 0
            const atual = ler(contaId).find(r => r.id === registro.id)
            if (!atual) continue
            if (xpGanho > 0 || moedasGanhas > 0) {
                const perfilId = (atual as RegistroDueloIa & { perfilId?: string }).perfilId
                if (perfilId) {
                    try {
                        const perfis = lerPerfisContaLocais()
                        if (Array.isArray(perfis)) gravarPerfisContaLocais(perfis.map(p => {
                            if (p?.id !== perfilId) return p
                            const creditados: string[] = Array.isArray(p.duelosIaBonusIds) ? p.duelosIaBonusIds : []
                            if (creditados.includes(registro.id)) return p
                            return { ...p, xp: (Number(p.xp) || 0) + xpGanho,
                                moedas: (Number(p.moedas) || 0) + moedasGanhas, duelosIaBonusIds: [...creditados, registro.id] }
                        }))
                    } catch { /* Histórico permanece e pode mostrar a recompensa mesmo se o perfil não estiver no armazenamento. */ }
                }
            }
            localStorage.setItem(chave(contaId), JSON.stringify(ler(contaId).map(r => r.id === registro.id ? { ...r, sincronizado: true,
                bonusValidado: !!recompensa?.bonusValidado, xpGanho: recompensa?.xpGanho ?? 0, moedasGanhas: recompensa?.moedasGanhas ?? 0,
                xpPorPontuacao: recompensa?.xpPorPontuacao ?? 0, moedasPorPontuacao: recompensa?.moedasPorPontuacao ?? 0,
                bonusVitoriaXp: recompensa?.bonusVitoriaXp ?? 0, bonusVitoriaMoedas: recompensa?.bonusVitoriaMoedas ?? 0 } : r)))
            if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent(EVENTO_RESULTADO_IA_SINCRONIZADO,
                { detail: { contaId, partidaId: registro.id } }))
        }
    } catch { /* Resultado e histórico ficam na fila até a conexão voltar. */ }
}
