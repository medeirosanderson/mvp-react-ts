import type { EstadoJogoSolo } from '../tipos/Carta'

export const BLOCOS_MODO_SOLO = 3
export const TURNOS_POR_BLOCO_SOLO = 12

export type AvisoBlocoSolo = {
    tema: 'bloco-solo'
    titulo: string
    turnos: number | null
    orientacao: string
}

type PosicaoNoBloco = Pick<EstadoJogoSolo, 'blocoAtual' | 'turnoNoBloco' | 'jogoConcluido'>

export function limiteDoBlocoSolo(estado: Pick<EstadoJogoSolo, 'limiteTurnosBlocoSolo'>) {
    const limite = estado.limiteTurnosBlocoSolo
    return typeof limite === 'number' && Number.isSafeInteger(limite) && limite > 0 ? limite : null
}

export function avisoDoBlocoSoloAposTurno(
    anterior: PosicaoNoBloco,
    novo: PosicaoNoBloco & Pick<EstadoJogoSolo, 'limiteTurnosBlocoSolo'>,
): AvisoBlocoSolo | null {
    if (novo.jogoConcluido || novo.blocoAtual !== anterior.blocoAtual || novo.turnoNoBloco <= anterior.turnoNoBloco) {
        return null
    }

    const limite = limiteDoBlocoSolo(novo)
    if (limite === null) return null

    const turnos = limite - novo.turnoNoBloco
    if (turnos > 2 || turnos < 0) return null

    const ultimoBloco = novo.blocoAtual === BLOCOS_MODO_SOLO
    if (turnos === 0) {
        return {
            tema: 'bloco-solo', turnos: null,
            titulo: ultimoBloco ? 'Último turno da partida' : 'Último turno do bloco',
            orientacao: ultimoBloco ? 'Encerre o turno para ver o resultado.' : 'O novo clima entra ao encerrar este turno.',
        }
    }
    return {
        tema: 'bloco-solo', turnos,
        titulo: ultimoBloco ? 'A partida termina' : 'Novo clima',
        orientacao: ultimoBloco
            ? 'Conclua seu ecossistema antes do fim do último bloco.'
            : `O bloco ${novo.blocoAtual} termina quando você encerrar o turno ${limite}.`,
    }
}

export function avisoDePassagemSolo(anterior: PosicaoNoBloco, novo: PosicaoNoBloco & Pick<EstadoJogoSolo, 'limiteTurnosBlocoSolo'>): AvisoBlocoSolo | null {
    if (novo.jogoConcluido || novo.blocoAtual !== anterior.blocoAtual || novo.turnoNoBloco <= anterior.turnoNoBloco) return null
    return avisoDoBlocoSoloAposTurno(anterior, novo) ?? {
        tema: 'bloco-solo', titulo: 'Novo turno', turnos: null,
        orientacao: 'Turno ' + novo.turnoNoBloco + ' · Escolha sua próxima ação.',
    }
}
