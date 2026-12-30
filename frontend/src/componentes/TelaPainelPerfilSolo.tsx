import { useEffect, useState } from 'react'
import { BLOCOS_MODO_SOLO, TURNOS_POR_BLOCO_SOLO } from '../dados/blocosModoSolo'
import { FAMILIAS_EMBLEMAS_SOLO, fecharProximoAvisoEmblemaSolo, fecharProximoAvisoNivelSolo, lerProgressoCarreiraSolo, marcosConquistados, obterValorEmblema, type AvisoNivelSolo, type ConquistaEmblemaSolo } from '../dados/emblemasSolo'
import { progressoNivelSolo } from '../dados/progressaoSoloCore.mjs'
import { resumoTurnoPainelSolo } from '../dados/estadoPartidaSolo'
import { avatarDoPerfil, type PerfilSolo } from '../dados/perfisSolo'
import { cartasCaatinga } from '../dados/cartasCaatinga'
import { migrarPresetsSolo, totalCartasPresetSolo } from '../dados/baralhosSolo'
import { resumoRankingSolo } from '../dados/rankingSolo'
import { registrarPartidaSolo } from '../dados/emblemasSolo'
import { abandonarPartidaSoloApi, consultarEstadoPainelSoloApi } from '../servicos/api'
import type { EstadoJogoSolo } from '../tipos/Carta'
import CabecalhoPerfilSolo from './CabecalhoPerfilSolo'
import AlertaEmblemaSolo from './AlertaEmblemaSolo'
import AlertaNivelSolo from './AlertaNivelSolo'
import EmblemaSolo from './EmblemaSolo'
import JanelaSolo from './JanelaSolo'
import { emblemasPrincipaisPerfil } from '../dados/emblemasPerfilSolo'
import './TelaPainelPerfilSolo.css'
import './FundoTelasSolo.css'

const arte = '/perfis-solo/'
const artePainel = arte + 'painel/'
const numero = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 })

type ResumoCompetitivo = {
    faixa: string
    recorde: number
    media: number
    partidas: number
}

type EmblemaConquistado = {
    familia: string
    etapa: number
    nome: string
    descricao: string
}

type SituacaoPartida =
    | { tipo: 'nova' | 'carregando' | 'indisponivel' }
    | { tipo: 'retomar'; estado: EstadoJogoSolo | null }

const partidaNova: SituacaoPartida = { tipo: 'nova' }

type PropsPainel = {
    perfil: PerfilSolo
    aoVoltar: () => void
    aoJogar: () => void
    partida: SituacaoPartida
    salvando?: boolean
    erro?: string
    moedas?: number
    resumo?: ResumoCompetitivo
    baralhoAtivo?: { nome: string; quantidade: number }
    emblemas?: readonly EmblemaConquistado[]
    avisos?: readonly ConquistaEmblemaSolo[]
    avisosNivel?: readonly AvisoNivelSolo[]
    aoFecharAviso?: () => void
    aoFecharAvisoNivel?: () => void
    aoAbandonarPartida?: () => Promise<boolean>
    abandonando?: boolean
    erroAbandono?: string
    atalhos?: Partial<Record<'loja' | 'baralhos' | 'ranking' | 'desafios' | 'historico', () => void>>
    aoAbrirDesafios?: () => void
    aoAbrirRanking?: () => void
    aoAbrirHistoricoDuelo?: () => void
    aoAbrirLoja?: () => void
    aoAbrirBaralhos?: () => void
    aoAbrirBiblioteca?: () => void
    contaAtiva?: boolean
}

function Atalho({ rotulo, descricao, imagem, aoAbrir }: {
    rotulo: string
    descricao: string
    imagem: string
    aoAbrir?: () => void
}) {
    return <li>
        <button className="painel-solo-secao" type="button"
            onClick={aoAbrir} disabled={!aoAbrir} title={aoAbrir ? undefined : 'Disponível em uma próxima etapa'}>
            <img src={artePainel + imagem} alt="" />
            <span><strong>{rotulo}</strong><small>{descricao}</small></span>
            <span className="painel-solo-seta" aria-hidden="true">›</span>
        </button>
    </li>
}

