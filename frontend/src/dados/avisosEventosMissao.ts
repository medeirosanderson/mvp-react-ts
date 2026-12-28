import type { EstadoJogoSolo, ProgressoSerra } from '../tipos/Carta'
import { contarTurnosHistoria } from './regrasMissaoHistoria.ts'

export type AvisoEventoMissao = {
    tema: 'queimada' | 'cacada'
    titulo: string
    turnos: number | null
    orientacao: string
}

export function missaoTemIncendio(idMissao: string | undefined) {
    return idMissao === 'missao-9' || idMissao === 'missao-16'
}

export function marcacaoCampoDeIncendio(
    progresso: ProgressoSerra | null | undefined,
    campo: number,
    contendoIncendio: boolean,
) {
    if (!progresso || progresso.falhou || progresso.venceu || contendoIncendio) return null
    if (progresso.faseIncendio === 'FOGO' && progresso.focos.includes(campo)) return 'chamas'
    if (progresso.faseIncendio !== 'INATIVO' && progresso.campoAviso === campo) return 'alerta'
    return null
}

export function avisoDoEventoAposTurno(
    idMissao: string | undefined,
    anterior: EstadoJogoSolo,
    novo: EstadoJogoSolo,
    limiteTurnos?: number,
): AvisoEventoMissao | null {
    const progresso = novo.progressoSerra
    if (!progresso || novo.jogoConcluido || progresso.venceu || progresso.falhou) return null

    const turnoAtual = contarTurnosHistoria(novo)
    const turnos = progresso.turnoProximoEvento - turnoAtual
    if (turnoAtual <= contarTurnosHistoria(anterior)) return null

    if (missaoTemIncendio(idMissao)) {
        if (progresso.faseIncendio === 'INATIVO' || turnos <= 0) return null
        if (progresso.faseIncendio === 'AVISO') {
            return {
                tema: 'queimada', turnos, titulo: 'O fogo começa',
                orientacao: 'Proteja o campo marcado antes que o fogo comece.',
            }
        }
        if (progresso.campoAviso != null) {
            return {
                tema: 'queimada', turnos, titulo: 'O fogo se espalha',
                orientacao: 'Contenha o incêndio antes que o fogo chegue ao campo marcado.',
            }
        }
        return {
            tema: 'queimada', turnos, titulo: 'O fogo consome um campo',
            orientacao: 'Contenha o incêndio antes que a área seja perdida.',
        }
    }

    if (idMissao !== 'missao-14') return null
    if (progresso.faseIncendio === 'AVISO') {
        if (limiteTurnos !== undefined && progresso.turnoMinimoParaConcluirCacadas === limiteTurnos) {
            return {
                tema: 'cacada', turnos: null, titulo: 'Última chance para esta caçada',
                orientacao: 'Capture a serpente neste turno para ainda ter tempo de concluir a missão.',
            }
        }
        if (anterior.progressoSerra?.faseIncendio !== 'AVISO') {
            return {
                tema: 'cacada', turnos: null, titulo: 'Serpente avistada',
                orientacao: 'Use o Carcará para caçá-la. A próxima caçada abre cinco turnos depois.',
            }
        }
        return null
    }
    if (progresso.faseIncendio === 'INATIVO' && turnos > 0 && (progresso.rodadasContidas > 0 || turnos <= 3)) {
        return {
            tema: 'cacada', turnos, titulo: 'Novo avistamento de serpente',
            orientacao: 'Prepare o Carcará e reserve energia para a próxima caçada.',
        }
    }
    return null
}
