export function xpParaAlcancarNivel(nivel: number): number
export function nivelAtualSolo(xp: number): number
export function progressoNivelSolo(xp: number): {
    nivel: number
    inicio: number
    proximo: number | null
    atual: number
    necessario: number
    percentual: number
}
export function niveisAlcancadosSolo(xpAntes: number, xpDepois: number): { nivel: number; xpTotal: number }[]
export function xpBaseDaPartidaSolo(pontuacao: number): number
export function moedasBaseDaPartidaSolo(pontuacao: number): number
