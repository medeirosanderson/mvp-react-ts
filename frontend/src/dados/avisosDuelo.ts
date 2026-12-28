import type { DueloEstado } from './dueloIaPartida.mjs'
import type { AvisoBlocoSolo } from './blocosModoSolo'

type Momento = Pick<DueloEstado, 'fase' | 'bloco' | 'rodada' | 'clima'>

export function avisosDaTransicaoDuelo(anterior: Momento, atual: Momento): { novoClima: string | null; prazo: AvisoBlocoSolo | null } {
    if (atual.fase !== 'jogo') return { novoClima: null, prazo: null }
    if (anterior.fase !== 'jogo' || anterior.bloco !== atual.bloco || anterior.clima !== atual.clima) {
        return { novoClima: atual.clima, prazo: null }
    }
    const turnos = 12 - atual.rodada
    if (atual.rodada <= anterior.rodada || turnos < 0 || turnos > 2) return { novoClima: null, prazo: null }
    const ultimo = atual.bloco === 3
    return { novoClima: null, prazo: {
        tema: 'bloco-solo', turnos: turnos || null,
        titulo: turnos === 0 ? ultimo ? 'Último turno da partida' : 'Último turno do bloco' : ultimo ? 'A partida termina' : 'Novo clima',
        orientacao: ultimo ? 'Conclua seu ecossistema antes do fim do último bloco.' : turnos === 0 ? 'O novo clima entra ao encerrar este turno.' : `O bloco ${atual.bloco} termina quando você encerrar o turno 12.`,
    } }
}
