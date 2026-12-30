import MesaAberta from './MesaAberta'
import { useAnteciparCartas } from '../servicos/useAnteciparCartas'
import { useEffect, useRef, useState } from 'react'
import {
    buscarEstadoJogoSoloApi,
    buscarPartidaApi,
    buscarVisaoPreparacaoApi,
    confirmarEscolhaInicialApi,
    criarPartidaApi,
    iniciarPreparacaoApi,
    type PartidaCriada,
} from '../servicos/api'
import type {
    CartaDoBaralho,
    EstadoJogoSolo,
    VisaoPreparacaoJogador,
} from '../tipos/Carta'
import { classeSeloHabitat } from '../dados/estiloHabitat'
import type { ConfiguracaoPartidaHistoria } from '../tipos/CampanhaHistoria'
import { avaliarMissaoHistoria } from '../dados/regrasMissaoHistoria'
import { regrasPredacao } from '../dados/regrasPredacao'
import { raridadeConservacaoCarta } from '../dados/raridadeConservacao'
import { alternarCartaDaEscolha } from '../dados/selecaoInicial'
import { limitePresetsSolo, migrarPresetsSolo, totalCartasPresetSolo, validarPresetSolo } from '../dados/baralhosSolo'
import { progressoNivelSolo } from '../dados/progressaoSoloCore.mjs'
import type { PerfilSolo } from '../dados/perfisSolo'
import TelaJogoSolo from './TelaJogoSolo'
import IndicadoresCarta from './IndicadoresCarta'
import './TelasInicio.css'
import './IdentidadeCartas.css'

type PropriedadesTelaPreparacao = {
    idPartida: number | null
    aoNovaPartida: () => void | Promise<void>
    aoVoltar: () => void
    aoVoltarAoCentroPesquisa?: () => void
    configuracaoHistoria?: ConfiguracaoPartidaHistoria
    imagemFundoHistoria?: string
    nomeLocalHistoria?: string
    aoConcluirMissao?: (resultado: { venceu: boolean; motivo: string; pontuacao: number }) => void
    perfilSolo?: PerfilSolo
    aoResultadoSolo?: (estado: EstadoJogoSolo) => void
    aoPartidaSoloCriada?: (idPartida: number, presetId: string) => void
}

type PropriedadesCartaPreparacao = {
    copia: CartaDoBaralho
    selecionada?: boolean
    aoSelecionar?: () => void
    mostrarTooltip?: boolean
}

function DetalhesCartaPreparacao({ copia, className = '' }: { copia: CartaDoBaralho; className?: string }) {
    const { carta } = copia
    const detalhesDeCombo = carta.tipo === 'Vegetação'
        ? 'Sinergia: o habitat principal participa da progressão de habitat do ecossistema.'
        : carta.climas.includes('Seca')
            ? 'Seca Forte: cartas com clima Seca podem receber bônus nos espaços sorteados.'
            : ''

    return <div className={`detalhes-carta ${className}`} id={`detalhes-${copia.idDaCopia}`} role={className ? undefined : 'tooltip'}>
        <strong>{carta.nome}</strong>
        {regrasPredacao[carta.id] && <span className="detalhes-predador"><b>Predador</b> · {regrasPredacao[carta.id].resumo}</span>}
        <span className="detalhes-tipo">{carta.tipo} · {carta.biomaNatural}</span>
        <dl className="detalhes-atributos">
            <div><dt>Custo</dt><dd>{carta.custo} energia</dd></div>
            <div><dt>Pontuação</dt><dd>{carta.pontosBase} {carta.pontosBase === 1 ? 'ponto' : 'pontos'}</dd></div>
            {carta.tamanhoMedioCm > 0 && <div><dt>Tamanho médio</dt><dd>{carta.tamanhoMedioCm} cm</dd></div>}
            <div><dt>Habitat principal</dt><dd>{carta.habitatPrincipal || 'Não informado'}{carta.habitats.length > 1 ? ` · ${carta.habitats.slice(1).join(' · ')}` : ''}</dd></div>
            <div><dt>Clima</dt><dd>{carta.climas.join(' · ') || 'Não informado'}</dd></div>
        </dl>
        {!regrasPredacao[carta.id] && <span className="detalhes-efeito"><b>Efeito e combos:</b> {carta.efeito || 'Sem efeito especial registrado.'}</span>}
        {detalhesDeCombo && <span className="detalhes-efeito"><b>Sinergia:</b> {detalhesDeCombo.replace(/^Sinergia: /, '')}</span>}
    </div>
}

