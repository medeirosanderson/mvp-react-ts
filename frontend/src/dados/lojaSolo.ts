import { cartasCaatinga } from './cartasCaatinga.ts'
import { regrasPredacao } from './regrasPredacao.ts'
import { raridadeConservacaoCarta } from './raridadeConservacao.ts'
import { migrarPresetsSolo } from './baralhosSolo.ts'
import type { Carta } from '../tipos/Carta'
import type { PerfilSolo } from './perfisSolo'

const comprasExtras = new Set(['asa-branca', 'galo-da-campina', 'cagado', 'punare', 'chapeu-de-couro', 'tamandua-bandeira'])
const colocacoesExtras = new Set(['calango', 'macambira', 'piau', 'cancao', 'junco', 'pau-ferro', 'capim-de-raiz'])
export function precoCartaSolo(carta: Carta) {
    const base = (regrasPredacao[carta.id] ? 50 : 0)
        + (comprasExtras.has(carta.id) || colocacoesExtras.has(carta.id) ? 30 : 0)
        + (raridadeConservacaoCarta(carta.id) ? 60 : 0)
    const precoAtual = (base || 15) + 5 * carta.pontosBase
    const predadora = Boolean(regrasPredacao[carta.id])
    const oportunista = carta.marcadores.includes('Aproveitador')
    const bonusDeFuncao = predadora && oportunista ? 10 : predadora ? 5 : oportunista ? 15 : 0
    const temBonusDeEntrada = comprasExtras.has(carta.id) || colocacoesExtras.has(carta.id)
    const bonusDeClima = new Set(carta.climas).size > 1 ? 10 : 0
    const bonusDeRaridade = raridadeConservacaoCarta(carta.id) ? 30 : 0
    return precoAtual + (temBonusDeEntrada ? 10 : 0) + bonusDeFuncao + bonusDeClima + bonusDeRaridade
}
export function comprarCartaSolo(perfil: PerfilSolo, id: string, quantidade: number): PerfilSolo {
    const carta = cartasCaatinga.find(item => item.id === id)
    if (!carta || !Number.isInteger(quantidade) || quantidade < 1) throw new Error('Quantidade inválida.')
    const dados = migrarPresetsSolo(perfil)
    if ((dados.colecao[id] ?? 0) + quantidade > 2) throw new Error('Você já atingiu o limite de duas cópias desta carta.')
    const total = precoCartaSolo(carta) * quantidade
    if (!Number.isFinite(perfil.moedas ?? 0) || (perfil.moedas ?? 0) < total) throw new Error('Moedas insuficientes.')
    const emblemasConservacao = raridadeConservacaoCarta(id) && (dados.colecao[id] ?? 0) === 0
        ? [...new Set([...(perfil.emblemasConservacao ?? []), id])]
        : perfil.emblemasConservacao
    return { ...perfil, ...dados, moedas: (perfil.moedas ?? 0) - total,
        ...(emblemasConservacao ? { emblemasConservacao } : {}),
        colecao: { ...dados.colecao, [id]: (dados.colecao[id] ?? 0) + quantidade } }
}
