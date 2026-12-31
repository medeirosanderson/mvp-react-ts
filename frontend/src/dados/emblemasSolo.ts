import type { EstadoJogoSolo } from '../tipos/Carta'
import { regrasPredacao } from './regrasPredacao'
import { raridadeConservacaoCarta } from './raridadeConservacao.ts'
import { fecharAvisoDaFila, xpPorNovosMarcos } from './emblemasSoloCore.mjs'
import { moedasBaseDaPartidaSolo, niveisAlcancadosSolo, xpBaseDaPartidaSolo } from './progressaoSoloCore.mjs'
import { gravarCarreiraSoloLocal, lerCarreiraSoloLocal } from './armazenamentoCarreiraSolo.mjs'

export const FAMILIAS_EMBLEMAS_SOLO = [
    { id: 'pontuacao-partida', categoria: 'pontuacao', titulo: 'Retrato de Campo', descricao: 'Alcance uma pontuação maior em uma partida Solo.', unidade: 'pontos', marcos: [60, 80, 100, 120, 150] },
    { id: 'pontuacao-carreira', categoria: 'pontuacao', titulo: 'Caderno de Campo', descricao: 'Some pontos nas partidas concluídas.', unidade: 'pontos', marcos: [100, 500, 1000, 2500, 5000, 10000] },
    { id: 'predacao-partida', categoria: 'predacao', titulo: 'Predação em uma partida', descricao: 'Alimente predadores em uma mesma partida.', unidade: 'alimentações', marcos: [3, 5, 7, 12, 15] },
    { id: 'predacao-carreira', categoria: 'predacao', titulo: 'Predação na carreira', descricao: 'Some alimentações de predadores ao longo da carreira.', unidade: 'alimentações', marcos: [25, 50, 100, 250, 500] },
    { id: 'predadores-diversos', categoria: 'predacao', titulo: 'Espécies de predadores', descricao: 'Alimente espécies diferentes de predadores.', unidade: 'espécies', marcos: [3, 5, 8] },
    { id: 'arvores', categoria: 'composicao', titulo: 'Ecossistema de Árvores', descricao: 'Conclua partidas com duas vegetações e quatro animais de Árvores.', unidade: 'partidas', marcos: [1, 3, 5, 10, 20] },
    { id: 'arbustos', categoria: 'composicao', titulo: 'Ecossistema de Arbustos', descricao: 'Conclua partidas com duas vegetações e quatro animais de Arbustos.', unidade: 'partidas', marcos: [1, 3, 5, 10, 20] },
    { id: 'rocha', categoria: 'composicao', titulo: 'Ecossistema de Rocha', descricao: 'Conclua partidas com duas vegetações e quatro animais de Rocha.', unidade: 'partidas', marcos: [1, 3, 5, 10, 20] },
    { id: 'agua', categoria: 'composicao', titulo: 'Ecossistema de Água', descricao: 'Conclua partidas com duas vegetações e quatro animais de Água.', unidade: 'partidas', marcos: [1, 3, 5, 10, 20] },
    { id: 'ecossistema-predadores', categoria: 'composicao', titulo: 'Ecossistema de predadores', descricao: 'Conclua partidas com duas vegetações e quatro predadores.', unidade: 'partidas', marcos: [1, 3, 5, 10, 20] },
    { id: 'animais-raros-carreira', categoria: 'fauna', titulo: 'Animais raros', descricao: 'Coloque animais raros no ecossistema ao longo da carreira.', unidade: 'animais colocados', marcos: [1, 5, 10, 25, 50, 100] },
    { id: 'ecossistema-raro', categoria: 'composicao', titulo: 'Ecossistema de animais raros', descricao: 'Conclua uma partida com os quatro espaços de animais ocupados por animais raros.', unidade: 'conquista única', marcos: [1] },
    { id: 'ecossistema-multicultural', categoria: 'composicao', titulo: 'Ecossistema multicultural', descricao: 'Conclua uma partida com quatro animais, cada um de um habitat principal diferente.', unidade: 'conquista única', marcos: [1] },
    { id: 'partidas-concluidas', categoria: 'partidas', titulo: 'Partidas concluídas', descricao: 'Complete partidas Solo ao longo da carreira.', unidade: 'partidas', marcos: [1, 5, 10, 25, 50, 100] },
] as const

