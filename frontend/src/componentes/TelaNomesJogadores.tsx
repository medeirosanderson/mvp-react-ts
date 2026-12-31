import CampoNomeJogador from './CampoNomeJogador'
import { useEffect, useState } from 'react'
import { buscarEstadoJogoSoloApi, buscarPartidaApi, consultarStatusApi, criarPartidaApi } from '../servicos/api'
import { podeContinuarPartidaSolo } from '../dados/estadoPartidaSolo'
import './TelasInicio.css'

type PropriedadesTelaNomesJogadores = {
    nomeJogador: string
    aoAlterarNomeJogador: (nome: string) => void
    aoVoltarAoMenu: () => void
    idPartida: number | null
    aoComecar: (idPartida: number) => void
}

export default function TelaNomesJogadores({
    nomeJogador,
    idPartida,
    aoAlterarNomeJogador,
    aoVoltarAoMenu,
    aoComecar,
}: PropriedadesTelaNomesJogadores) {
    const [statusApi, setStatusApi] = useState('Consultando o backend...')
    const [salvandoPartida, setSalvandoPartida] = useState(false)
    const [erroPartida, setErroPartida] = useState('')
    const [partidaConcluida, setPartidaConcluida] = useState(false)
    const [verificandoPartida, setVerificandoPartida] = useState(false)

    useEffect(() => {
        consultarStatusApi()
            .then((resposta) => setStatusApi(resposta.mensagem))
            .catch(() => setStatusApi('Não foi possível conectar ao backend.'))
    }, [])

    useEffect(() => {
        if (idPartida === null) {
            setPartidaConcluida(false)
            setVerificandoPartida(false)
            return
        }
        let ativo = true
        setVerificandoPartida(true)
        buscarEstadoJogoSoloApi(idPartida)
            .then((estado) => { if (ativo) setPartidaConcluida(estado.jogoConcluido) })
            .catch(() => { if (ativo) setPartidaConcluida(false) })
            .finally(() => { if (ativo) setVerificandoPartida(false) })
        return () => { ativo = false }
    }, [idPartida])

    async function iniciarPartida(novaPartida: boolean) {
        setSalvandoPartida(true)
        setErroPartida('')

        try {
            if (!novaPartida && podeContinuarPartidaSolo(idPartida, partidaConcluida)) {
                const partidaAnterior = await buscarPartidaApi(idPartida)
                aoAlterarNomeJogador(partidaAnterior.nomeJogador)
                aoComecar(idPartida)
                return
            }
            const partidaCriada = await criarPartidaApi({ nomeJogador })
            aoComecar(partidaCriada.id)
        } catch {
            setErroPartida('Não foi possível salvar a partida. Verifique se o backend está ativo.')
        } finally {
            setSalvandoPartida(false)
        }
    }

    return (
        <main className="tela-inicial tela-nomes">
            <div className="paisagem-fundo-inicial" aria-hidden="true" />
            <section className="painel-inicial painel-nomes" aria-labelledby="titulo-inicio">
                <button className="voltar-menu-solo" type="button" onClick={aoVoltarAoMenu}>← Voltar</button>
                <span className="sobretitulo-solo">MODO SOLO · CAATINGA</span>
                <h1 id="titulo-inicio" className="titulo-logo-solo"><img src="/branding/biosdeck-logo-xilogravura-verde-cobre-folhas-verdes.webp" alt="BiOsDeck" /></h1>
                <p className="texto-inicial">Construa um ecossistema da Caatinga usando fauna, vegetação e clima a seu favor.</p>

                <CampoNomeJogador
                    id="jogador-1"
                    rotulo="Seu nome"
                    nome={nomeJogador}
                    bloqueado={false}
                    aoAlterar={aoAlterarNomeJogador}
                />

                {statusApi.startsWith('Não foi possível') && <p className="erro-inicial" role="status">{statusApi}</p>}

                {erroPartida && <p className="erro-inicial" role="alert">{erroPartida}</p>}
                <button className="botao-inicial" type="button" onClick={() => void iniciarPartida(true)} disabled={salvandoPartida || !nomeJogador.trim()}>
                    {salvandoPartida ? 'Preparando…' : 'Nova partida'}
                    <span aria-hidden="true">→</span>
                </button>
                {podeContinuarPartidaSolo(idPartida, partidaConcluida) && <button className="botao-secundario-inicial botao-continuar-solo" type="button" onClick={() => void iniciarPartida(false)} disabled={salvandoPartida || verificandoPartida}>
                    {verificandoPartida ? 'Verificando partida…' : 'Continuar partida'}
                </button>}
            </section>
        </main>
    )
}
