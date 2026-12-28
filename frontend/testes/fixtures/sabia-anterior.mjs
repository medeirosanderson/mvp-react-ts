import { resolverTrocaClima, escolherDesafio, comprarCarta, trocarCartas, alimentarPredador, colocarCarta, escolherCartaHabitat, passarTurno } from '../../src/dados/dueloIaPartida.mjs'
function grupoHabitat(p, habitat) { return [...p.vegetacao, ...p.animais].filter(c => c?.carta.habitatPrincipal === habitat) }
export function jogarTurnoIA(estado, aleatorio = Math.random, regras = {}) {
    let proximo = estado
    if (proximo.vez !== 'ia' || proximo.fase !== 'jogo') return proximo
    if (proximo.ia.climaTrocaPendente) proximo = resolverTrocaClima(proximo, 'ia')
    if (proximo.ia.ofertaDesafios.length) {
        const objetivo = [...proximo.ia.ofertaDesafios].sort((a, b) => a.valor - b.valor)[0]
        proximo = escolherDesafio(proximo, 'ia', objetivo.id)
    }
    if (proximo.ia.mao.length < 7 && proximo.ia.energia > 1 && proximo.pilha.length) {
        try { proximo = comprarCarta(proximo, 'ia') } catch { /* sem compra disponível */ }
    }
    if (proximo.ia.mao.length >= 2 && proximo.pilha.length && !proximo.ia.mao.some(c => c.carta.custo <= proximo.ia.energia)) {
        const piores = [...proximo.ia.mao].sort((a, b) => (a.carta.pontosBase - a.carta.custo) - (b.carta.pontosBase - b.carta.custo)).slice(0, 2)
        proximo = trocarCartas(proximo, 'ia', piores.map(c => c.idDaCopia))
    }
    let limite = 4
    while (proximo.ia.acoes > 0 && limite-- > 0) {
        const p = proximo.ia
        const escolhas = p.mao.flatMap(copia => {
            if (copia.carta.custo > p.energia) return []
            const campo = copia.carta.tipo === 'Vegetação' ? p.vegetacao : p.animais
            return campo.map((atual, posicao) => ({ copia, posicao, valor: copia.carta.pontosBase +
                (atual ? atual.carta.id === copia.carta.id ? 0 : -100 : 3) +
                grupoHabitat(p, copia.carta.habitatPrincipal).length * 1.5 - copia.carta.custo * .2 }))
        }).sort((a, b) => b.valor - a.valor)
        if (!escolhas.length || escolhas[0].valor < 0) {
            const cacada = p.animais.filter(Boolean).flatMap(predador => p.mao.filter(presa => regras[predador.carta.id]?.presas.includes(presa.carta.id)).map(presa => ({ predador, presa })))
            if (cacada.length) proximo = alimentarPredador(proximo, 'ia', cacada[0].predador.copia.idDaCopia, cacada[0].presa.idDaCopia, regras)
            break
        }
        proximo = colocarCarta(proximo, 'ia', escolhas[0].copia.idDaCopia, escolhas[0].posicao, aleatorio)
        if (proximo.ia.ofertaHabitat.length) {
            const escolhida = [...proximo.ia.ofertaHabitat].sort((a, b) => b.carta.pontosBase - a.carta.pontosBase)[0]
            proximo = escolherCartaHabitat(proximo, 'ia', escolhida.idDaCopia)
        }
    }
    return passarTurno(proximo, 'ia', aleatorio, regras, false)
}