export type CategoriaEmblemaSolo = typeof FAMILIAS_EMBLEMAS_SOLO[number]['categoria']
export type ConquistaEmblemaSolo = {
    familia: string
    etapa: number
    marco: number
    valorAtual: number
    indice: number
    total: number
}
export type AvisoNivelSolo = { nivel: number; xpTotal: number; indice: number; total: number }
export type RegistroPartidaSolo = { id: string; modo: 'solo'; criadoEm?: string; pontuacaoFinal: number }
export type ProgressoCarreiraSolo = {
    atualizadoEm?: number
    pontuacoesRecentes: number[]
    recordeRanking?: number
    partidasRegistradas: number[]
    maiorPontuacaoPartida: number
    pontuacaoAcumulada: number
    maiorPredacaoPartida: number
    predacoesAcumuladas: number
    animaisRarosColocados: number
    especiesPredadorasAlimentadas: string[]
    partidasConcluidas: number
    historicoPartidas: RegistroPartidaSolo[]
    composicoes: Record<string, number>
    avisosPendentes: ConquistaEmblemaSolo[]
    avisosPendentesNivel: AvisoNivelSolo[]
}

const CHAVE_PERFIS_CONTA = 'biosdeck.perfisConta.v1'
const progressoVazio = (): ProgressoCarreiraSolo => ({
    pontuacoesRecentes: [], partidasRegistradas: [], maiorPontuacaoPartida: 0, pontuacaoAcumulada: 0,
    maiorPredacaoPartida: 0, predacoesAcumuladas: 0, animaisRarosColocados: 0, especiesPredadorasAlimentadas: [],
    partidasConcluidas: 0, historicoPartidas: [], composicoes: { arvores: 0, arbustos: 0, rocha: 0, agua: 0, 'ecossistema-predadores': 0, 'ecossistema-raro': 0, 'ecossistema-multicultural': 0 }, avisosPendentes: [], avisosPendentesNivel: [],
})

