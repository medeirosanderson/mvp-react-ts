import { areasDoVale, bloqueiosDoVale, rotasDoVale } from './bairrosDoVale.ts'

export type Ponto = { x: number; y: number }
export type IdLocalHub = 'centro' | 'serra' | 'mata' | 'aberta' | 'loja' | 'rodoviaria'

export const tamanhoMapa = { largura: 1672, altura: 941 }
export const inicioHub: Ponto = { x: 752, y: 514 }
const ponto = ([x, y]: number[]): Ponto => ({ x, y })

export const locaisHub: { id: IdLocalHub; nome: string; posicao: Ponto }[] = [
    { id: 'centro', nome: 'Centro de Pesquisa', posicao: ponto([445, 376]) },
    { id: 'serra', nome: 'Serra do Sapoti', posicao: ponto([792, 42]) },
    { id: 'mata', nome: 'Mata das Serpentes', posicao: ponto([1557, 445]) },
    { id: 'aberta', nome: 'Caatinga', posicao: ponto([755, 898]) },
    { id: 'loja', nome: 'Loja', posicao: ponto([1007, 397]) },
    { id: 'rodoviaria', nome: 'Rodoviária', posicao: ponto([247, 641]) },
]

const faixas = rotasDoVale.flatMap(({ largura, pontos }) => pontos.slice(1).map((b, index) => {
    const origem = ponto(pontos[index]), destino = ponto(b)
    return { largura, a: origem, b: destino, limites: limitesDosPontos([origem, destino], largura) }
}))

function prepararPoligonos(contornos: number[][][], margem: number) {
    return contornos.map(contorno => {
        const vertices = contorno.map(ponto)
        return { vertices, limites: limitesDosPontos(vertices, margem) }
    })
}
const areas = prepararPoligonos(areasDoVale, 0)
const obstaculos = prepararPoligonos(bloqueiosDoVale, 3)

function limitesDosPontos(vertices: Ponto[], margem: number) {
    const xs = vertices.map(p => p.x), ys = vertices.map(p => p.y)
    return { esquerda: Math.min(...xs) - margem, direita: Math.max(...xs) + margem,
        topo: Math.min(...ys) - margem, base: Math.max(...ys) + margem }
}
function dentroDosLimites(p: Ponto, limites: ReturnType<typeof limitesDosPontos>) {
    return p.x >= limites.esquerda && p.x <= limites.direita && p.y >= limites.topo && p.y <= limites.base
}

export function distancia(a: Ponto, b: Ponto) {
    return Math.hypot(a.x - b.x, a.y - b.y)
}

export function avancoCaminhadaHub(deltaMs: number) {
    const velocidadePorSegundo = 48
    return Math.min(deltaMs, 34) * velocidadePorSegundo / 1000
}

export function quadroCaminhadaHub(distanciaPercorrida: number, andando: boolean) {
    const distanciaPorQuadro = 6
    return andando ? [1, 2, 3, 2][Math.floor(distanciaPercorrida / distanciaPorQuadro) % 4] : 0
}

export function zoomDoVale(larguraTela: number, alturaTela: number) {
    return Math.max(larguraTela / 1100, alturaTela / 710)
}

function distanciaTrecho(p: Ponto, a: Ponto, b: Ponto) {
    const dx = b.x - a.x, dy = b.y - a.y
    const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy)))
    return distancia(p, { x: a.x + t * dx, y: a.y + t * dy })
}

function dentroDoPoligono(p: Ponto, vertices: Ponto[], margem = 0) {
    let dentro = false
    for (let i = 0; i < vertices.length; i++) {
        const a = vertices[i]
        const b = vertices[(i + 1) % vertices.length]
        if (margem && distanciaTrecho(p, a, b) < margem) return true
        if ((a.y > p.y) !== (b.y > p.y) && p.x < a.x + (p.y - a.y) * (b.x - a.x) / (b.y - a.y)) dentro = !dentro
    }
    return dentro
}

function bloqueadoPorObstaculo(p: Ponto) {
    return obstaculos.some(({ vertices, limites }) => dentroDosLimites(p, limites) && dentroDoPoligono(p, vertices, 3))
}

export function caminhavel(p: Ponto) {
    return p.x >= 4 && p.y >= 4 && p.x < tamanhoMapa.largura - 4 && p.y < tamanhoMapa.altura - 4
        && (areas.some(({ vertices, limites }) => dentroDosLimites(p, limites) && dentroDoPoligono(p, vertices))
            || faixas.some(({ a, b, largura, limites }) => dentroDosLimites(p, limites) && distanciaTrecho(p, a, b) <= largura))
        && !bloqueadoPorObstaculo(p)
}

export function trechoCaminhavel(origem: Ponto, destino: Ponto) {
    // Passos pequenos evitam cortar quinas onde duas faixas se encontram.
    const amostras = Math.max(1, Math.ceil(distancia(origem, destino) / .35))
    for (let i = 0; i <= amostras; i++) {
        const t = i / amostras
        if (!caminhavel({ x: origem.x + (destino.x - origem.x) * t, y: origem.y + (destino.y - origem.y) * t })) return false
    }
    return true
}

