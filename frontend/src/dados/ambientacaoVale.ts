const leitoDoRio = [
    [1531, 30], [1517, 141], [1479, 217], [1464, 324], [1482, 437],
    [1469, 522], [1480, 672], [1537, 792], [1571, 915],
]

export const marcosDasTrilhas = '/hub/regiao-inicial/marcos-das-trilhas.svg'

export const corredeirasVale = [
    { x: 1534, y: 75, dx: -2, dy: 12 },
    { x: 1512, y: 164, dx: -5, dy: 12 },
    { x: 1484, y: 242, dx: -5, dy: 11 },
    { x: 1469, y: 353, dx: 4, dy: 10 },
    { x: 1476, y: 481, dx: -5, dy: 13 },
    { x: 1474, y: 546, dx: 2, dy: 12 },
    { x: 1474, y: 624, dx: 5, dy: 12 },
    { x: 1514, y: 736, dx: 6, dy: 12 },
    { x: 1570, y: 852, dx: 6, dy: 12 },
]

export function faseCorredeira(tempo: number, indice: number, movimentoReduzido: boolean) {
    const deslocamento = movimentoReduzido ? 0 : tempo / 2400
    return (deslocamento + .5 + indice * .27) % 1
}

export function brilhoDoPin(tempo: number, movimentoReduzido: boolean) {
    return movimentoReduzido ? .88 : .82 + .16 * Math.sin(tempo / 420)
}

export function proximidadeDoRio(x: number, y: number) {
    const distancia = Math.min(...leitoDoRio.slice(1).map(([bx, by], i) => {
        const [ax, ay] = leitoDoRio[i]
        const dx = bx - ax, dy = by - ay
        const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)))
        return Math.hypot(x - ax - t * dx, y - ay - t * dy)
    }))
    return Math.max(0, Math.min(1, (210 - distancia) / 160))
}