function normalizarProgressoCarreira(valor: unknown): ProgressoCarreiraSolo | null {
    try {
        if (!valor || typeof valor !== 'object') return null
        const dados = valor as Partial<ProgressoCarreiraSolo>
        const vazio = progressoVazio()
        return {
            ...vazio, ...dados,
            atualizadoEm: typeof dados.atualizadoEm === 'number' && Number.isFinite(dados.atualizadoEm) ? dados.atualizadoEm : undefined,
            pontuacoesRecentes: Array.isArray(dados.pontuacoesRecentes) ? dados.pontuacoesRecentes.filter((p): p is number => typeof p === 'number' && Number.isFinite(p)).slice(-10) : [],
            recordeRanking: typeof dados.recordeRanking === 'number' && Number.isFinite(dados.recordeRanking) ? dados.recordeRanking : undefined,
            partidasRegistradas: Array.isArray(dados.partidasRegistradas) ? dados.partidasRegistradas.filter(Number.isInteger) : [],
            historicoPartidas: Array.isArray(dados.historicoPartidas) ? dados.historicoPartidas.filter((partida): partida is RegistroPartidaSolo =>
                typeof partida?.id === 'string' && partida.modo === 'solo'
                    && (partida.criadoEm === undefined || typeof partida.criadoEm === 'string') && Number.isFinite(partida.pontuacaoFinal)).slice(-10)
                : (() => {
                    const ids = Array.isArray(dados.partidasRegistradas) ? dados.partidasRegistradas.filter(Number.isInteger) : []
                    const pontuacoes = Array.isArray(dados.pontuacoesRecentes) ? dados.pontuacoesRecentes.filter((p): p is number => typeof p === 'number' && Number.isFinite(p)).slice(-10) : []
                    return pontuacoes.length ? ids.slice(-pontuacoes.length).map((id, indice) => ({ id: String(id), modo: 'solo' as const, pontuacaoFinal: Math.max(0, pontuacoes[indice]) })) : []
                })(),
            especiesPredadorasAlimentadas: Array.isArray(dados.especiesPredadorasAlimentadas) ? dados.especiesPredadorasAlimentadas.filter((id): id is string => typeof id === 'string') : [],
            composicoes: { ...vazio.composicoes, ...(dados.composicoes ?? {}) },
            avisosPendentes: (() => {
                const lista = Array.isArray(dados.avisosPendentes) ? dados.avisosPendentes.filter((aviso): aviso is ConquistaEmblemaSolo =>
                    typeof aviso?.familia === 'string' && Number.isInteger(aviso?.etapa) && Number.isInteger(aviso?.marco) && Number.isFinite(aviso?.valorAtual)) : []
                return lista.map((aviso, indice) => ({ ...aviso, indice: Number.isInteger(aviso.indice) ? aviso.indice : indice + 1, total: Number.isInteger(aviso.total) ? aviso.total : lista.length }))
            })(),
            avisosPendentesNivel: (() => {
                const lista = Array.isArray(dados.avisosPendentesNivel) ? dados.avisosPendentesNivel.filter((aviso): aviso is AvisoNivelSolo =>
                    Number.isInteger(aviso?.nivel) && Number.isInteger(aviso?.xpTotal) && aviso.nivel >= 2 && aviso.nivel <= 20) : []
                return lista.map((aviso, indice) => ({ ...aviso, indice: Number.isInteger(aviso.indice) ? aviso.indice : indice + 1, total: Number.isInteger(aviso.total) ? aviso.total : lista.length }))
            })(),
        }
    } catch { return null }
}

export function lerProgressoCarreiraSoloLocal(idPerfil: string): ProgressoCarreiraSolo | null {
    return normalizarProgressoCarreira(lerCarreiraSoloLocal(idPerfil))
}

function lerCarreiraDoPerfilConta(idPerfil: string): ProgressoCarreiraSolo | null {
    try {
        const perfis: unknown = JSON.parse(localStorage.getItem(CHAVE_PERFIS_CONTA) ?? '[]')
        if (!Array.isArray(perfis)) return null
        const perfil = perfis.find(item => item && typeof item === 'object' && (item as { id?: unknown }).id === idPerfil)
        return perfil && typeof perfil === 'object'
            ? normalizarProgressoCarreira((perfil as { carreiraSolo?: unknown }).carreiraSolo) : null
    } catch { return null }
}

export function lerProgressoCarreiraSolo(idPerfil: string): ProgressoCarreiraSolo {
    const salvo = lerProgressoCarreiraSoloLocal(idPerfil) ?? lerCarreiraDoPerfilConta(idPerfil)
    if (salvo) return salvo
    return progressoVazio()
}

export function gravarProgressoCarreiraSolo(idPerfil: string, carreira: ProgressoCarreiraSolo): void {
    gravarCarreiraSoloLocal(idPerfil, carreira)
}

function salvarProgressoCarreiraSoloLocal(idPerfil: string, carreira: ProgressoCarreiraSolo): ProgressoCarreiraSolo {
    const atualizadoEm = Math.max(Date.now(), (Number(lerProgressoCarreiraSoloLocal(idPerfil)?.atualizadoEm) || 0) + 1)
    const salvo = { ...carreira, atualizadoEm }
    gravarProgressoCarreiraSolo(idPerfil, salvo)
    return salvo
}