// Procura uma tangente progressivamente mais próxima da borda quando
// o passo direto for bloqueado. A distância do passo não aumenta.
export function passoHub(origem: Ponto, dx: number, dy: number, distanciaPasso: number): Ponto {
    const intencao = Math.atan2(dy, dx)
    if ((!dx && !dy) || distanciaPasso <= 0) return origem
    for (const fracao of [1, .5, .25]) {
        for (const graus of [0, 18, -18, 35, -35, 52, -52, 70, -70]) {
            const angulo = intencao + graus * Math.PI / 180
            const candidato = {
                x: origem.x + Math.cos(angulo) * distanciaPasso * fracao,
                y: origem.y + Math.sin(angulo) * distanciaPasso * fracao,
            }
            if (trechoCaminhavel(origem, candidato)) return candidato
        }
    }
    return origem
}

const passoGrade = 4
const colunas = Math.ceil(tamanhoMapa.largura / passoGrade)
const linhas = Math.ceil(tamanhoMapa.altura / passoGrade)
const grade = new Uint8Array(colunas * linhas)
const ligacoesDaGrade = new Uint8Array(grade.length * 2)
const deslocamentos = [[1, 0], [0, 1], [-1, 0], [0, -1]]
function pontoDaCelula(indice: number): Ponto {
    return { x: (indice % colunas) * passoGrade, y: Math.floor(indice / colunas) * passoGrade }
}
function celulaCaminhavel(indice: number) {
    if (!grade[indice]) grade[indice] = caminhavel(pontoDaCelula(indice)) ? 1 : 2
    return grade[indice] === 1
}

function ligacaoCaminhavel(origem: number, destino: number) {
    const vertical = Math.abs(destino - origem) === colunas
    const chave = Math.min(origem, destino) * 2 + Number(vertical)
    if (!ligacoesDaGrade[chave]) {
        ligacoesDaGrade[chave] = trechoCaminhavel(pontoDaCelula(origem), pontoDaCelula(destino)) ? 1 : 2
    }
    return ligacoesDaGrade[chave] === 1
}
function conectarCelula(p: Ponto) {
    const x = Math.round(p.x / passoGrade)
    const y = Math.round(p.y / passoGrade)
    let melhor = -1
    let menorDistancia = Infinity
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
        const cx = x + dx, cy = y + dy
        if (cx < 0 || cy < 0 || cx >= colunas || cy >= linhas) continue
        const indice = cx + cy * colunas
        const candidato = pontoDaCelula(indice)
        const d = distancia(p, candidato)
        if (d < menorDistancia && celulaCaminhavel(indice) && trechoCaminhavel(p, candidato)) {
            melhor = indice
            menorDistancia = d
        }
    }
    return melhor
}

export function caminhoHub(origem: Ponto, destino: Ponto): Ponto[] {
    if (trechoCaminhavel(origem, destino)) return [destino]
    if (!caminhavel(origem) || !caminhavel(destino)) return []
    const partida = conectarCelula(origem)
    const chegada = conectarCelula(destino)
    if (partida < 0 || chegada < 0) return []
    const anterior = new Int32Array(grade.length).fill(-1)
    const fila = [partida]
    anterior[partida] = partida

    for (let cursor = 0; cursor < fila.length && anterior[chegada] < 0; cursor++) {
        const atual = fila[cursor]
        for (const [dx, dy] of deslocamentos) {
            const x = atual % colunas + dx
            const y = Math.floor(atual / colunas) + dy
            if (x < 0 || y < 0 || x >= colunas || y >= linhas) continue
            const vizinho = x + y * colunas
            if (anterior[vizinho] >= 0 || !celulaCaminhavel(vizinho) || !ligacaoCaminhavel(atual, vizinho)) continue
            anterior[vizinho] = atual
            fila.push(vizinho)
        }
    }
    if (anterior[chegada] < 0) return []
    const bruto = [destino]
    for (let atual = chegada; atual !== partida; atual = anterior[atual]) bruto.push(pontoDaCelula(atual))
    bruto.push(pontoDaCelula(partida))
    bruto.reverse()

    const rota: Ponto[] = []
    let base = origem
    for (let i = 0; i < bruto.length;) {
        let ultimo = i
        while (ultimo + 1 < bruto.length && trechoCaminhavel(base, bruto[ultimo + 1])) ultimo++
        base = bruto[ultimo]
        rota.push(base)
        i = ultimo + 1
    }
    return rota
}

export function localAoAlcance(posicao: Ponto) {
    return locaisHub.find(local => distancia(posicao, local.posicao) <= 22 && trechoCaminhavel(posicao, local.posicao))
}

export function caminhoPorCliqueHub(origem: Ponto, clique: Ponto): Ponto[] {
    if (caminhavel(clique)) return caminhoHub(origem, clique)
    if (bloqueadoPorObstaculo(clique)) return []

    // Tolera um clique alguns pixels fora de uma rua. A aproximação fica na
    // mesma margem e usa a navegação normal para chegar ao ponto ajustado.
    for (const raio of [2, 4, 6]) {
        const candidatos: Ponto[] = []
        for (let i = 0; i < 12; i++) {
            const angulo = i * Math.PI / 6
            const dx = Math.cos(angulo) * raio, dy = Math.sin(angulo) * raio
            const candidato = { x: clique.x + dx, y: clique.y + dy }
            if (caminhavel(candidato) && ![.25, .5, .75].some(fracao => bloqueadoPorObstaculo({
                x: clique.x + dx * fracao, y: clique.y + dy * fracao,
            }))) candidatos.push(candidato)
        }
        candidatos.sort((a, b) => distancia(a, origem) - distancia(b, origem))
        for (const ponto of candidatos) {
            const rota = caminhoHub(origem, ponto)
            if (rota.length) return rota
        }
    }
    return []
}
