import { useEffect, useRef } from 'react'
import type { CartaObjetivoSolo, DesafiosSoloVisao } from '../tipos/Carta'
import { moedasBaseDaPartidaSolo, xpBaseDaPartidaSolo } from '../dados/progressaoSoloCore.mjs'
import './ObjetivosPartidaSolo.css'

const idsObjetivosMedios = new Set(['PONTOS_17', 'ADICOES_MISTAS', 'CAMPO_ABERTO', 'PREDACAO_2', 'HABITAT_MISTO', 'ADICOES_EQUILIBRADAS', 'FAUNA_TRES_HABITATS', 'PREDADOR_APROVEITADOR'])
const idsObjetivosDificeis = new Set(['PONTOS_25', 'PREDACAO_4', 'CONTRA_CLIMA', 'HABITATS_DIVERSOS', 'HABITAT_COMPLETO', 'ECOSSISTEMA_SEIS_HABITATS', 'CINCO_ADICOES', 'DOIS_PREDADORES'])
const nivelObjetivo = (carta: CartaObjetivoSolo) => {
    if (idsObjetivosMedios.has(carta.id) || carta.valor === 10) return 'medio'
    if (idsObjetivosDificeis.has(carta.id)) return 'dificil'
    return carta.valor === 15 ? 'dificil' : 'facil'
}
const dificuldade = (carta: CartaObjetivoSolo) => nivelObjetivo(carta) === 'medio'
    ? 'Médio' : nivelObjetivo(carta) === 'dificil' ? 'Difícil' : 'Fácil'
const valorDesafio = (carta: CartaObjetivoSolo) => nivelObjetivo(carta) === 'medio'
    ? 10 : nivelObjetivo(carta) === 'dificil' ? 15 : 5
const arteObjetivo = (carta: CartaObjetivoSolo) => `/imagens/desafios/gravura-${nivelObjetivo(carta)}.png`
const comSinal = (valor: number) => valor < 0 ? `−${-valor}` : `+${valor}`

export function EscolhaObjetivoSolo({ bloco, oferta, ocupada, erro, aoEscolher }: {
    bloco: number
    oferta: CartaObjetivoSolo[]
    ocupada: boolean
    erro: string
    aoEscolher: (id: string) => void
}) {
    const dialogo = useRef<HTMLDialogElement>(null)
    useEffect(() => {
        const elemento = dialogo.current
        if (elemento && !elemento.open) elemento.showModal()
    }, [])

    return <dialog ref={dialogo} className="dialogo-alerta-efeito-campo objetivo-solo-escolha"
        aria-labelledby="titulo-escolha-objetivo" onCancel={evento => evento.preventDefault()}>
        <header className="cabecalho-escolha-objetivo">
            <span className="etiqueta-prancheta-objetivo">Prancheta de campo · Bloco {bloco}</span>
            <h2 id="titulo-escolha-objetivo">Qual desafio vai guiar sua estratégia?</h2>
            <p>Escolha uma carta. Você tem 12 turnos neste bloco; se cumprir, ganha pontos. Se falhar, perde o mesmo valor.</p>
        </header>
        <div className="objetivo-solo-oferta">
            {oferta.map((carta, indice) => <button key={carta.id} type="button" disabled={ocupada}
                className="objetivo-solo-carta" data-dificuldade={nivelObjetivo(carta)} onClick={() => aoEscolher(carta.id)}>
                <span className="topo-carta-desafio">
                    <img src={arteObjetivo(carta)} alt="" aria-hidden="true" />
                    <span><small>Desafio {String(indice + 1).padStart(2, '0')}</small><b>{dificuldade(carta)}</b></span>
                </span>
                <strong className="titulo-carta-desafio">{carta.titulo}</strong>
                <span className="descricao-carta-desafio">{carta.descricao}</span>
                <span className="prazo-carta-desafio"><small>Prazo</small><b>Fim do bloco {bloco} · 12 turnos</b></span>
                <span className="pontos-carta-desafio">
                    <b>{comSinal(valorDesafio(carta))} se cumprir</b><span>{comSinal(-valorDesafio(carta))} se falhar</span>
                </span>
                <span className="acao-carta-desafio">Escolher este desafio <span aria-hidden="true">→</span></span>
            </button>)}
        </div>
        {ocupada && <p className="estado-escolha-objetivo" role="status">Registrando escolha…</p>}
        {erro && <p className="erro-escolha-objetivo" role="alert">{erro}</p>}
        <p className="rodape-escolha-objetivo">Você escolhe o objetivo que combina com a estratégia do seu baralho.</p>
    </dialog>
}