function composicoesConcluidas(estado: EstadoJogoSolo): string[] {
    if (estado.animaisEmCampo.length !== 4) return []
    const validas = FAMILIAS_EMBLEMAS_SOLO.filter(f => f.categoria === 'composicao').map(f => f.id)
    return validas.filter(id => {
        if (id === 'ecossistema-raro') return estado.animaisEmCampo.every(animal => Boolean(raridadeConservacaoCarta(animal.idCarta)))
        if (id === 'ecossistema-multicultural') return new Set(estado.animaisEmCampo.map(animal => animal.carta.habitatPrincipal)).size === 4
        if (estado.vegetacaoEmCampo.length !== 2) return false
        if (id === 'ecossistema-predadores') return estado.animaisEmCampo.every(animal => Boolean(regrasPredacao[animal.idCarta]))
        const habitat = id === 'arvores' ? 'Árvores' : id === 'arbustos' ? 'Arbustos' : id === 'rocha' ? 'Rocha' : 'Água'
        return estado.vegetacaoEmCampo.every(carta => carta.carta.habitatPrincipal === habitat)
            && estado.animaisEmCampo.every(carta => carta.carta.habitatPrincipal === habitat)
    })
}

export function marcosConquistados(valor: number, marcos: readonly number[]) {
    return marcos.filter(marco => valor >= marco).length
}

export function obterValorEmblema(id: string, carreira: ProgressoCarreiraSolo) {
    switch (id) {
        case 'pontuacao-partida': return carreira.maiorPontuacaoPartida
        case 'pontuacao-carreira': return carreira.pontuacaoAcumulada
        case 'predacao-partida': return carreira.maiorPredacaoPartida
        case 'predacao-carreira': return carreira.predacoesAcumuladas
        case 'predadores-diversos': return carreira.especiesPredadorasAlimentadas.length
        case 'animais-raros-carreira': return carreira.animaisRarosColocados
        case 'partidas-concluidas': return carreira.partidasConcluidas
        default: return carreira.composicoes[id] ?? 0
    }
}

const chaveRarosNaPartida = (idPartida: number) => `biosdeck.animaisRarosColocados.v1:${idPartida}`
export function registrarAnimalRaroColocado(idPartida: number) {
    const chave = chaveRarosNaPartida(idPartida)
    const atual = Number(localStorage.getItem(chave)) || 0
    localStorage.setItem(chave, String(atual + 1))
}

