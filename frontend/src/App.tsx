import { registrarPartidaSolo } from './dados/emblemasSolo'
import { sincronizarResultadosIa } from './servicos/resultadosIa'
import { useEffect, useState } from 'react'
import './App.css'
import ModoHistoria from './componentes/ModoHistoria'
import TelaPainelPerfilSolo from './componentes/TelaPainelPerfilSolo'
import TelaPerfisSolo from './componentes/TelaPerfisSolo'
import TelaDesafiosSolo from './componentes/TelaDesafiosSolo'
import TelaRankingSolo from './componentes/TelaRankingSolo'
import TelaLojaSolo from './componentes/TelaLojaSolo'
import TelaBaralhosSolo from './componentes/TelaBaralhosSolo'
import TelaPreparacao from './componentes/TelaPreparacao'
import TelaBibliotecaCombos from './componentes/TelaBibliotecaCombos'
import TelaEscolhaModoSolo from './componentes/TelaEscolhaModoSolo'
import TelaDueloIA, { chaveDuelo, lerDuelo } from './componentes/TelaDueloIA'
import TelaHistoricoDueloIA from './componentes/TelaHistoricoDueloIA'
import type { PerfilSolo } from './dados/perfisSolo'
import { migrarPresetsSolo } from './dados/baralhosSolo'
import { abandonarPartidaSoloApi } from './servicos/api'
import TelaAcessoConta from './componentes/TelaAcessoConta'
import { consultarSessaoContaApi, sairContaApi, type ContaSessao } from './servicos/contasApi'
import './componentes/BotaoFecharPadronizado.css'

const CHAVE_PERFIS_CONTA = 'biosdeck.perfisConta.v1'

