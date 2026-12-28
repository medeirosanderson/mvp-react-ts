import { BLOCOS_MODO_SOLO, limiteDoBlocoSolo } from './blocosModoSolo.ts'
import type { EstadoJogoSolo } from '../tipos/Carta'

export function podeContinuarPartidaSolo(idPartida: number | null, partidaConcluida: boolean): idPartida is number {
    return idPartida !== null && !partidaConcluida
}

export function resumoTurnoPainelSolo(
    estado: Pick<EstadoJogoSolo, 'blocoAtual' | 'turnoNoBloco' | 'limiteTurnosBlocoSolo'>,
) {
    const bloco = `Bloco ${estado.blocoAtual} de ${BLOCOS_MODO_SOLO}`
    const limite = limiteDoBlocoSolo(estado)
    if (limite === null) return `${bloco} · Turno ${estado.turnoNoBloco} do bloco`
    const turno = (estado.blocoAtual - 1) * limite + estado.turnoNoBloco
    return `${bloco} · Turno ${turno} de ${BLOCOS_MODO_SOLO * limite}`
}
