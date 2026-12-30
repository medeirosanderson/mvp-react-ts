import type { Carta, CartaDoBaralho } from '../tipos/Carta'
export type CartaDueloCampo = { copia: CartaDoBaralho; copias: CartaDoBaralho[]; carta: Carta; bonus: number; alimentacoes: number; predador: boolean }
export type ObjetivoDuelo = { id: string; valor: number; titulo: string; descricao: string; meta: number }
export type DificuldadeIA = 'facil' | 'medio' | 'dificil' | 'divindade'
export type ParticipanteDuelo = {
    mao: CartaDoBaralho[]; baralho: CartaDoBaralho[]; descarte: CartaDoBaralho[]; vegetacao: (CartaDueloCampo | null)[]; animais: (CartaDueloCampo | null)[]
    energia: number; pontos: number; desafio: ObjetivoDuelo | null; ofertaDesafios: ObjetivoDuelo[]
    resultadosDesafios: { bloco: number; carta: ObjetivoDuelo; progresso: number; ajuste: number }[]
    campos: { vegetacao: number[]; animais: number[] }; acoes: number; compraUsada: boolean; trocaUsada: boolean
    predacoes: number; progresso?: number; ofertaHabitat: CartaDoBaralho[]; habitatPendente: string | null; energiaPendente: number; cartasPontuadas: string[]; climaTrocaPendente: number
}
export type DueloEstado = {
    dificuldade?: DificuldadeIA
    desafiosNoFinal?: boolean
    idLocal?: string
    autorizacaoId?: string
    fase: 'preparacao' | 'jogo' | 'resultado'
    preparacao: import('./dueloIaCore.mjs').PreparacaoDuelo | null
    jogador: ParticipanteDuelo | null; ia: ParticipanteDuelo | null
    primeiro: 'jogador' | 'ia'; vez: 'jogador' | 'ia' | null
    clima: string; bloco: number; rodada: number; pilha?: CartaDoBaralho[] | null
    descarte?: CartaDoBaralho[]; historico: string[]
    expulsaoPendente?: { lado: 'jogador'; ladoOponente: 'ia'; idPredador: string; opcoes: string[] } | null
    resultado: { vencedor: 'jogador' | 'ia' | 'empate'; criterio: string } | null
}
export const CLIMAS_DUELO: string[]
export const DIFICULDADES_IA: DificuldadeIA[]
export const PREDADORES_EXPULSAO: Set<string>
export function migrarDesafiosNoFinal(estado: DueloEstado): DueloEstado
export function cartasNoBaralho(estado: DueloEstado, lado: 'jogador' | 'ia'): number
export function iniciarDuelo(cartas: Carta[], aleatorio?: () => number, dificuldade?: DificuldadeIA): DueloEstado
export function escolherDificuldadeIA(estado: DueloEstado, dificuldade: DificuldadeIA): DueloEstado
export function confirmarPreparacao(estado: DueloEstado, ids: string[], aleatorio?: () => number, regras?: Record<string, { presas: string[] }>, automatizarIa?: boolean): DueloEstado
export function escolherDesafio(estado: DueloEstado, lado: 'jogador' | 'ia', id: string): DueloEstado
export function comprarCarta(estado: DueloEstado, lado: 'jogador' | 'ia'): DueloEstado
export function colocarCarta(estado: DueloEstado, lado: 'jogador' | 'ia', idDaCopia: string, posicao: number, aleatorio?: () => number, regras?: Record<string, { presas: string[] }>): DueloEstado
export function resolverExpulsaoPredador(estado: DueloEstado, idPresa: string): DueloEstado
export function escolherCartaHabitat(estado: DueloEstado, lado: 'jogador' | 'ia', idDaCopia: string): DueloEstado
export function removerCarta(estado: DueloEstado, lado: 'jogador' | 'ia', idDaCopia: string): DueloEstado
export function resolverTrocaClima(estado: DueloEstado, lado: 'jogador' | 'ia', ids?: string[]): DueloEstado
export function descartarDaMao(estado: DueloEstado, lado: 'jogador' | 'ia', idDaCopia: string): DueloEstado
export function moverCarta(estado: DueloEstado, lado: 'jogador' | 'ia', tipo: 'Animal' | 'Vegetação', origem: number, destino: number): DueloEstado
export function trocarCartas(estado: DueloEstado, lado: 'jogador' | 'ia', ids: string[]): DueloEstado
export function alimentarPredador(estado: DueloEstado, lado: 'jogador' | 'ia', idPredador: string, idPresa: string, regras: Record<string, { presas: string[] }>): DueloEstado
export function passarTurno(estado: DueloEstado, lado: 'jogador' | 'ia', aleatorio?: () => number, regras?: Record<string, { presas: string[] }>, automatizarIa?: boolean): DueloEstado
export function jogarTurnoIA(estado: DueloEstado, aleatorio?: () => number, regras?: Record<string, { presas: string[] }>): DueloEstado
export function pontosCarta(p: ParticipanteDuelo, entrada: CartaDueloCampo, clima: string): number
export function pontuacaoAtual(p: ParticipanteDuelo, clima: string): number
export function progressoObjetivo(p: ParticipanteDuelo, clima: string): number
export function maiorGrupo(p: ParticipanteDuelo): number
export function resumoFinalParticipante(p: ParticipanteDuelo, clima: string): {
    habitatPredominante: string; cartasNoHabitat: number
    cartaMaisValiosa: { nome: string; pontos: number } | null
    vegetacoes: number; animais: number; totalCartas: number; predacoes: number
    desafiosConcluidos: number; desafiosDisputados: number; saldoDesafios: number
}
export function energiaDeGrupos(p: ParticipanteDuelo): number
export function compararResultado(estado: DueloEstado): { vencedor: 'jogador' | 'ia' | 'empate'; criterio: string }

export function analisarJogadasIA(estado: DueloEstado, regras?: Record<string, { presas: string[] }>, permitirSemEnergia?: boolean): { tipo: string; id: string; valor: number; posicao?: number; remover?: string | null; predador?: string }[]
