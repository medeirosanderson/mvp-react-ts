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

function LinhaObjetivo({ carta, progresso, cumprido, anterior, detalhe }: {
    carta: CartaObjetivoSolo; progresso: number; cumprido: boolean; anterior?: boolean; detalhe: string
}) {
    const valor = valorDesafio(carta)
    return <article className="linha-objetivo" data-atual={!anterior}>
        <img src={arteObjetivo(carta)} alt={dificuldade(carta)} />
        <div>
            <h3>{carta.titulo}</h3>
            <p>{carta.descricao}</p>
            <small>{dificuldade(carta)} · {!anterior && `+${valor} ao concluir · −${valor} se falhar · `}{detalhe}</small>
            <div className="meta-objetivo">
                {carta.meta <= 10 ? <span aria-hidden="true">{Array.from({ length: carta.meta }, (_, i) =>
                    <i key={i} data-feito={i < progresso} />)}</span>
                    : <progress aria-label={carta.titulo} max={carta.meta} value={progresso} />}
                <b>{progresso} / {carta.meta}</b>
            </div>
        </div>
        <strong data-resultado={cumprido ? 'sucesso' : anterior ? 'falha' : 'ativo'}>
            {cumprido ? 'Concluído' : anterior ? 'Não concluído' : 'Em andamento'}
        </strong>
    </article>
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
            <img src="/icones/mesa-objetivo.png" alt="" />
            {desafio.cumprido ? '✓ Objetivos' : carta ? 'Objetivo' : 'Objetivos'}
        </button>
        <dialog ref={dialogo} id="janela-objetivo-solo" aria-labelledby="titulo-objetivo-solo"
            className="janela-caderno objetivos-mesa">
            <button type="button" className="fechar-caderno" aria-label="Fechar objetivo"
                onClick={() => dialogo.current?.close()}>×</button>
            <h2 id="titulo-objetivo-solo">Objetivos da partida</h2>
            {carta && <LinhaObjetivo carta={carta} progresso={desafio.progresso} cumprido={desafio.cumprido}
                detalhe={desafio.cumprido ? 'Meta atingida' : faltam === 0 ? 'Encerre o turno para confirmar' : `Até o turno ${limite ?? 'final'} do bloco`} />}
            {resultadosAnteriores.map(r => <LinhaObjetivo key={r.bloco} carta={r.carta} progresso={r.progresso}
                cumprido={r.cumprido} anterior detalhe={`Bloco ${r.bloco} · ${comSinal(r.ajuste)} pontos`} />)}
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
