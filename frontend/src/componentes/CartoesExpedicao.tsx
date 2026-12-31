import type { RegistroDueloIa } from '../servicos/resultadosIa'
import type { RegistroPartidaSolo } from '../dados/emblemasSolo'

const nivel = { facil: 'Fácil', medio: 'Médio', dificil: 'Difícil', divindade: 'Divindade' }
const resultado = { jogador: 'Vitória', ia: 'Vitória da SábIA', empate: 'Empate' }
const porPagina = 5

function data(valor?: string) {
    if (!valor) return 'Registro anterior · data indisponível'
    const partida = new Date(valor)
    const hoje = new Date()
    const ontem = new Date(hoje)
    ontem.setDate(hoje.getDate() - 1)
    const dia = partida.toDateString() === hoje.toDateString() ? 'Hoje'
        : partida.toDateString() === ontem.toDateString() ? 'Ontem'
        : partida.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: partida.getFullYear() === hoje.getFullYear() ? undefined : 'numeric' })
    return dia + ', ' + partida.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
}

type Props = {
    registros: (({ modo: 'sabia' } & RegistroDueloIa) | RegistroPartidaSolo)[]
    pagina: number
    mudarPagina: (pagina: number) => void
    abrir: (partida: Props['registros'][number]) => void
    aoVoltar: () => void
}

export default function CartoesExpedicao({ registros, pagina, mudarPagina, abrir, aoVoltar }: Props) {
    const total = registros.length
    const paginas = Math.ceil(total / porPagina)
    const atual = Math.max(1, Math.min(pagina, paginas))
    const inicio = (atual - 1) * porPagina
    const visiveis = registros.slice(inicio, inicio + porPagina)
    return <main className="duelo-historico-cena expedicoes">
        <section className="expedicoes-papel">
            <header>
                <div><h1>Histórico de partidas</h1><p>Suas 10 últimas partidas Solo e contra a SábIA</p></div>
                <button className="botao-retorno" type="button" onClick={aoVoltar}>← Voltar</button>
            </header>
            {total === 0 ? <div className="duelo-historico-vazio">
                <img src="/duelo/icone-cartas-anotacao.png" alt="" />
                <h2>Nenhuma partida registrada</h2><p>As partidas Solo e os duelos concluídos aparecerão aqui.</p>
            </div> : <>
                <ol start={inicio + 1}>
                    {visiveis.map(p => <li key={`${p.modo}-${p.id}`}>
                        {p.modo === 'solo' ? <button type="button" className="expedicao-cartao" data-modo="solo" onClick={() => abrir(p)}>
                            <span><strong>Partida Solo</strong><time dateTime={p.criadoEm}>{data(p.criadoEm)}</time></span>
                            <strong className="expedicao-placar">{p.pontuacaoFinal} pontos</strong>
                            <span><strong>Expedição concluída</strong><small>Modo Solo</small></span>
                            <b aria-hidden="true">→</b>
                        </button> : <button type="button" className="expedicao-cartao" data-modo="sabia" data-resultado={p.vencedor} onClick={() => abrir(p)}>
                            <span><strong>{resultado[p.vencedor]}</strong><time dateTime={p.criadoEm}>{data(p.criadoEm)}</time></span>
                            <strong className="expedicao-placar">Você {p.pontosJogador} × {p.pontosIa} SábIA</strong>
                            <span><strong>{nivel[p.dificuldade]}</strong>
                                {p.bonusValidado && (p.bonusVitoriaXp ?? 0) > 0 && (p.bonusVitoriaMoedas ?? 0) > 0 ? <>
                                    <small>Bônus de vitória: +{p.bonusVitoriaXp} XP · +{p.bonusVitoriaMoedas} moedas</small>
                                    <small>Total recebido: +{p.xpGanho} XP · +{p.moedasGanhas} moedas</small>
                                </> : p.bonusValidado ? <small>Bônus validado · total salvo: +{p.xpGanho} XP · +{p.moedasGanhas} moedas</small>
                                    : p.xpGanho > 0 || p.moedasGanhas > 0 ? <small>Recompensa por pontuação: +{p.xpGanho} XP · +{p.moedasGanhas} moedas</small>
                                        : p.sincronizado ? <small>Sem bônus</small> : <small>Aguardando verificação</small>}
                            </span>
                            <b aria-hidden="true">→</b>
                        </button>}
                    </li>)}
                </ol>
                <footer>
                    <span aria-live="polite">Partidas {inicio + 1}–{inicio + visiveis.length} de {total}</span>
                    {paginas > 1 && <nav aria-label="Páginas do histórico">
                        <button type="button" aria-label="Página anterior" disabled={atual === 1} onClick={() => mudarPagina(atual - 1)}>‹</button>
                        {Array.from({ length: paginas }, (_, i) => <button type="button" key={i}
                            aria-current={atual === i + 1 ? 'page' : undefined} aria-label={`Página ${i + 1}`}
                            onClick={() => mudarPagina(i + 1)}>{i + 1}</button>)}
                        <button type="button" aria-label="Próxima página" disabled={atual === paginas} onClick={() => mudarPagina(atual + 1)}>›</button>
                    </nav>}
                </footer>
            </>}
        </section>
    </main>
}
