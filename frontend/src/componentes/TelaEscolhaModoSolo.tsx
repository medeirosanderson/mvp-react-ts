import { useState } from 'react'
import './TelaEscolhaModoSolo.css'

export default function TelaEscolhaModoSolo({ nome, temPartida, aoRanqueado, aoDuelo, aoAbandonarPartida, aoVoltar }: {
    nome: string
    temPartida: boolean
    aoRanqueado: () => void
    aoDuelo: () => void
    aoAbandonarPartida: () => Promise<void>
    aoVoltar: () => void
}) {
    const [confirmandoAbandono, setConfirmandoAbandono] = useState(false)
    const [abandonando, setAbandonando] = useState(false)
    const [erroAbandono, setErroAbandono] = useState('')
    async function confirmarAbandono() {
        setAbandonando(true)
        setErroAbandono('')
        try {
            await aoAbandonarPartida()
            setConfirmandoAbandono(false)
        } catch (erro) {
            setErroAbandono(erro instanceof Error ? erro.message : 'Não foi possível abandonar a partida.')
        } finally {
            setAbandonando(false)
        }
    }
    return <main className="escolha-modo-solo">
        <div className="paisagem-fundo-inicial" aria-hidden="true" />
        <section className="escolha-modo-solo-painel" aria-labelledby="titulo-escolha-modo">
            <header className="escolha-modo-solo-cabecalho"><span className="escolha-modo-solo-marca"><img src="/solo/escolha-modo/ornamento-flor-cobre.png" alt="" aria-hidden="true" />BiOsDeck</span><button type="button" onClick={aoVoltar}>← Voltar</button></header>
            <div className="escolha-modo-solo-titulos">
                <p className="escolha-modo-solo-etapa">Preparação inicial · {nome}</p>
                <h1 id="titulo-escolha-modo">Escolha sua partida</h1>
            </div>
            <div className="escolha-modo-solo-opcoes">
                <button className="escolha-modo-solo-opcao" type="button" onClick={aoRanqueado}>
                    <span className="escolha-modo-solo-ilustracao"><img src="/solo/escolha-modo/cartas-solo-ranqueado.webp" alt="" aria-hidden="true" /></span>
                    <span className="escolha-modo-solo-separador" aria-hidden="true" />
                    <span className="escolha-modo-solo-texto"><strong>Solo Ranqueado</strong>
                        <span>{temPartida ? 'Continuar a partida do perfil' : 'Jogar com o baralho do perfil'} · vale para o ranking</span></span>
                    <b aria-hidden="true">→</b>
                </button>
                <button className="escolha-modo-solo-opcao" type="button" onClick={aoDuelo}>
                    <span className="escolha-modo-solo-ilustracao"><img src="/solo/escolha-modo/cartas-duelo-sabia.webp" alt="" aria-hidden="true" /></span>
                    <span className="escolha-modo-solo-separador" aria-hidden="true" />
                    <span className="escolha-modo-solo-texto"><strong>Duelo contra SábIA</strong>
                        <span>Dois ecossistemas e uma pilha compartilhada · sem ranking</span></span>
                    <b aria-hidden="true">→</b>
                </button>
            </div>
            {temPartida && <div className="escolha-modo-solo-abandono"><span>Quer iniciar outra partida ranqueada?</span><button type="button" onClick={() => setConfirmandoAbandono(true)}>Abandonar partida</button></div>}
        </section>
        {confirmandoAbandono && <div className="escolha-modo-solo-sobreposicao"><section role="dialog" aria-modal="true" aria-labelledby="titulo-abandono-escolha" className="escolha-modo-solo-dialogo"><h2 id="titulo-abandono-escolha">Abandonar partida atual?</h2><p>O progresso desta partida ranqueada será descartado. Depois, você poderá começar uma nova.</p>{erroAbandono && <p role="alert" className="escolha-modo-solo-erro">{erroAbandono}</p>}<div><button type="button" disabled={abandonando} onClick={() => setConfirmandoAbandono(false)}>Manter partida</button><button type="button" disabled={abandonando} onClick={() => void confirmarAbandono()}>{abandonando ? 'Abandonando…' : 'Abandonar e começar outra'}</button></div></section></div>}
    </main>
}