export function registrarPartidaSolo(idPerfil: string, estado: EstadoJogoSolo, xpAntes = 0) {
    const anterior = lerProgressoCarreiraSolo(idPerfil)
    if (!estado.jogoConcluido || anterior.partidasRegistradas.includes(estado.idPartida)) {
        return { carreira: anterior, xpGanho: 0, moedasGanhas: 0, novasConquistas: [] as ConquistaEmblemaSolo[], novosNiveis: [] as AvisoNivelSolo[] }
    }
    const carreira = { ...anterior, partidasRegistradas: [...anterior.partidasRegistradas, estado.idPartida], composicoes: { ...anterior.composicoes } }
    const finalRanking = Number.isFinite(estado.pontuacaoGeral) ? estado.pontuacaoGeral : 0
    carreira.historicoPartidas = [...anterior.historicoPartidas, {
        id: String(estado.idPartida), modo: 'solo' as const, criadoEm: new Date().toISOString(), pontuacaoFinal: Math.max(0, finalRanking),
    }].slice(-10)
    carreira.pontuacoesRecentes = [...anterior.pontuacoesRecentes, finalRanking].slice(-10)
    const recordeAnterior = anterior.recordeRanking ?? (anterior.partidasConcluidas > 0 ? anterior.maiorPontuacaoPartida : finalRanking)
    carreira.recordeRanking = Math.max(recordeAnterior, finalRanking)
    const pontuacao = Math.max(0, estado.pontuacaoGeral)
    const predacoes = estado.animaisEmCampo.reduce((soma, animal) => soma + Math.max(0, animal.alimentacoes), 0)
    const rarosNaPartida = Math.max(0, Number(localStorage.getItem(chaveRarosNaPartida(estado.idPartida))) || 0)
    carreira.maiorPontuacaoPartida = Math.max(carreira.maiorPontuacaoPartida, pontuacao)
    carreira.pontuacaoAcumulada += pontuacao
    carreira.maiorPredacaoPartida = Math.max(carreira.maiorPredacaoPartida, predacoes)
    carreira.predacoesAcumuladas += predacoes
    carreira.animaisRarosColocados += rarosNaPartida
    carreira.partidasConcluidas += 1
    carreira.especiesPredadorasAlimentadas = [...new Set([
        ...carreira.especiesPredadorasAlimentadas,
        ...estado.animaisEmCampo.filter(animal => animal.alimentacoes > 0 && regrasPredacao[animal.idCarta]).map(animal => animal.idCarta),
    ])]
    for (const id of composicoesConcluidas(estado)) carreira.composicoes[id] = Math.min(1, (carreira.composicoes[id] ?? 0) + 1)
    const progressoPorFamilia = FAMILIAS_EMBLEMAS_SOLO.map(familia => {
        const antes = marcosConquistados(obterValorEmblema(familia.id, anterior), familia.marcos)
        const depois = marcosConquistados(obterValorEmblema(familia.id, carreira), familia.marcos)
        return { familia, antes, depois }
    })
    const conquistasNovasSemFila = progressoPorFamilia.flatMap(({ familia, antes, depois }) =>
        familia.marcos.slice(antes, depois).map((marco, indice) => ({
            familia: familia.id,
            etapa: antes + indice + 1,
            marco,
            valorAtual: marco,
        })))
    const totalAvisos = anterior.avisosPendentes.length + conquistasNovasSemFila.length
    const novasConquistas = conquistasNovasSemFila.map((conquista, indice) => ({
        ...conquista,
        indice: anterior.avisosPendentes.length + indice + 1,
        total: totalAvisos,
    }))
    const xpEmblemas = xpPorNovosMarcos(progressoPorFamilia.map(({ antes, depois }) => ({
        conquistadosAntes: antes, conquistadosAgora: depois,
    })))
    const xpGanho = xpBaseDaPartidaSolo(pontuacao) + xpEmblemas
    const xpDepois = Math.max(0, xpAntes) + xpGanho
    const niveisSemFila = niveisAlcancadosSolo(Math.max(0, xpAntes), xpDepois)
    const totalAvisosNivel = anterior.avisosPendentesNivel.length + niveisSemFila.length
    const novosNiveis = niveisSemFila.map(({ nivel, xpTotal }, indice) => ({
        nivel, xpTotal,
        indice: anterior.avisosPendentesNivel.length + indice + 1,
        total: totalAvisosNivel,
    }))
    carreira.avisosPendentesNivel = [...anterior.avisosPendentesNivel, ...novosNiveis]
    carreira.avisosPendentes = [...anterior.avisosPendentes, ...novasConquistas]
    const carreiraSalva = salvarProgressoCarreiraSoloLocal(idPerfil, carreira)
    return { carreira: carreiraSalva, xpGanho, moedasGanhas: moedasBaseDaPartidaSolo(pontuacao) + novosNiveis.length * 60, novasConquistas, novosNiveis }
}

export function fecharProximoAvisoEmblemaSolo(idPerfil: string) {
    const carreira = lerProgressoCarreiraSolo(idPerfil)
    carreira.avisosPendentes = fecharAvisoDaFila(carreira.avisosPendentes)
    salvarProgressoCarreiraSoloLocal(idPerfil, carreira)
    return carreira.avisosPendentes
}

export function fecharProximoAvisoNivelSolo(idPerfil: string) {
    const carreira = lerProgressoCarreiraSolo(idPerfil)
    carreira.avisosPendentesNivel = fecharAvisoDaFila(carreira.avisosPendentesNivel)
    salvarProgressoCarreiraSoloLocal(idPerfil, carreira)
    return carreira.avisosPendentesNivel
}

export function categoriaEmblemas(categoria: CategoriaEmblemaSolo) {
    return FAMILIAS_EMBLEMAS_SOLO.filter(familia => familia.categoria === categoria)
}
