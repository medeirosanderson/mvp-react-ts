import { useEffect, useRef, useState } from 'react'
import { arteAtlasVale, iconesAtlasVale, marcadoresAtlas } from '../dados/atlasVale'
import { inicioHub, locaisHub } from '../dados/mapaHub'
import { criarSomDoVale } from '../servicos/somDoVale'
import type { IdLocalHub } from '../dados/mapaHub'
import './TelaHub.css'

type Props = {
    pausado: boolean
    aoEntrar: (local: IdLocalHub) => void
    aoSalvar: () => void
    aoBaralho: () => void
    aoSolo: () => void
    nomeCampanha: string
    pontosPesquisa: number
}
function IconeDestino({ id }: { id: IdLocalHub }) {
    return <svg viewBox="0 0 24 24" aria-hidden="true"><use href={`${iconesAtlasVale}#${id}`} /></svg>
}

export default function TelaHub(props: Props) {
    const atuais = useRef(props)
    atuais.current = props
    const som = useRef<ReturnType<typeof criarSomDoVale> | null>(null)
    const [somAtivo, setSomAtivo] = useState(false)
    const [somIndisponivel, setSomIndisponivel] = useState(false)
    const [destinoEmDestaque, setDestinoEmDestaque] = useState<IdLocalHub | null>(null)

    useEffect(() => () => {
        som.current?.parar()
        som.current = null
    }, [])

    useEffect(() => {
        const atualizarVolume = () => som.current?.silenciar(props.pausado || document.hidden)
        atualizarVolume()
        document.addEventListener('visibilitychange', atualizarVolume)
        return () => document.removeEventListener('visibilitychange', atualizarVolume)
    }, [props.pausado])

    async function alternarSom() {
        if (som.current) {
            som.current.parar()
            som.current = null
            setSomAtivo(false)
            return
        }
        setSomIndisponivel(false)
        let ambiente: ReturnType<typeof criarSomDoVale>
        try {
            ambiente = criarSomDoVale()
        } catch {
            setSomIndisponivel(true)
            return
        }
        som.current = ambiente
        setSomAtivo(true)
        try {
            const { x, y } = inicioHub
            ambiente.posicionar(x, y)
            await ambiente.ligar()
            if (som.current === ambiente) ambiente.silenciar(atuais.current.pausado || document.hidden)
        } catch {
            if (som.current !== ambiente) return
            ambiente.parar()
            som.current = null
            setSomAtivo(false)
            setSomIndisponivel(true)
        }
    }

    return <main className="hub-tela">
        <div className="hub-atlas">
            <header className="hub-cabecalho">
                <span className="hub-marca">BiOsDeck</span>
                <div className="hub-acoes">
                    {props.nomeCampanha && <span className="hub-nome-campanha">{props.nomeCampanha}</span>}
                    <strong className="hub-saldo" aria-label={`${props.pontosPesquisa} Pontos de Pesquisa`} title="Pontos de Pesquisa"><span aria-hidden="true">✦</span> {props.pontosPesquisa} PP</strong>
                    <button type="button" onClick={props.aoBaralho}>Baralho</button>
                    <button type="button" onClick={props.aoSalvar}>Salvar</button>
                    <button type="button" onClick={props.aoSolo}>Modo Solo</button>
                </div>
            </header>
            <section className="hub-palco" aria-label="Mapa do Vale do Sapoti">
                <div className="hub-ilustracao">
                    <h1 className="hub-titulo-acessivel">Vale do Sapoti</h1>
                    <img src={arteAtlasVale} width="1671" height="941" alt="" />
                    {locaisHub.map(({ id, nome }) => {
                        const { x, y, cor } = marcadoresAtlas[id]
                        return <button key={id} type="button" className={destinoEmDestaque === id ? 'hub-pin em-destaque' : 'hub-pin'}
                            aria-label={nome} title={nome} disabled={props.pausado}
                            style={{ left: `${x}%`, top: `${y}%` }}
                            onClick={() => props.aoEntrar(id)}>
                            <span className="hub-emblema" style={{ backgroundColor: cor }}><IconeDestino id={id} /></span>
                        </button>
                    })}
                </div>
            </section>
            <nav className="hub-legenda" aria-label="Destinos do Vale do Sapoti">
                {locaisHub.map(({ id, nome }) => <button key={id} type="button" disabled={props.pausado}
                    onPointerEnter={() => setDestinoEmDestaque(id)} onPointerLeave={() => setDestinoEmDestaque(null)}
                    onFocus={() => setDestinoEmDestaque(id)} onBlur={() => setDestinoEmDestaque(null)}
                    onClick={() => props.aoEntrar(id)}>
                    <span className="hub-emblema" style={{ backgroundColor: marcadoresAtlas[id].cor }}><IconeDestino id={id} /></span>
                    <span>{nome}</span>
                </button>)}
            </nav>
            <div className="hub-controles">
                <button type="button" className="hub-som" aria-label={somAtivo ? 'Desligar som ambiente' : 'Ligar som ambiente'} title={somAtivo ? 'Desligar som ambiente' : 'Ligar som ambiente'} aria-pressed={somAtivo} onClick={() => void alternarSom()}>
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M3 9h4l5-4v14l-5-4H3z" />
                        {somAtivo ? <path d="M15 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14" /> : <path d="m16 9 6 6m0-6-6 6" />}
                    </svg>
                </button>
                {somIndisponivel && <span role="status">Som indisponível</span>}
            </div>
        </div>
    </main>
}
