import { fetchApi } from './urlApi.ts'
import type { DueloEstado } from '../dados/dueloIaPartida.mjs'

type Resultado = { id: string; vencedor: string; pontosJogador: number; pontosIa: number; versao: number }
type Registro = Resultado & { sincronizado: boolean }
const chave = (contaId: string) => `biosdeck.resultadosIa.v1.${contaId}`
function ler(contaId: string): Registro[] {
    try { const dados = JSON.parse(localStorage.getItem(chave(contaId)) ?? '[]'); return Array.isArray(dados) ? dados : [] }
    catch { return [] }
}
export function registrarResultadoIa(contaId: string, estado: DueloEstado): void {
    if (estado.fase !== 'resultado' || !estado.idLocal || !estado.resultado || !estado.jogador || !estado.ia) return
    const registros = ler(contaId)
    if (registros.some(r => r.id === estado.idLocal)) return
    registros.push({ id: estado.idLocal, vencedor: estado.resultado.vencedor,
        pontosJogador: estado.jogador.pontos, pontosIa: estado.ia.pontos,
        versao: 1, sincronizado: false })
    localStorage.setItem(chave(contaId), JSON.stringify(registros))
}
const emCurso = new Set<string>()
export async function sincronizarResultadosIa(contaId: string): Promise<void> {
    if (emCurso.has(contaId)) return
    emCurso.add(contaId)
    try {
        for (const registro of ler(contaId).filter(r => !r.sincronizado)) {
            const { sincronizado: _, ...resultado } = registro
            const resposta = await fetchApi('/api/conta/resultados-ia', { method: 'POST',
                headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...resultado, contaId }) })
            if (!resposta.ok) break
            // Releia: outra partida pode ter terminado durante a requisição.
            localStorage.setItem(chave(contaId), JSON.stringify(ler(contaId).map(r => r.id === registro.id ? { ...r, sincronizado: true } : r)))
        }
    } catch { /* O resultado permanece na fila para a próxima conexão. */ }
    finally { emCurso.delete(contaId) }
}