function CartaPreparacao({ copia, selecionada = false, aoSelecionar, mostrarTooltip = true }: PropriedadesCartaPreparacao) {
    const [imagemIndisponivel, setImagemIndisponivel] = useState(false)
    const [usarImagemNova, setUsarImagemNova] = useState(false)
    const [usarImagemGuache, setUsarImagemGuache] = useState(true)
    const { carta } = copia
    const classes = `carta-preparacao ${carta.tipo === 'Vegetação' ? 'carta-preparacao-planta' : 'carta-preparacao-animal'} ${classeSeloHabitat(carta.habitatPrincipal)} ${regrasPredacao[carta.id] ? 'carta-predadora' : ''} ${raridadeConservacaoCarta(carta.id) ? 'carta-rara-conservacao' : ''} ${selecionada ? 'carta-preparacao-selecionada' : ''}`
    const conteudo = (
        <>
            <span className="moldura-botanica" aria-hidden="true" />
            <span className="imagem-carta-preparacao" aria-hidden="true">
                {!imagemIndisponivel ? (
                    <img
                        src={usarImagemGuache ? `/cartas/guache-otimizada/${carta.id}.webp` : usarImagemNova ? `/cartas/novas/${carta.id}.webp` : `/cartas/${carta.id}.jpg`}
                        alt=""
                        decoding="async"
                        onError={() => {
                            if (usarImagemGuache) setUsarImagemGuache(false)
                            else if (!usarImagemNova) setUsarImagemNova(true)
                            else setImagemIndisponivel(true)
                        }}
                    />
                ) : <small>Arte indisponível</small>}
            </span>
            <span className="carta-rodape-nome"><span className="nome-destaque-carta">{carta.nome}</span></span>
            <IndicadoresCarta habitat={carta.habitatPrincipal} energia={carta.custo} pontos={carta.pontosBase} />
        </>
    )

    return (
        <div
            className="carta-com-detalhes"
            onPointerEnter={(evento) => {
                const caixa = evento.currentTarget.getBoundingClientRect()
                evento.currentTarget.classList.toggle('detalhes-lado-esquerdo', caixa.right + 300 > window.innerWidth)
            }}
            onFocus={(evento) => {
                const caixa = evento.currentTarget.getBoundingClientRect()
                evento.currentTarget.classList.toggle('detalhes-lado-esquerdo', caixa.right + 300 > window.innerWidth)
            }}
        >
            {aoSelecionar ? (
                <button
                    type="button"
                    className={classes}
                    aria-pressed={selecionada}
                    aria-describedby={mostrarTooltip ? `detalhes-${copia.idDaCopia}` : undefined}
                    onClick={aoSelecionar}
                >
                    {conteudo}
                </button>
            ) : (
                <article className={classes} aria-describedby={mostrarTooltip ? `detalhes-${copia.idDaCopia}` : undefined}>{conteudo}</article>
            )}
            {mostrarTooltip && <DetalhesCartaPreparacao copia={copia} />}
        </div>
    )
}

