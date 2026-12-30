import { useState } from 'react'
import './TelaEscolhaModoSolo.css'

export default function TelaEscolhaModoSolo({ nome, temPartida, temDuelo, aoNovoDuelo, aoRanqueado, aoDuelo, aoAbandonarPartida, aoVoltar }: {
    nome: string
    temPartida: boolean
    temDuelo: boolean
    aoNovoDuelo: () => void
    aoRanqueado: () => void
    aoDuelo: () => void
    aoAbandonarPartida: () => Promise<void>
    aoVoltar: () => void
}) {
    const [modo, setModo] = useState<'solo' | 'duelo' | null>(null)
    const [abandonando, setAbandonando] = useState(false)
    const [erroAbandono, setErroAbandono] = useState('')
    async function confirmarAbandono() {
        setAbandonando(true)
        setErroAbandono('')
        try {
            if (modo === 'solo') {
                await aoAbandonarPartida()
                aoRanqueado()
            } else {
                aoNovoDuelo()
                aoDuelo()
            }
        } catch (erro) {
            setErroAbandono(erro instanceof Error ? erro.message : 'Não foi possível abandonar a partida.')
        } finally {
            setAbandonando(false)
        }
    }
    return <main className="escolha-modo-solo">
        <div className="paisagem-fundo-inicial" aria-hidden="true" />
        <section className="escolha-modo-solo-painel" aria-labelledby="titulo-escolha-modo">
            <header className="escolha-modo-solo-cabecalho"><span className="escolha-modo-solo-marca"><img src="/solo/escolha-modo/ornamento-flor-cobre.png" alt="" aria-hidden="true" />BiOsDeck</span><button className="botao-retorno" type="button" onClick={aoVoltar}>← Voltar</button></header>
            <div className="escolha-modo-solo-titulos">
                <p className="escolha-modo-solo-etapa">Preparação inicial · {nome}</p>
                <h1 id="titulo-escolha-modo">Escolha sua partida</h1>
            </div>
            <div className="escolha-modo-solo-opcoes">
                <button className="escolha-modo-solo-opcao" type="button" onClick={temPartida ? () => setModo('solo') : aoRanqueado}>
                    <span className="escolha-modo-solo-ilustracao"><img src="/solo/escolha-modo/cartas-solo-ranqueado.webp" alt="" aria-hidden="true" /></span>
                    <span className="escolha-modo-solo-separador" aria-hidden="true" />
                    <span className="escolha-modo-solo-texto"><strong>Solo Ranqueado</strong>
                        <span>{temPartida ? 'Continuar a partida do perfil' : 'Jogar com o baralho do perfil'} · vale para o ranking</span></span>
                    <b aria-hidden="true">→</b>
                </button>
                <button className="escolha-modo-solo-opcao" type="button" onClick={temDuelo ? () => setModo('duelo') : aoDuelo}>
                    <span className="escolha-modo-solo-ilustracao"><img src="/solo/escolha-modo/cartas-duelo-sabia.webp" alt="" aria-hidden="true" /></span>
                    <span className="escolha-modo-solo-separador" aria-hidden="true" />
                    <span className="escolha-modo-solo-texto"><strong>Duelo contra SábIA</strong>
                        <span>{temDuelo ? 'Continuar o duelo do perfil' : 'Dois ecossistemas e uma pilha compartilhada'} · sem ranking</span></span>
                    <b aria-hidden="true">→</b>
                </button>
            </div>
        </section>
        {modo && <dialog className="escolha-modo-solo-dialogo" aria-labelledby="titulo-retomar"
            ref={elemento => { if (elemento && !elemento.open) elemento.showModal() }}
            onCancel={e => { if (abandonando) e.preventDefault() }}
            onClose={() => { setModo(null); setErroAbandono('') }}>
            <h2 id="titulo-retomar">{modo === 'solo' ? 'Solo Ranqueado' : 'Duelo contra a SábIA'}</h2>
            <p>Você tem uma partida em andamento. Iniciar uma nova apagará o progresso desta partida.</p>
            {erroAbandono && <p role="alert">{erroAbandono}</p>}
            <div>
                <button type="button" disabled={abandonando} onClick={modo === 'solo' ? aoRanqueado : aoDuelo}>Continuar partida</button>
                <button className="botao-retorno" type="button" disabled={abandonando} onClick={e => e.currentTarget.closest('dialog')?.close()}>Voltar</button>
                <button type="button" disabled={abandonando} onClick={confirmarAbandono}>{abandonando ? 'Aguarde…' : 'Iniciar nova partida'}</button>
            </div>
        </dialog>}
    </main>
}
