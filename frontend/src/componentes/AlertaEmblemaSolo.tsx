import { useEffect, useRef } from 'react'
import { FAMILIAS_EMBLEMAS_SOLO, type ConquistaEmblemaSolo } from '../dados/emblemasSolo'
import EmblemaSolo from './EmblemaSolo'
import './AlertaEmblemaSolo.css'

const numero = new Intl.NumberFormat('pt-BR')

function motivoDaConquista(conquista: ConquistaEmblemaSolo, nome: string) {
    const valor = numero.format(conquista.marco)
    switch (conquista.familia) {
        case 'pontuacao-partida': return `Você alcançou ${valor} pontos em uma partida.`
        case 'pontuacao-carreira': return `Você acumulou ${valor} pontos ao longo da carreira.`
        case 'predacao-partida': return `Você alimentou predadores ${valor} vezes nesta partida.`
        case 'predacao-carreira': return `A carreira somou ${valor} alimentações de predadores.`
        case 'predadores-diversos': return `Você já alimentou ${valor} espécies diferentes de predadores.`
        case 'partidas-concluidas': return `Você concluiu ${valor} ${conquista.marco === 1 ? 'partida Solo' : 'partidas Solo'}.`
        default: return conquista.marco === 1
            ? `Você concluiu uma partida com a composição de ${nome.replace('Ecossistema de ', '').toLowerCase()}.`
            : `Você concluiu ${valor} partidas com a composição de ${nome.replace('Ecossistema de ', '').toLowerCase()}.`
    }
}

export default function AlertaEmblemaSolo({ conquista, indice, total, aoFechar }: {
    conquista: ConquistaEmblemaSolo
    indice: number
    total: number
    aoFechar: () => void
}) {
    const botaoFechar = useRef<HTMLButtonElement>(null)
    const familia = FAMILIAS_EMBLEMAS_SOLO.find(item => item.id === conquista.familia) ?? FAMILIAS_EMBLEMAS_SOLO[0]
    const proximoMarco = familia.marcos[conquista.etapa]

    useEffect(() => {
        const focoAnterior = document.activeElement
        botaoFechar.current?.focus()
        function teclaEscape(evento: KeyboardEvent) {
            if (evento.key === 'Escape') { evento.preventDefault(); aoFechar() }
        }
        document.addEventListener('keydown', teclaEscape)
        return () => {
            document.removeEventListener('keydown', teclaEscape)
            if (focoAnterior instanceof HTMLElement && focoAnterior.isConnected) focoAnterior.focus()
        }
    }, [aoFechar])

    return <div className="alerta-emblema-cobertura">
        <section className="alerta-emblema-solo" role="dialog" aria-modal="true" aria-labelledby="titulo-alerta-emblema">
            <header className="alerta-emblema-topo">
                <span>CONQUISTA DESBLOQUEADA</span>
                <span>{indice} de {total} avisos</span>
            </header>
            <div className="alerta-emblema-miolo">
                <EmblemaSolo familia={familia.id} etapa={conquista.etapa} marco={conquista.marco} />
                <strong className="alerta-emblema-xp">+20 <small>XP</small></strong>
                <p className="alerta-emblema-etapa">Etapa {conquista.etapa} de {familia.marcos.length} · {familia.categoria === 'pontuacao' ? 'Pontuação' : familia.categoria === 'predacao' ? 'Predação' : familia.categoria === 'composicao' ? 'Composição' : familia.categoria === 'fauna' ? 'Fauna' : 'Partidas'}</p>
                <h1 id="titulo-alerta-emblema">{familia.titulo}</h1>
                <p className="alerta-emblema-motivo">{motivoDaConquista(conquista, familia.titulo)}</p>
                {proximoMarco !== undefined ? <section className="alerta-emblema-proximo" aria-label="Progresso para o próximo marco">
                    <div className="alerta-emblema-alvo">
                        <span>Próximo marco<strong>{numero.format(proximoMarco)} {familia.unidade}</strong></span>
                        <b>Etapa {conquista.etapa + 1}</b>
                    </div>
                    <progress value={Math.min(conquista.valorAtual, proximoMarco)} max={proximoMarco}
                        aria-label={`Progresso em ${familia.titulo}`} />
                    <p><strong>{numero.format(conquista.valorAtual)} / {numero.format(proximoMarco)} {familia.unidade}</strong>
                        <span>Faltam {numero.format(Math.max(0, proximoMarco - conquista.valorAtual))} {familia.unidade}</span></p>
                </section> : <section className="alerta-emblema-proximo alerta-emblema-completo"><strong>Emblema completo</strong><span>Você conquistou todas as etapas.</span></section>}
            </div>
            <footer className="alerta-emblema-rodape">
                <span>{total > 1 ? 'Feche este aviso para ver o próximo.' : 'Volte ao perfil para continuar.'}</span>
                <button ref={botaoFechar} type="button" onClick={aoFechar}>Fechar aviso</button>
            </footer>
        </section>
    </div>
}