export default function TelaPreparacao({
    idPartida,
    aoNovaPartida,
    aoVoltar,
    aoVoltarAoCentroPesquisa,
    configuracaoHistoria,
    imagemFundoHistoria,
    nomeLocalHistoria,
    aoConcluirMissao,
    perfilSolo,
    aoResultadoSolo,
    aoPartidaSoloCriada,
}: PropriedadesTelaPreparacao) {
    const [partidaSalva, setPartidaSalva] = useState<PartidaCriada | null>(null)
    const [erroCarregamento, setErroCarregamento] = useState('')
    const [visaoJogador, setVisaoJogador] = useState<VisaoPreparacaoJogador | null>(null)
    const [carregandoVisao, setCarregandoVisao] = useState(false)
    const [idsCartasSelecionadas, setIdsCartasSelecionadas] = useState<string[]>([])
    const [indiceCartaEmFoco, setIndiceCartaEmFoco] = useState(0)
    const [confirmandoEscolha, setConfirmandoEscolha] = useState(false)
    const [presetSoloSelecionadoId, setPresetSoloSelecionadoId] = useState(perfilSolo?.presetAtivoId ?? 'preset-1')
    const [iniciandoPartidaSolo, setIniciandoPartidaSolo] = useState(false)
    const [estadoJogo, setEstadoJogo] = useState<EstadoJogoSolo | null>(null)
    useAnteciparCartas([...(visaoJogador?.fileira ?? []), ...(visaoJogador?.maoInicial ?? [])].map(c => c.carta.id))
    const conclusaoEnviada = useRef(false)
    const oncaJaEsteveNoEcossistema = useRef(false)
    const quantidadeEscolhas = configuracaoHistoria
        ? configuracaoHistoria.personagemFuncao === 'Agente do ICV' ? 3 : 2
        : 3
    const cartaEmFoco = visaoJogador?.fileira[indiceCartaEmFoco]
    const cartaEmFocoSelecionada = cartaEmFoco ? idsCartasSelecionadas.includes(cartaEmFoco.idDaCopia) : false
    const dadosPresetSolo = perfilSolo ? migrarPresetsSolo(perfilSolo) : null
    const presetsSoloDisponiveis = dadosPresetSolo
        ? dadosPresetSolo.presets.slice(0, limitePresetsSolo(progressoNivelSolo(perfilSolo?.xp ?? 0).nivel))
        : []
    const presetSoloSelecionado = presetsSoloDisponiveis.find(preset => preset.id === presetSoloSelecionadoId)
        ?? presetsSoloDisponiveis[0]

    function atualizarEstado(estado: EstadoJogoSolo) {
        setEstadoJogo(estado)
        if (!configuracaoHistoria || !aoConcluirMissao || conclusaoEnviada.current) return
        if (estado.animaisEmCampo.some((animal) => animal.idCarta === 'onca-parda')) oncaJaEsteveNoEcossistema.current = true
        const resultado = avaliarMissaoHistoria(configuracaoHistoria, estado, oncaJaEsteveNoEcossistema.current)
        if (resultado) {
            conclusaoEnviada.current = true
            aoConcluirMissao(resultado)
        }
    }

    useEffect(() => {
        if (idPartida === null) return

        const iniciar = configuracaoHistoria ? Promise.resolve() : iniciarPreparacaoApi(idPartida)
        iniciar
            .then(async () => {
                const partidaEncontrada = await buscarPartidaApi(idPartida)
                setPartidaSalva(partidaEncontrada)

                try {
                    const estado = await buscarEstadoJogoSoloApi(idPartida)
                    atualizarEstado(estado)
                } catch {
                    // A partida ainda não tem estado de jogo antes da escolha inicial.
                }
            })
            .catch(() => setErroCarregamento('Não foi possível carregar a partida.'))
    }, [idPartida])

    async function revelarCartas() {
        if (idPartida === null) return
        setErroCarregamento('')
        setCarregandoVisao(true)
        try {
            const visao = await buscarVisaoPreparacaoApi(idPartida, 1)
            setVisaoJogador(visao)
        } catch {
            setErroCarregamento('Não foi possível revelar suas cartas.')
        } finally {
            setCarregandoVisao(false)
        }
    }

    const chaveEscolhas = perfilSolo ? 'biosdeck.escolhasSolo.' + perfilSolo.id : null
    useEffect(() => {
        if (!chaveEscolhas || !visaoJogador || idPartida === null || estadoJogo) return
        try {
            const salvo = JSON.parse(localStorage.getItem(chaveEscolhas) ?? 'null')
            if (salvo?.id === idPartida && Array.isArray(salvo.ids)) {
                setIdsCartasSelecionadas(visaoJogador.fileira.filter(c => salvo.ids.includes(c.idDaCopia))
                    .slice(0, quantidadeEscolhas).map(c => c.idDaCopia))
            }
        } catch { /* A seleção pode ser refeita sem armazenamento local. */ }
    }, [chaveEscolhas, idPartida, visaoJogador, estadoJogo, quantidadeEscolhas])

    function alternarSelecao(idDaCopia: string) {
        setIdsCartasSelecionadas((selecionadas) => alternarCartaDaEscolha(selecionadas, idDaCopia, quantidadeEscolhas))
    }

    function escolherNaMesa(id: string) {
        const ids = alternarCartaDaEscolha(idsCartasSelecionadas, id, quantidadeEscolhas)
        setIdsCartasSelecionadas(ids)
        if (chaveEscolhas) {
            try { localStorage.setItem(chaveEscolhas, JSON.stringify({ id: idPartida, ids })) }
            catch { setErroCarregamento('Seleção disponível apenas nesta tela.') }
        }
    }

    async function confirmarEscolha() {
        if (idPartida === null || idsCartasSelecionadas.length !== quantidadeEscolhas) return
        setErroCarregamento('')
        setConfirmandoEscolha(true)
        try {
            const novaVisao = await confirmarEscolhaInicialApi(idPartida, idsCartasSelecionadas)
            setVisaoJogador(novaVisao)
            setIdsCartasSelecionadas([])
            const estado = await buscarEstadoJogoSoloApi(idPartida)
            atualizarEstado(estado)
        } catch {
            setErroCarregamento('Não foi possível confirmar ou carregar o jogo.')
        } finally {
            setConfirmandoEscolha(false)
        }
    }

    async function iniciarPartidaSolo() {
        if (!perfilSolo || !aoPartidaSoloCriada || !presetSoloSelecionado || iniciandoPartidaSolo) return
        const erroPreset = validarPresetSolo(presetSoloSelecionado.cartas, dadosPresetSolo?.colecao ?? {})
        if (erroPreset) {
            setErroCarregamento(erroPreset)
            return
        }
        setErroCarregamento('')
        setIniciandoPartidaSolo(true)
        try {
            const partida = await criarPartidaApi({
                nomeJogador: perfilSolo.nome,
                cartasPresetSolo: { ...presetSoloSelecionado.cartas },
            })
            setPartidaSalva(partida)
            aoPartidaSoloCriada(partida.id, presetSoloSelecionado.id)
            const visao = await buscarVisaoPreparacaoApi(partida.id, 1)
            setVisaoJogador(visao)
        } catch (erro) {
            setErroCarregamento(erro instanceof Error ? erro.message : 'Não foi possível iniciar a partida com este baralho.')
        } finally {
            setIniciandoPartidaSolo(false)
        }
    }

    if (estadoJogo !== null) {
        return (
            <TelaJogoSolo
                estado={estadoJogo}
                aoNovaPartida={async () => {
                    await aoNovaPartida()
                    setPartidaSalva(null)
                    setVisaoJogador(null)
                    setIdsCartasSelecionadas([])
                    setIndiceCartaEmFoco(0)
                    setErroCarregamento('')
                    setEstadoJogo(null)
                }}
                aoVoltar={() => {
                    if (estadoJogo.jogoConcluido && !configuracaoHistoria) aoResultadoSolo?.(estadoJogo)
                    aoVoltar()
                }}
                aoVoltarAoCentroPesquisa={aoVoltarAoCentroPesquisa ?? aoVoltar}
                aoAtualizarEstado={atualizarEstado}
                configuracaoHistoria={configuracaoHistoria}
                imagemFundoHistoria={imagemFundoHistoria}
                nomeLocalHistoria={nomeLocalHistoria}
            />
        )
    }

    if (idPartida === null && perfilSolo) {
        return <main className="tela-inicial tela-revelacao-cartas">
            <div className="paisagem-fundo-inicial" aria-hidden="true" />
            <section className="mesa-revelacao" aria-labelledby="titulo-escolha-baralho-solo">
                <header className="cabecalho-mesa-revelacao">
                    <span className="marca-mesa-revelacao">BiOsDeck</span>
                    <button className="voltar-mesa-revelacao" type="button" onClick={aoVoltar}>← Voltar</button>
                </header>
                <div className="conteudo-mesa-revelacao">
                    <div className="cartas-mesa-revelacao" aria-hidden="true">
                        <img src="/branding/verso-carta-biosdeck.webp" alt="" />
                        <img src="/branding/verso-carta-biosdeck.webp" alt="" />
                    </div>
                    <div className="texto-mesa-revelacao">
                        <span className="etapa-mesa-revelacao">Preparação inicial · {perfilSolo.nome}</span>
                        <h1 id="titulo-escolha-baralho-solo">Escolha seu baralho</h1>
                        <p>Selecione um preset. A partida será preparada com as cartas dessa composição e, em seguida, você escolhe suas cartas iniciais.</p>
                        <fieldset className="lista-presets-preparacao-solo" aria-label="Presets disponíveis">
                            {presetsSoloDisponiveis.map(preset => <label key={preset.id} className={presetSoloSelecionado?.id === preset.id ? 'selecionado' : ''}>
                                <input type="radio" name="preset-solo-preparacao" value={preset.id}
                                    checked={presetSoloSelecionado?.id === preset.id}
                                    onChange={() => setPresetSoloSelecionadoId(preset.id)} />
                                <span><strong>{preset.nome}</strong><small>{totalCartasPresetSolo(preset.cartas)} cartas</small></span>
                                <span className="indicador-preset-solo" aria-hidden="true">{presetSoloSelecionado?.id === preset.id ? '✓' : '›'}</span>
                            </label>)}
                            {!presetsSoloDisponiveis.length && <p>Nenhum preset desbloqueado. Acesse Meus baralhos para preparar uma composição.</p>}
                        </fieldset>
                        {erroCarregamento && <p className="erro-inicial" role="alert">{erroCarregamento}</p>}
                        <button className="botao-mesa-revelacao" type="button" onClick={() => void iniciarPartidaSolo()}
                            disabled={iniciandoPartidaSolo || !presetSoloSelecionado}>
                            {iniciandoPartidaSolo ? 'Preparando partida…' : 'Começar partida'} <span aria-hidden="true">→</span>
                        </button>
                    </div>
                </div>
            </section>
        </main>
    }

    if (!visaoJogador) {
        return (
            <main className="tela-inicial tela-revelacao-cartas">
                <div className="paisagem-fundo-inicial" style={imagemFundoHistoria ? { backgroundImage: `linear-gradient(180deg, rgba(16, 26, 30, 0.28), rgba(17, 28, 23, 0.44)), url('${imagemFundoHistoria}')` } : undefined} aria-hidden="true" />
                <section className="mesa-revelacao" aria-labelledby="titulo-preparacao">
                    <header className="cabecalho-mesa-revelacao">
                        <span className="marca-mesa-revelacao">BiOsDeck</span>
                        <button className="voltar-mesa-revelacao" type="button" onClick={aoVoltar}>← Voltar</button>
                    </header>
                    <div className="conteudo-mesa-revelacao">
                        <div className="cartas-mesa-revelacao" aria-hidden="true">
                            <img src="/branding/verso-carta-biosdeck.webp" alt="" />
                            <img src="/branding/verso-carta-biosdeck.webp" alt="" />
                        </div>
                        <div className="texto-mesa-revelacao">
                            <span className="etapa-mesa-revelacao">Preparação inicial</span>
                            <h1 id="titulo-preparacao">Prepare seu baralho</h1>
                            <p>Suas cartas iniciais estão prontas. Revele a mão para conhecer as opções da primeira escolha.</p>
                            {erroCarregamento && <p className="erro-inicial" role="alert">{erroCarregamento}</p>}
                            <button className="botao-mesa-revelacao" type="button" onClick={revelarCartas} disabled={carregandoVisao || !partidaSalva}>
                                {carregandoVisao ? 'Revelando…' : 'Revelar minhas cartas'} <span aria-hidden="true">→</span>
                            </button>
                            <small>As próximas escolhas aparecem na tela seguinte.</small>
                        </div>
                    </div>
                </section>
            </main>
        )
    }

    if (!configuracaoHistoria) return <MesaAberta recebidas={visaoJogador.maoInicial} oferta={visaoJogador.fileira}
        ids={idsCartasSelecionadas} limite={quantidadeEscolhas} alternar={escolherNaMesa}
        iniciar={confirmarEscolha} voltar={aoVoltar} ocupada={confirmandoEscolha} erro={erroCarregamento} />

    return (
        <main className="tela-inicial tela-preparacao tela-preparacao-cartas">
            <div className="paisagem-fundo-inicial" style={imagemFundoHistoria ? { backgroundImage: `linear-gradient(180deg, rgba(16, 26, 30, 0.28), rgba(17, 28, 23, 0.44)), url('${imagemFundoHistoria}')` } : undefined} aria-hidden="true" />
            <section className="painel-inicial painel-preparacao preparacao-com-cartas preparacao-cartas" aria-labelledby="titulo-preparacao">
                <header className="cabecalho-preparacao">
                    <div className="identidade-selecao-cartas">
                        <button className="voltar-selecao-cartas" type="button" onClick={aoVoltar}>← Voltar</button>
                        <div>
                            <span>PREPARAÇÃO INICIAL</span>
                            <h1 id="titulo-preparacao">Escolha suas cartas</h1>
                        </div>
                    </div>
                    <div className="acoes-selecao-cartas">
                        <span className="progresso-selecao-cartas" aria-live="polite"><b>{idsCartasSelecionadas.length}/{quantidadeEscolhas}</b> escolhidas <small>· faltam {quantidadeEscolhas - idsCartasSelecionadas.length}</small></span>
                        <button className="comecar-selecao-cartas" type="button" onClick={confirmarEscolha} disabled={idsCartasSelecionadas.length !== quantidadeEscolhas || confirmandoEscolha}>
                            {confirmandoEscolha ? 'Confirmando…' : 'Começar jogo →'}
                        </button>
                    </div>
                </header>

                <div className="conteudo-preparacao conteudo-selecao-cartas">
                    {erroCarregamento && <p className="erro-inicial" role="alert">{erroCarregamento}</p>}
                    <section className="mao-inicial" aria-label="Cartas iniciais recebidas">
                        <div className="rotulo-secao-preparacao"><h2>Sua mão inicial</h2></div>
                        <div className="fileira-inicial">
                            {visaoJogador.maoInicial.map((copia) => <CartaPreparacao key={copia.idDaCopia} copia={copia} />)}
                        </div>
                        <aside className="resumo-mao-cartas" aria-label="Resumo da mão inicial">
                            <h3>Mão para a partida</h3>
                            <p>{visaoJogador.maoInicial.length} cartas recebidas</p>
                            <p>+ {idsCartasSelecionadas.length} {idsCartasSelecionadas.length === 1 ? 'carta escolhida' : 'cartas escolhidas'}</p>
                            {idsCartasSelecionadas.length > 0 && <p className="nomes-cartas-escolhidas">{visaoJogador.fileira.filter((copia) => idsCartasSelecionadas.includes(copia.idDaCopia)).map((copia) => copia.carta.nome).join(' · ')}</p>}
                            <span>Você pode passar o mouse sobre as cartas para consultar habitat, clima e efeitos.</span>
                        </aside>
                    </section>

                    <section className="selecao-fileira" aria-label={`Escolha ${quantidadeEscolhas} cartas da fileira`}>
                        <div className="rotulo-secao-preparacao"><h2>Opções da fileira</h2></div>
                        {cartaEmFoco ? <div className="carrossel-escolha-cartas">
                                    <div className="cabecalho-carrossel-cartas" aria-live="polite">
                                        <span>Carta {indiceCartaEmFoco + 1} de {visaoJogador.fileira.length}</span>
                                        {cartaEmFocoSelecionada && <strong>✓ Selecionada</strong>}
                                    </div>
                                    <div className="corpo-carrossel-cartas">
                                        <div className="navegacao-carrossel-cartas">
                                            <button type="button" className="seta-carrossel-cartas" aria-label="Carta anterior" onClick={() => setIndiceCartaEmFoco((indice) => Math.max(0, indice - 1))} disabled={indiceCartaEmFoco === 0}><svg aria-hidden="true" viewBox="0 0 24 24" fill="none"><path d="m14.5 5-7 7 7 7" /></svg></button>
                                            <CartaPreparacao copia={cartaEmFoco} selecionada={cartaEmFocoSelecionada} mostrarTooltip={false} />
                                            <button type="button" className="seta-carrossel-cartas" aria-label="Próxima carta" onClick={() => setIndiceCartaEmFoco((indice) => Math.min(visaoJogador.fileira.length - 1, indice + 1))} disabled={indiceCartaEmFoco === visaoJogador.fileira.length - 1}><svg aria-hidden="true" viewBox="0 0 24 24" fill="none"><path d="m9.5 5 7 7-7 7" /></svg></button>
                                        </div>
                                        <div className="painel-detalhes-carrossel-cartas">
                                            <DetalhesCartaPreparacao copia={cartaEmFoco} className="detalhes-fixos-carrossel-cartas" />
                                            <button type="button" className={`selecionar-carrossel-cartas ${cartaEmFocoSelecionada ? 'selecionar-carrossel-cartas-ativo' : ''}`} onClick={() => alternarSelecao(cartaEmFoco.idDaCopia)} disabled={!cartaEmFocoSelecionada && idsCartasSelecionadas.length >= quantidadeEscolhas} aria-pressed={cartaEmFocoSelecionada}>
                                                <span aria-hidden="true">✓</span>{cartaEmFocoSelecionada ? 'Selecionada · remover' : 'Selecionar carta'}
                                            </button>
                                            {!cartaEmFocoSelecionada && idsCartasSelecionadas.length >= quantidadeEscolhas && <small className="aviso-limite-carrossel-cartas">Remova uma seleção para escolher esta carta.</small>}
                                        </div>
                                    </div>
                                </div> : <p>Nenhuma carta disponível na fileira.</p>}
                    </section>
                </div>
            </section>
        </main>
    )
}
