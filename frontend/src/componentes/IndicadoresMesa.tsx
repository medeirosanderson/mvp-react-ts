import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import './MesaCompacta.css'
import './JanelasMesa.css'
import { visuaisClimaticos } from '../dados/visuaisClimaticos'
import { efeitosEventos } from '../dados/resumoEventoClimatico'

export function posicaoNoLeque(indice: number, total: number): CSSProperties {
    const distancia = indice - (total - 1) / 2
    return {
        '--angulo': `${distancia * 2.6}deg`,
        '--altura': `${distancia ** 2 * 1.55}px`,
    } as CSSProperties
}

type DadosMesa = {
    objetivo: ReactNode
    aoVoltar: () => void
    aoNovaPartida: () => void | Promise<void>
    pontosSabia?: number
    parcialSabia?: number
    clima: string
    evento: string
    abrirSabia?: () => void
    aoPausar?: (pausado: boolean) => void
    turno: number
    limite: number | null
    pontos: number
    parcial?: number
    energia: number
    ganhoPorTurno: number
}

function ConfiguracaoMesa({ aoVoltar, aoNovaPartida, aoPausar }: Pick<DadosMesa, 'aoVoltar' | 'aoNovaPartida' | 'aoPausar'>) {
    const janela = useRef<HTMLDialogElement>(null)
    const [ajustes, setAjustes] = useState(false)
    const [telaCheia, setTelaCheia] = useState(false)
    const [confirmando, setConfirmando] = useState(false)
    const [ocupado, setOcupado] = useState(false)
    const [erro, setErro] = useState('')

    useEffect(() => {
        function aoPressionar(evento: KeyboardEvent) {
            if (evento.key !== 'Escape' || evento.repeat || evento.defaultPrevented) return
            // O diálogo aberto recebe o Escape nativo para fechar.
            if (document.querySelector('dialog[open]')) return
            if (evento.target instanceof Element && evento.target.closest('input, textarea, select, [contenteditable="true"]')) return
            if (!janela.current || janela.current.closest('[inert]')) return
            evento.preventDefault()
            setTelaCheia(!!document.fullscreenElement)
            janela.current.showModal()
            aoPausar?.(true)
        }
        document.addEventListener('keydown', aoPressionar)
        return () => document.removeEventListener('keydown', aoPressionar)
    }, [aoPausar])

    async function novaPartida() {
        setOcupado(true)
        setErro('')
        try {
            await aoNovaPartida()
            janela.current?.close()
        } catch (e) {
            setErro(e instanceof Error ? e.message : 'Não foi possível iniciar outra partida.')
        } finally {
            setOcupado(false)
        }
    }

    return <div className="mesa-configuracao">
        <button type="button" className="mesa-selo" aria-label="Menu de pausa" aria-haspopup="dialog"
            onClick={() => {
                setTelaCheia(!!document.fullscreenElement)
                janela.current?.showModal()
                aoPausar?.(true)
            }}>
            <img src="/icones/mesa-menu.svg" alt="" />
        </button>
        <dialog className={ajustes ? "ajustes-mesa" : "pausa-mesa"} ref={janela} aria-labelledby="titulo-configuracao-mesa"
            onClick={evento => {
                if (ocupado || evento.target !== evento.currentTarget) return
                const limites = evento.currentTarget.getBoundingClientRect()
                if (evento.clientX < limites.left || evento.clientX > limites.right ||
                    evento.clientY < limites.top || evento.clientY > limites.bottom) evento.currentTarget.close()
            }}
            onCancel={e => { if (ocupado) e.preventDefault() }}
            onClose={() => { aoPausar?.(false); setAjustes(false); setConfirmando(false); setErro('') }}>
            <button type="button" className="fechar-menu-pausa" aria-label="Fechar menu de pausa"
                disabled={ocupado} onClick={() => janela.current?.close()}>×</button>
            {!ajustes ? <>
                <h2 id="titulo-configuracao-mesa">Pausa</h2>
                <div className="pausa-opcoes">
                    <button type="button" onClick={() => janela.current?.close()}>Continuar</button>
                    <button type="button" onClick={() => setAjustes(true)}>Configurações</button>
                    <button type="button" onClick={aoVoltar}>Menu principal</button>
                </div>
            </> : <>
            <img className="mesa-emblema-configuracao" src="/icones/mesa-configuracao.png" alt="" />
            <h2 id="titulo-configuracao-mesa">{confirmando ? 'Nova partida?' : 'Configuração'}</h2>
            <img className="mesa-flor-configuracao" src="/solo/escolha-modo/ornamento-flor-cobre.png" alt="" />
            {confirmando ? <>
                <p>O progresso desta partida será descartado.</p>
                {erro && <p role="alert">{erro}</p>}
                <button className="mesa-selo" type="button" disabled={ocupado}
                    onClick={() => { setConfirmando(false); setErro('') }}>Cancelar</button>
                <button className="mesa-selo" type="button" disabled={ocupado}
                    data-confirmar onClick={() => void novaPartida()}>{ocupado ? 'Aguarde…' : 'Confirmar nova partida'}</button>
            </> : <>
                {document.fullscreenEnabled && <button className="mesa-selo" type="button" onClick={async () => {
                    try {
                        if (document.fullscreenElement) await document.exitFullscreen()
                        else await document.documentElement.requestFullscreen()
                        setTelaCheia(!!document.fullscreenElement)
                        setErro('')
                    } catch { setErro('O navegador não permitiu alterar a tela cheia.') }
                }}>{telaCheia ? 'Sair da tela cheia' : 'Tela cheia'}</button>}
                {erro && <p role="alert">{erro}</p>}
                <button className="mesa-selo" type="button" onClick={() => { setErro(''); setConfirmando(true) }}>Nova partida</button>
                <button className="mesa-selo mesa-voltar" type="button" onClick={() => { setErro(''); setAjustes(false) }}>Voltar</button>
            </>}
            </>}
        </dialog>
    </div>
}