export function ProgressoObjetivoSolo({ desafio, limite }: { desafio: DesafiosSoloVisao; limite: number | null }) {
    const dialogo = useRef<HTMLDialogElement>(null)
    const carta = desafio.escolhido
    const resultadosAnteriores = desafio.resultados
    if (!carta && resultadosAnteriores.length === 0) return null
    const faltam = carta ? Math.max(0, carta.meta - desafio.progresso) : 0

    return <div className="objetivos-flutuantes-historia">
        <button type="button" aria-haspopup="dialog" aria-controls="janela-objetivo-solo"
            onClick={() => dialogo.current?.showModal()}>
            {desafio.cumprido ? '✓ Objetivos' : carta ? 'Objetivo' : 'Objetivos'}
        </button>
        <dialog ref={dialogo} id="janela-objetivo-solo" aria-labelledby="titulo-objetivo-solo"
            className="dialogo-alerta-efeito-campo dialogo-objetivos-historia objetivo-solo-progresso">
            <button type="button" className="fechar-alerta-efeito-campo botao-fechar-padronizado" aria-label="Fechar objetivo"
                onClick={() => dialogo.current?.close()}>×</button>
            <h2 id="titulo-objetivo-solo">Objetivos da partida</h2>
            {carta && <section className="objetivo-solo-status objetivo-solo-atual" aria-labelledby="titulo-objetivo-atual">
                <div className="objetivo-solo-status-topo"><span>Objetivo atual</span><strong className={desafio.cumprido ? 'concluido' : 'em-andamento'}>{desafio.cumprido ? 'Concluído' : 'Em andamento'}</strong></div>
                <h3 id="titulo-objetivo-atual">{carta.titulo}</h3>
                <p>{carta.descricao}</p>
                <p className="objetivo-solo-dificuldade">{dificuldade(carta)} · {comSinal(valorDesafio(carta))} ao concluir · {comSinal(-valorDesafio(carta))} se falhar</p>
                <progress value={desafio.progresso} max={carta.meta} aria-label="Progresso do objetivo atual" />
                <p className="objetivo-solo-contagem">{desafio.cumprido
                    ? `Meta atingida · ${desafio.progresso} de ${carta.meta}`
                    : faltam === 0 ? `${desafio.progresso} de ${carta.meta} · encerre o turno para confirmar`
                        : `${desafio.progresso} de ${carta.meta} · faltam ${faltam} ${faltam === 1 ? 'etapa' : 'etapas'} · até o fim do turno ${limite ?? 'final'} do bloco`}</p>
            </section>}
            {resultadosAnteriores.length > 0 && <section className="objetivo-solo-historico" aria-label="Objetivos anteriores">
                <h3>{carta ? 'Objetivo anterior' : 'Objetivos anteriores'}</h3>
                {resultadosAnteriores.map(resultado => <article key={resultado.bloco} className="objetivo-solo-status objetivo-solo-anterior">
                    <div className="objetivo-solo-status-topo"><span>Bloco {resultado.bloco}</span><strong className={resultado.cumprido ? 'concluido' : 'falhou'}>{resultado.cumprido ? 'Concluído' : 'Não concluído'}</strong></div>
                    <h4>{resultado.carta.titulo}</h4>
                    <p>{resultado.carta.descricao}</p>
                    <progress value={resultado.progresso} max={resultado.carta.meta} aria-label={`Progresso do objetivo do bloco ${resultado.bloco}`} />
                    <p className="objetivo-solo-contagem">{resultado.progresso} de {resultado.carta.meta} · {comSinal(resultado.ajuste)} pontos</p>
                </article>)}
            </section>}
        </dialog>
    </div>
}

export function ResultadoObjetivosSolo({ pontos, resultados }: {
    pontos: number
    resultados: DesafiosSoloVisao['resultados']
}) {
    const base = pontos - resultados.reduce((total, r) => total + r.ajuste, 0)
    return <div className="objetivo-solo-resultado">
        <div className="objetivo-solo-barra" aria-hidden="true">
            <i style={{ flexGrow: Math.abs(base) }} />
            {resultados.map(r => <i key={r.bloco} className={r.cumprido ? 'ganho' : 'perda'}
                style={{ flexGrow: Math.abs(r.ajuste) }} />)}
        </div>
        <ul>
            <li><span>Ecossistema</span><strong>{base} pontos</strong></li>
            {resultados.map(r => <li key={r.bloco}>
                <span>Bloco {r.bloco} · {r.carta.titulo}</span>
                <strong className={r.cumprido ? 'ganho' : 'perda'}>{comSinal(r.ajuste)} pontos</strong>
            </li>)}
        </ul>
        <p><strong>{xpBaseDaPartidaSolo(pontos)} XP</strong> · <strong>{moedasBaseDaPartidaSolo(pontos)} moedas</strong></p>
    </div>
}
