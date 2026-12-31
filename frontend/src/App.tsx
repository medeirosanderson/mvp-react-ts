import { registrarPartidaSolo } from './dados/emblemasSolo'
import { sincronizarResultadosIa } from './servicos/resultadosIa'
import { useEffect, useRef, useState } from 'react'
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
import { CHAVE_PERFIS_CONTA, EVENTO_PERFIS_CONTA_ALTERADOS, gravarPerfisContaLocais, lerPerfisContaLocais,
    salvarPerfisContaApi, sincronizarPerfisContaApi } from './servicos/perfisContaApi'
import './componentes/BotaoFecharPadronizado.css'

function App() {
    const [conta, setConta] = useState<ContaSessao | null>(null)
    const [contaPendente, setContaPendente] = useState<ContaSessao | null>(null)
    const [erroCargaPerfis, setErroCargaPerfis] = useState('')
    const [sincronizacaoPendente, setSincronizacaoPendente] = useState(false)
    const sincronizacaoPendenteRef = useRef(false)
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
    const avisoSincronizacaoVisivel = sincronizacaoPendente && modoSoloAberto && perfil !== null
        && !preparacaoAberta && !rankingAberto && !historicoDueloAberto && !lojaAberta
        && !baralhosAbertos && !desafiosAbertos && cartaBibliotecaId === null

    function definirSincronizacaoPendente(pendente: boolean) {
        sincronizacaoPendenteRef.current = pendente
        setSincronizacaoPendente(pendente)
    }

    async function entrarNaConta(contaAtiva: ContaSessao) {
        setContaPendente(contaAtiva)
        setErroCargaPerfis('')
        try {
            const perfis: PerfilSolo[] = await sincronizarPerfisContaApi(lerPerfisContaLocais())
            localStorage.setItem(CHAVE_PERFIS_CONTA, JSON.stringify(perfis))
            const existente = perfis.find(item => typeof item?.nome === 'string'
                && item.nome.toLocaleLowerCase('pt-BR') === contaAtiva.nick.toLocaleLowerCase('pt-BR'))
            setConta(contaAtiva)
            setModoSoloAberto(true)
            setPerfil(existente ?? null)
            setContaPendente(null)
            definirSincronizacaoPendente(false)
        } catch {
            const perfilLocal = lerPerfisContaLocais().find(item => typeof item?.nome === 'string'
                && item.nome.toLocaleLowerCase('pt-BR') === contaAtiva.nick.toLocaleLowerCase('pt-BR'))
            if (perfilLocal) {
                setConta(contaAtiva)
                setModoSoloAberto(true)
                setPerfil(perfilLocal)
                setContaPendente(null)
                definirSincronizacaoPendente(true)
            } else {
                setErroCargaPerfis('Não foi possível carregar o progresso salvo na sua conta. Tente novamente quando a conexão estiver disponível. Se o perfil ainda está em outro computador, abra o jogo nele primeiro para enviar o progresso antigo à conta.')
            }
        }
    }

    useEffect(() => {
        let ativo = true
        void consultarSessaoContaApi()
            .then(async contaAtiva => { if (ativo && contaAtiva) await entrarNaConta(contaAtiva) })
            .catch(() => { if (ativo) setConta(null) })
            .finally(() => { if (ativo) setSessaoConsultada(true) })
        return () => { ativo = false }
    }, [])

    useEffect(() => {
        if (!conta) return
        let timer: number | undefined
        let emCurso = false
        let repetir = false
        const sincronizar = async () => {
            if (!navigator.onLine) { definirSincronizacaoPendente(true); return }
            if (emCurso) { repetir = true; return }
            emCurso = true
            try {
                await salvarPerfisContaApi(lerPerfisContaLocais())
                const perfis = lerPerfisContaLocais()
                setPerfil(atual => atual ? perfis.find(item => item.id === atual.id) ?? atual : atual)
                definirSincronizacaoPendente(false)
            } catch { definirSincronizacaoPendente(true) }
            finally {
                emCurso = false
                if (repetir) { repetir = false; void sincronizar() }
            }
        }
        const agendar = () => {
            definirSincronizacaoPendente(true)
            if (timer !== undefined) window.clearTimeout(timer)
            timer = window.setTimeout(() => { void sincronizar() }, 350)
        }
        window.addEventListener(EVENTO_PERFIS_CONTA_ALTERADOS, agendar)
        window.addEventListener('online', sincronizar)
        const intervalo = window.setInterval(() => { if (sincronizacaoPendenteRef.current) void sincronizar() }, 30000)
        return () => {
            window.removeEventListener(EVENTO_PERFIS_CONTA_ALTERADOS, agendar)
            window.removeEventListener('online', sincronizar)
            if (timer !== undefined) window.clearTimeout(timer)
            window.clearInterval(intervalo)
        }
    }, [conta])

    useEffect(() => {
        if (!conta) return
        const sincronizar = () => { void sincronizarResultadosIa(conta.id).then(() => {
            try {
                const perfis: PerfilSolo[] = lerPerfisContaLocais()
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
        setContaPendente(null)
        setErroCargaPerfis('')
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
            const perfis = lerPerfisContaLocais()
            gravarPerfisContaLocais(perfis.map(item => item.id === atualizado.id ? atualizado : item))
        } catch { /* O perfil em memória continua disponível durante a sessão. */ }
        setPerfil(atualizado)
    }

    function atualizarPerfilLoja(atualizado: PerfilSolo) {
        const perfis: PerfilSolo[] = lerPerfisContaLocais()
        if (!Array.isArray(perfis) || !perfis.some(item => item.id === atualizado.id)) throw new Error('Perfil não encontrado para salvar a compra.')
        gravarPerfisContaLocais(perfis.map(item => item.id === atualizado.id ? atualizado : item))
        setPerfil(atualizado)
    }

    async function abandonarPartidaNaEscolha() {
        if (perfil?.partidaEmAndamentoId == null) return
        await abandonarPartidaSoloApi(perfil.partidaEmAndamentoId)
        atualizarPerfilSolo({ ...perfil, partidaEmAndamentoId: undefined })
    }

    if (!sessaoConsultada) return <main className="tela-acesso-conta tela-carregando-acesso">
        <section className="painel-acesso-conta" aria-live="polite">
            <img className="logo-acesso-conta" src="/branding/biosdeck-logo-xilogravura-verde-cobre-folhas-verdes.png" alt="BiOsDeck" />
            <p className="descricao-acesso-conta">Verificando sua conta…</p>
        </section>
    </main>

    if (contaPendente) return <main className="tela-acesso-conta tela-carregando-acesso">
        <section className="painel-acesso-conta" aria-labelledby="titulo-sincronizacao-perfis" aria-live="polite">
            <img className="logo-acesso-conta" src="/branding/biosdeck-logo-xilogravura-verde-cobre-folhas-verdes.png" alt="BiOsDeck" />
            <h1 id="titulo-sincronizacao-perfis">{erroCargaPerfis ? 'Seu progresso não carregou' : 'Sincronizando seu progresso…'}</h1>
            {erroCargaPerfis && <>
                <p className="erro-acesso-conta" role="alert">{erroCargaPerfis}</p>
                <button className="botao-entrar-conta" type="button" onClick={() => void entrarNaConta(contaPendente)}>Tentar novamente</button>
                <button className="alternar-modo-acesso" type="button" onClick={() => void encerrarSessao()}>Voltar ao login</button>
            </>}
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
                        xp: xp + ganho.xpGanho, moedas: (Number(perfil.moedas) || 0) + ganho.moedasGanhas,
                        carreiraSolo: ganho.carreira })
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
        {avisoSincronizacaoVisivel && <div className="aviso-sincronizacao-perfis" role="status">Progresso salvo neste dispositivo; aguardando sincronização com a conta.</div>}
    </>
}

export default App