export default function IndicadoresMesa({ objetivo, aoNovaPartida, aoVoltar, pontosSabia, parcialSabia, clima, evento, abrirSabia, aoPausar,
    turno, limite, pontos, parcial, energia, ganhoPorTurno }: DadosMesa) {
    const janelaClima = useRef<HTMLDialogElement>(null)
    const idClima = pontosSabia === undefined ? 'janela-detalhes-clima' : 'janela-detalhes-clima-duelo'
    const paisagem = visuaisClimaticos[evento]
    const icone = ['CALOR', 'CALOR_ESCALDANTE'].includes(evento) ? 'calor'
        : ['SECA_FORTE', 'TEMPO_SECO', 'VENTO_FORTE'].includes(evento) ? 'seca' : 'chuva'
    const placar = parcial === undefined ? `Geral: ${pontos}` : `Parcial atual: ${parcial}`
    const resumoSabia = parcialSabia === undefined ? undefined : `Parcial atual: ${parcialSabia}`
    const reserva = `+${ganhoPorTurno} de energia por turno`
    return <header className="mesa-topo">
        <ConfiguracaoMesa aoPausar={aoPausar} aoNovaPartida={aoNovaPartida} aoVoltar={aoVoltar} />
        <div className="mesa-periodo">
            {objetivo}
            <button type="button" className="mesa-selo mesa-clima" data-clima={icone} aria-controls={idClima} aria-haspopup="dialog" onClick={() => janelaClima.current?.showModal()}>
                <img src={`/icones/mesa-clima-${icone}.png`} alt="" />
                <span>Clima: {clima}</span>
            </button>
            <dialog id={idClima} ref={janelaClima} className="janela-caderno clima-mesa" aria-labelledby="titulo-detalhes-clima">
                <button type="button" className="fechar-caderno" aria-label="Fechar detalhes do clima" onClick={() => janelaClima.current?.close()}>×</button>
                <h2 id="titulo-detalhes-clima">Clima atual</h2>
                <img className="paisagem-clima" src={paisagem?.imagem ?? '/caatinga-entardecer-otimizado.webp'}
                    style={{ objectPosition: paisagem?.posicao }} alt="" />
                <section className="efeito-clima">
                    <img src={`/icones/mesa-clima-${icone}.png`} alt="" />
                    <div><h3>{clima}</h3><p>{efeitosEventos[evento] ?? 'Evento climático ativo neste período.'}</p></div>
                </section>
            </dialog>
            <span className="mesa-selo mesa-turno"><img src="/icones/mesa-turno.png" alt="" />
                Turno {turno}{limite != null && ` de ${limite}`}
            </span>
        </div>
        <div className="mesa-recursos">
            <span className="mesa-selo mesa-pontos" tabIndex={0} aria-label={placar} data-resumo={placar}>
                <img src="/icones/mesa-pontuacao.png" alt="" />{pontos}
            </span>
            {pontosSabia !== undefined && <button type="button" className="mesa-selo mesa-sabia"
                data-resumo={resumoSabia}
                aria-label={`Ver ecossistema da SábIA, ${pontosSabia} pontos`} aria-haspopup="dialog"
                onClick={abrirSabia}>
                <small>SábIA</small> {pontosSabia}
            </button>}
            <span className="mesa-selo mesa-energia" tabIndex={0} aria-label={`${energia} de energia. ${reserva}`} data-resumo={reserva}>
                <img src="/icones/energia-raio-xilogravura.png" alt="" />{energia}
            </span>
        </div>
    </header>
}