function ListaEmblemasPerfil({ emblemas }: { emblemas: readonly EmblemaConquistado[] }) {
    return <ul className="painel-solo-emblemas">
        {emblemas.map(emblema => <li key={emblema.familia} title={`${emblema.nome}: ${emblema.descricao} · Estágio ${emblema.etapa}`}>
            <EmblemaSolo familia={emblema.familia} etapa={emblema.etapa} pequeno />
            <strong>{emblema.nome}</strong>
            <span>{emblema.descricao}</span>
            <small className="painel-solo-estagio-emblema">Estágio {emblema.etapa}</small>
        </li>)}
    </ul>
}

export function PainelPerfilSolo({
    perfil, aoVoltar, aoJogar, partida, salvando = false, erro, moedas = perfil.moedas ?? 0,
    aoAbandonarPartida, abandonando = false, erroAbandono,
    resumo, baralhoAtivo, emblemas, avisos = [], avisosNivel = [], atalhos, aoAbrirDesafios, aoAbrirBiblioteca, aoFecharAviso, aoFecharAvisoNivel, contaAtiva = false,
}: PropsPainel) {
    const [todosEmblemasAbertos, setTodosEmblemasAbertos] = useState(false)
    const [confirmacaoAbandono, setConfirmacaoAbandono] = useState(false)
    const [confirmacaoSaida, setConfirmacaoSaida] = useState(false)
    const avatar = avatarDoPerfil(perfil.avatar)
    const xp = Number.isFinite(perfil.xp) ? Math.max(0, perfil.xp) : 0
    const progresso = progressoNivelSolo(xp)
    const retomando = partida.tipo === 'retomar'
    const resumoPartida = retomando
        ? partida.estado ? resumoTurnoPainelSolo(partida.estado) : 'Escolha inicial de cartas'
        : `Caatinga · ${BLOCOS_MODO_SOLO} blocos · ${BLOCOS_MODO_SOLO * TURNOS_POR_BLOCO_SOLO} turnos`
    const rotuloJogar = salvando ? 'Preparando…'
        : partida.tipo === 'carregando' ? 'Consultando partida…'
        : partida.tipo === 'indisponivel' ? 'Tentar novamente' : 'Jogar'
    const partidasNaMedia = Math.min(resumo?.partidas ?? 0, 10)
    const contagemPartidas = partidasNaMedia === 1 ? 'Pontuação da primeira partida'
        : resumo && resumo.partidas > 10 ? 'Média das 10 partidas mais recentes'
        : `Média das ${partidasNaMedia} partidas concluídas`
    const dadosBaralho = migrarPresetsSolo(perfil)
    const preset = dadosBaralho.presets.find(item => item.id === dadosBaralho.presetAtivoId) ?? dadosBaralho.presets[0]
    const baralho = baralhoAtivo ?? { nome: preset.nome, quantidade: totalCartasPresetSolo(preset.cartas) }
    const saldo = `${numero.format(moedas)} ${moedas === 1 ? 'moeda' : 'moedas'}`
    const carreira = lerProgressoCarreiraSolo(perfil.id)
    const emblemasCarreira = (emblemas ?? [
        ...FAMILIAS_EMBLEMAS_SOLO.flatMap(familia => {
        const etapa = marcosConquistados(obterValorEmblema(familia.id, carreira), familia.marcos)
        return etapa ? [{ familia: familia.id, etapa, nome: familia.titulo, descricao: `${formatarMeta(familia.marcos[etapa - 1])} ${familia.unidade}` }] : []
        }),
        ...(perfil.emblemasConservacao ?? []).map(id => ({ familia: `conservacao-${id}`, etapa: 1,
            nome: cartasCaatinga.find(carta => carta.id === id)?.nome ?? id,
            descricao: 'Espécie de conservação adquirida na Loja Solo' })),
    ]).filter(emblema => emblema.etapa > 0)
    const emblemasDestaque = emblemasPrincipaisPerfil(emblemasCarreira)

    async function confirmarAbandono() {
        if (await aoAbandonarPartida?.()) setConfirmacaoAbandono(false)
    }

    return <main className={`painel-perfil-solo painel-solo-cena fundo-telas-solo${contaAtiva ? ' painel-perfil-conta' : ''}`}>
        <CabecalhoPerfilSolo aoVoltar={() => contaAtiva ? setConfirmacaoSaida(true) : aoVoltar()} rotuloVoltar={contaAtiva ? 'Sair' : 'Voltar aos perfis'}
            logoImagem={contaAtiva ? '/branding/biosdeck-logo-perfil.png' : undefined} aoAbrirBiblioteca={aoAbrirBiblioteca}
            voltandoIndisponivel={salvando} />

        <div className="painel-solo-painel">
            <section className="painel-solo-folha" aria-labelledby="nome-painel-perfil">
                <div className="painel-solo-identidade">
                    <div className="painel-solo-avatar">
                        <img src={avatar.imagem} alt={'Avatar de ' + avatar.nome} />
                        <span className="painel-solo-nivel" role="img" aria-label={`Nível ${progresso.nivel}`}>{progresso.nivel}</span>
                    </div>
                    <div className="painel-solo-carreira">
                        <h1 id="nome-painel-perfil" title={perfil.nome}>{perfil.nome}</h1>
                        <div className="painel-solo-rotulos-xp">
                            <strong>XP de carreira</strong>
                            <span>{numero.format(xp)} XP acumulados</span>
                        </div>
                        <progress aria-label={progresso.proximo === null ? 'Nível máximo alcançado' : `Progresso para o nível ${progresso.nivel + 1}`} value={progresso.percentual} max={100} />
                        <div className="painel-solo-rotulos-xp">
                            <span>{progresso.proximo === null ? 'Nível máximo' : `Nível ${progresso.nivel + 1}`}</span>
                            <strong>{progresso.proximo === null ? `${numero.format(xp)} XP` : `${numero.format(progresso.atual)} / ${numero.format(progresso.necessario)} XP`}</strong>
                        </div>
                    </div>
                </div>

                <section className="painel-solo-bloco-perfil" aria-labelledby="titulo-painel-competitivo">
                    <h2 id="titulo-painel-competitivo">Resumo competitivo</h2>
                    {resumo ? <>
                        <div className="painel-solo-faixa">
                            <strong>{resumo.faixa}</strong>
                            {resumo.partidas < 10 && <span>Ranking provisório</span>}
                        </div>
                        <dl className="painel-solo-resultados">
                            <div>
                                <dt>Recorde pessoal</dt>
                                <dd>{numero.format(resumo.recorde)} <small>pontos</small></dd>
                            </div>
                            <div>
                                <dt>Média recente</dt>
                                <dd>{numero.format(resumo.media)} <small>pontos</small></dd>
                            </div>
                        </dl>
                        <p className="painel-solo-contagem-partidas">{contagemPartidas}</p>
                    </> : <p className="painel-solo-estado-vazio">Ainda sem resultados de carreira.</p>}
                </section>

                <section className="painel-solo-bloco-perfil" aria-labelledby="titulo-painel-conquistas">
                    <div className="painel-solo-conquistas-titulo">
                        <h2 id="titulo-painel-conquistas">Emblemas conquistados</h2>
                        {emblemasCarreira.length > 0 && <button type="button" className="painel-solo-ver-emblemas"
                            aria-haspopup="dialog" onClick={() => setTodosEmblemasAbertos(true)}>Ver mais <span aria-hidden="true">›</span></button>}
                    </div>
                    {emblemasDestaque.length ? <ListaEmblemasPerfil emblemas={emblemasDestaque} />
                        : <p className="painel-solo-estado-vazio">Nenhum emblema conquistado.</p>}
                </section>
            </section>

            <nav className="painel-solo-folha painel-solo-menu" aria-labelledby="titulo-menu-solo">
                <div className="painel-solo-menu-titulo">
                    <h2 id="titulo-menu-solo">Menu</h2>
                    <div className="painel-solo-saldo-menu">
                        <img src="/icones/moeda-biosdeck-amarela.png" alt="" />
                        <strong>{saldo}</strong>
                    </div>
                </div>
                <button className="painel-solo-principal" type="button"
                    onClick={aoJogar} disabled={salvando || partida.tipo === 'carregando'}>
                    <span className="painel-solo-simbolo-jogar" aria-hidden="true" />
                    <span>
                        <strong>{rotuloJogar}</strong>
                        {(partida.tipo === 'nova' || retomando) && <small className="painel-solo-turno">{resumoPartida}</small>}
                    </span>
                    <span className="painel-solo-seta" aria-hidden="true">›</span>
                </button>
                {retomando && <button className="painel-solo-abandonar" type="button"
                    onClick={() => setConfirmacaoAbandono(true)} disabled={abandonando}>
                    Abandonar partida
                </button>}
                {erro && <p role="alert" className="painel-solo-erro">{erro}</p>}
                <ul className="painel-solo-secoes">
                    <Atalho rotulo="Loja" descricao="Comprar cartas para a coleção"
                        imagem="loja.webp" aoAbrir={atalhos?.loja} />
                    <Atalho rotulo="Meus baralhos" descricao={`${baralho.nome} · ${baralho.quantidade} cartas`}
                        imagem="baralho.webp" aoAbrir={atalhos?.baralhos} />
                    <Atalho rotulo="Desafios" descricao="Ver objetivos e acompanhar o progresso"
                        imagem="desafios.webp" aoAbrir={atalhos?.desafios ?? aoAbrirDesafios} />
                    <Atalho rotulo="Ranking Solo" descricao="Ver a classificação dos perfis"
                        imagem="ranking.webp" aoAbrir={atalhos?.ranking} />
                    <Atalho rotulo="Histórico de partidas" descricao="Rever os dez duelos mais recentes contra a SábIA"
                        imagem="ranking.webp" aoAbrir={atalhos?.historico} />
                </ul>
            </nav>
        </div>
        {todosEmblemasAbertos && <JanelaSolo titulo="Emblemas conquistados" aoFechar={() => setTodosEmblemasAbertos(false)}>
            <div className="painel-solo-janela-emblemas">
                <p>{emblemasCarreira.length} {emblemasCarreira.length === 1 ? 'emblema conquistado' : 'emblemas conquistados'} · Passe o mouse sobre cada arte para ver a conquista.</p>
                <ListaEmblemasPerfil emblemas={emblemasCarreira} />
            </div>
        </JanelaSolo>}
        {confirmacaoAbandono && <div className="painel-solo-modal-fundo" role="presentation"
            onMouseDown={evento => { if (evento.target === evento.currentTarget && !abandonando) setConfirmacaoAbandono(false) }}>
            <section className="painel-solo-modal-abandono" role="dialog" aria-modal="true" aria-labelledby="titulo-abandono-solo">
                <button className="painel-solo-modal-fechar botao-fechar-padronizado" type="button" aria-label="Fechar confirmação"
                    disabled={abandonando} onClick={() => setConfirmacaoAbandono(false)}>×</button>
                <h2 id="titulo-abandono-solo">Abandonar partida?</h2>
                <p>O progresso desta partida será descartado.</p>
                <p>Você não receberá XP, moedas ou emblemas por ela.</p>
                {erroAbandono && <p className="painel-solo-erro" role="alert">{erroAbandono}</p>}
                <div className="painel-solo-modal-acoes">
                    <button className="painel-solo-modal-manter" type="button" disabled={abandonando}
                        onClick={() => setConfirmacaoAbandono(false)}>Manter partida</button>
                    <button className="painel-solo-modal-confirmar" type="button" disabled={abandonando}
                        onClick={() => void confirmarAbandono()}>{abandonando ? 'Abandonando…' : 'Abandonar'}</button>
                </div>
            </section>
        </div>}
        {confirmacaoSaida && <div className="painel-solo-modal-fundo" role="presentation"
            onMouseDown={evento => { if (evento.target === evento.currentTarget) setConfirmacaoSaida(false) }}>
            <section className="painel-solo-modal-abandono" role="dialog" aria-modal="true" aria-labelledby="titulo-saida-conta">
                <h2 id="titulo-saida-conta">Sair da conta?</h2>
                <p>Você retornará à tela de entrada do BiOsDeck.</p>
                <div className="painel-solo-modal-acoes">
                    <button className="painel-solo-modal-manter" type="button" onClick={() => setConfirmacaoSaida(false)}>Continuar no perfil</button>
                    <button className="painel-solo-modal-confirmar" type="button" onClick={aoVoltar}>Sair</button>
                </div>
            </section>
        </div>}
        {avisos.length > 0 && aoFecharAviso
            ? <AlertaEmblemaSolo conquista={avisos[0]} indice={avisos[0].indice} total={avisos[0].total} aoFechar={aoFecharAviso} />
            : avisosNivel.length > 0 && aoFecharAvisoNivel
                ? <AlertaNivelSolo aviso={avisosNivel[0]} aoFechar={aoFecharAvisoNivel} /> : null}
    </main>
}