function App() {
    const [conta, setConta] = useState<ContaSessao | null>(null)
    const [sessaoConsultada, setSessaoConsultada] = useState(false)
    const [modoSoloAberto, setModoSoloAberto] = useState(false)
    const [perfil, setPerfil] = useState<PerfilSolo | null>(null)
    const [preparacaoAberta, setPreparacaoAberta] = useState(false)
    const [modoRanqueadoEscolhido, setModoRanqueadoEscolhido] = useState(false)
    const [modoDueloAberto, setModoDueloAberto] = useState(false)
    const [desafiosAbertos, setDesafiosAbertos] = useState(false)
    const [baralhosAbertos, setBaralhosAbertos] = useState(false)
    const [lojaAberta, setLojaAberta] = useState(false)
    const [rankingAberto, setRankingAberto] = useState(false)
    const [historicoDueloAberto, setHistoricoDueloAberto] = useState(false)
    const [cartaBibliotecaId, setCartaBibliotecaId] = useState<string | null>(null)
    const idPartida = perfil?.partidaEmAndamentoId ?? null

    function entrarNaConta(contaAtiva: ContaSessao) {
        setConta(contaAtiva)
        setModoSoloAberto(true)
        try {
            const dados: unknown = JSON.parse(localStorage.getItem(CHAVE_PERFIS_CONTA) ?? '[]')
            const perfis: PerfilSolo[] = Array.isArray(dados) ? dados : []
            const existente = perfis.find(item => typeof item?.nome === 'string'
                && item.nome.toLocaleLowerCase('pt-BR') === contaAtiva.nick.toLocaleLowerCase('pt-BR'))
            setPerfil(existente ?? null)
        } catch {
            setPerfil(null)
        }
    }

    useEffect(() => {
        let ativo = true
        void consultarSessaoContaApi()
            .then(contaAtiva => { if (ativo && contaAtiva) entrarNaConta(contaAtiva) })
            .catch(() => { if (ativo) setConta(null) })
            .finally(() => { if (ativo) setSessaoConsultada(true) })
        return () => { ativo = false }
    }, [])

    useEffect(() => {
        if (!conta) return
        const sincronizar = () => { void sincronizarResultadosIa(conta.id).then(() => {
            try {
                const perfis: PerfilSolo[] = JSON.parse(localStorage.getItem(CHAVE_PERFIS_CONTA) ?? '[]')
                if (Array.isArray(perfis)) setPerfil(atual => atual ? perfis.find(item => item.id === atual.id) ?? atual : atual)
            } catch { /* Perfil em memória segue válido se o cache estiver indisponível. */ }
        }) }
        sincronizar()
        window.addEventListener('online', sincronizar)
        const intervalo = window.setInterval(sincronizar, 30000)
        return () => { window.removeEventListener('online', sincronizar); window.clearInterval(intervalo) }
    }, [conta])

    async function encerrarSessao() {
        await sairContaApi()
        voltarAoCentro()
        setConta(null)
    }

    function voltarAoCentro() {
        setPreparacaoAberta(false)
        setModoRanqueadoEscolhido(false)
        setModoDueloAberto(false)
        setRankingAberto(false)
        setHistoricoDueloAberto(false)
        setLojaAberta(false)
        setBaralhosAbertos(false)
        setDesafiosAbertos(false)
        setModoSoloAberto(true)
        setPerfil(null)
    }

    function atualizarPerfilSolo(atualizado: PerfilSolo) {
        try {
            const perfis: unknown = JSON.parse(localStorage.getItem(CHAVE_PERFIS_CONTA) ?? '[]')
            if (Array.isArray(perfis)) localStorage.setItem(CHAVE_PERFIS_CONTA, JSON.stringify(
                perfis.map(item => item?.id === atualizado.id ? atualizado : item)
            ))
        } catch { /* O perfil em memória continua disponível durante a sessão. */ }
        setPerfil(atualizado)
    }

    function atualizarPerfilLoja(atualizado: PerfilSolo) {
        const perfis: PerfilSolo[] = JSON.parse(localStorage.getItem(CHAVE_PERFIS_CONTA) ?? '[]')
        if (!Array.isArray(perfis) || !perfis.some(item => item.id === atualizado.id)) throw new Error('Perfil não encontrado para salvar a compra.')
        localStorage.setItem(CHAVE_PERFIS_CONTA, JSON.stringify(perfis.map(item => item.id === atualizado.id ? atualizado : item)))
        setPerfil(atualizado)
    }

    async function abandonarPartidaNaEscolha() {
        if (perfil?.partidaEmAndamentoId == null) return
        await abandonarPartidaSoloApi(perfil.partidaEmAndamentoId)
        atualizarPerfilSolo({ ...perfil, partidaEmAndamentoId: undefined })
    }

    if (!sessaoConsultada) return <main className="tela-acesso-conta tela-carregando-acesso">
        <section className="painel-acesso-conta" aria-live="polite">
            <img className="logo-acesso-conta" src="/branding/biosdeck-logo-menu-inicial.png" alt="BiOsDeck" />
            <p className="descricao-acesso-conta">Verificando sua conta…</p>
        </section>
    </main>

    if (!conta) return <TelaAcessoConta aoAutenticar={entrarNaConta} />

    return <>
        <div hidden={modoSoloAberto}>
            <ModoHistoria ativo={!modoSoloAberto} contaNick={conta.nick} aoSair={() => void encerrarSessao()}
                aoAbrirModoSolo={() => setModoSoloAberto(true)} />
        </div>
        {modoSoloAberto && !perfil && <TelaPerfisSolo
            aoVoltar={() => void encerrarSessao()}
            aoContinuar={setPerfil}
            aoExcluir={() => undefined}
            nickConta={conta.nick}
        />}
        {modoSoloAberto && perfil && (historicoDueloAberto ? (
            <TelaHistoricoDueloIA contaId={conta.id} perfilId={perfil.id} aoVoltar={() => setHistoricoDueloAberto(false)} />
        ) : rankingAberto ? (
            <TelaRankingSolo perfil={perfil} aoVoltar={() => setRankingAberto(false)} />
        ) : lojaAberta ? (
            <TelaLojaSolo perfil={perfil} aoVoltar={() => setLojaAberta(false)} aoAtualizarPerfil={atualizarPerfilLoja} aoAbrirBiblioteca={setCartaBibliotecaId} />
        ) : baralhosAbertos ? (
            <TelaBaralhosSolo aoAbrirLoja={() => setLojaAberta(true)} aoAbrirBiblioteca={setCartaBibliotecaId} perfil={perfil} aoVoltar={() => setBaralhosAbertos(false)}
                aoAtualizarPerfil={perfilAtualizado => atualizarPerfilSolo({ ...perfilAtualizado, ...migrarPresetsSolo(perfilAtualizado) })} />
        ) : desafiosAbertos ? (
            <TelaDesafiosSolo perfil={perfil} aoVoltar={() => setDesafiosAbertos(false)} />
        ) : preparacaoAberta ? (
            modoDueloAberto ? <TelaDueloIA novaAposResultado contaId={conta.id} perfilId={perfil.id}
                aoVoltar={() => setModoDueloAberto(false)}
                aoMenuPrincipal={() => { setModoDueloAberto(false); setPreparacaoAberta(false) }} /> :
            !modoRanqueadoEscolhido ? <TelaEscolhaModoSolo nome={perfil.nome} temPartida={idPartida !== null}
                temDuelo={['preparacao', 'jogo'].includes(lerDuelo(chaveDuelo(conta.id, perfil.id))?.fase ?? '')}
                aoNovoDuelo={() => localStorage.removeItem(chaveDuelo(conta.id, perfil.id))}
                aoRanqueado={() => setModoRanqueadoEscolhido(true)}
                aoDuelo={() => setModoDueloAberto(true)}
                aoAbandonarPartida={abandonarPartidaNaEscolha}
                aoVoltar={() => setPreparacaoAberta(false)} /> :
            <TelaPreparacao
                aoNovaPartida={abandonarPartidaNaEscolha}
                idPartida={idPartida}
                aoVoltar={() => setModoRanqueadoEscolhido(false)}
                aoVoltarAoCentroPesquisa={() => { setModoRanqueadoEscolhido(false); setPreparacaoAberta(false) }}
                perfilSolo={perfil}
                aoResultadoSolo={estado => {
                    const xp = Number(perfil.xp) || 0
                    const ganho = registrarPartidaSolo(perfil.id, estado, xp)
                    atualizarPerfilSolo({ ...perfil, partidaEmAndamentoId: undefined,
                        xp: xp + ganho.xpGanho, moedas: (Number(perfil.moedas) || 0) + ganho.moedasGanhas })
                }}
                aoPartidaSoloCriada={(id, presetId) => atualizarPerfilSolo({
                    ...perfil,
                    presetAtivoId: presetId,
                    partidaEmAndamentoId: id,
                })}
            />
        ) : (
            <TelaPainelPerfilSolo
                key={perfil.id}
                perfil={perfil}
                aoVoltar={() => void encerrarSessao()}
                contaAtiva
                aoAbrirDesafios={() => setDesafiosAbertos(true)}
                aoAbrirBaralhos={() => setBaralhosAbertos(true)}
                aoAbrirLoja={() => setLojaAberta(true)}
                aoAbrirRanking={() => setRankingAberto(true)}
                aoAbrirHistoricoDuelo={() => setHistoricoDueloAberto(true)}
                aoAbrirBiblioteca={() => setCartaBibliotecaId('')}
                aoAtualizarPerfil={atualizarPerfilSolo}
                idPartida={idPartida}
                aoAbrirPreparacaoNova={() => { setModoRanqueadoEscolhido(false); setModoDueloAberto(false); setPreparacaoAberta(true) }}
                aoAbandonarPartida={() => atualizarPerfilSolo({ ...perfil, partidaEmAndamentoId: undefined })}
            />
        ))}
        {modoSoloAberto && perfil && cartaBibliotecaId !== null && <TelaBibliotecaCombos
            idCarta={cartaBibliotecaId || null}
            colecao={perfil.colecao ?? {}}
            aoAbrirCarta={setCartaBibliotecaId}
            aoVoltar={() => setCartaBibliotecaId(null)}
        />}
    </>
}

export default App