function formatarMeta(meta: number) { return new Intl.NumberFormat('pt-BR').format(meta) }

export default function TelaPainelPerfilSolo({ perfil, idPartida, aoVoltar, aoAbrirPreparacaoNova, aoAbandonarPartida, aoAbrirDesafios, aoAbrirBaralhos, aoAbrirLoja, aoAbrirRanking, aoAbrirHistoricoDuelo, aoAbrirBiblioteca, aoAtualizarPerfil, contaAtiva = false }: {
    perfil: PerfilSolo
    idPartida: number | null
    aoVoltar: () => void
    aoAbrirPreparacaoNova: () => void
    aoAbandonarPartida: () => void
    aoAbrirDesafios?: () => void
    aoAbrirRanking?: () => void
    aoAbrirHistoricoDuelo?: () => void
    aoAbrirLoja?: () => void
    aoAbrirBaralhos?: () => void
    aoAbrirBiblioteca?: () => void
    aoAtualizarPerfil?: (perfil: PerfilSolo) => void
    contaAtiva?: boolean
}) {
    const [situacao, setSituacao] = useState<SituacaoPartida>({ tipo: 'carregando' })
    const [avisos, setAvisos] = useState(() => lerProgressoCarreiraSolo(perfil.id).avisosPendentes)
    const [avisosNivel, setAvisosNivel] = useState(() => lerProgressoCarreiraSolo(perfil.id).avisosPendentesNivel)
    const [tentativa, setTentativa] = useState(0)
    const [abandonando, setAbandonando] = useState(false)
    const [erroAbandono, setErroAbandono] = useState('')
    const partida = idPartida === null ? partidaNova : situacao

    useEffect(() => {
        if (idPartida === null) return
        let ativo = true
        consultarEstadoPainelSoloApi(idPartida)
            .then(estado => {
                if (!ativo) return
                if (estado?.jogoConcluido) {
                    const { xpGanho, moedasGanhas, carreira } = registrarPartidaSolo(perfil.id, estado, Math.max(0, Number(perfil.xp) || 0))
                    aoAtualizarPerfil?.({
                        ...perfil,
                        xp: Math.max(0, Number(perfil.xp) || 0) + xpGanho,
                        moedas: Math.max(0, Number(perfil.moedas) || 0) + moedasGanhas,
                        partidaEmAndamentoId: undefined,
                    })
                    setAvisos(carreira.avisosPendentes)
                    setAvisosNivel(carreira.avisosPendentesNivel)
                    setSituacao(partidaNova)
                } else setSituacao({ tipo: 'retomar', estado })
            })
            .catch(() => { if (ativo) setSituacao({ tipo: 'indisponivel' }) })
        return () => { ativo = false }
    }, [idPartida, tentativa, perfil.id])

    function jogar() {
        if (partida.tipo === 'indisponivel') {
            setSituacao({ tipo: 'carregando' })
            setTentativa(anterior => anterior + 1)
            return
        }
        if (partida.tipo === 'carregando') return
        aoAbrirPreparacaoNova()
    }

    async function abandonarPartida(): Promise<boolean> {
        if (idPartida === null || abandonando) return false
        setAbandonando(true)
        setErroAbandono('')
        try {
            await abandonarPartidaSoloApi(idPartida)
            aoAbandonarPartida()
            setSituacao(partidaNova)
            return true
        } catch (erro) {
            setErroAbandono(erro instanceof Error ? erro.message : 'Não foi possível abandonar a partida.')
            return false
        } finally {
            setAbandonando(false)
        }
    }

    function fecharAviso() {
        setAvisos(fecharProximoAvisoEmblemaSolo(perfil.id))
    }

    function fecharAvisoNivel() {
        setAvisosNivel(fecharProximoAvisoNivelSolo(perfil.id))
    }

    const ranking = resumoRankingSolo(perfil.id)
    return <PainelPerfilSolo
        resumo={ranking.media === null ? undefined : { faixa: ranking.faixa, media: ranking.media, recorde: ranking.recorde ?? 0, partidas: ranking.partidas }}
        perfil={perfil}
        contaAtiva={contaAtiva}
        aoVoltar={aoVoltar}
        aoJogar={jogar}
        partida={partida}
        aoAbandonarPartida={abandonarPartida}
        abandonando={abandonando}
        erroAbandono={erroAbandono}
        erro={partida.tipo === 'indisponivel' ? 'Não foi possível consultar a partida.' : undefined}
        aoAbrirDesafios={aoAbrirDesafios}
        atalhos={{ baralhos: aoAbrirBaralhos, loja: aoAbrirLoja, ranking: aoAbrirRanking, historico: aoAbrirHistoricoDuelo }}
        aoAbrirBiblioteca={aoAbrirBiblioteca}
        avisos={avisos}
        avisosNivel={avisosNivel}
        aoFecharAviso={fecharAviso}
        aoFecharAvisoNivel={fecharAvisoNivel}
    />
}

