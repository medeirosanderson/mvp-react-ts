import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { AVATARES_SOLO, avatarDoPerfil, distribuirPerfisSolo, type PerfilSolo } from '../dados/perfisSolo'
import CabecalhoPerfilSolo from './CabecalhoPerfilSolo'
import { progressoNivelSolo } from '../dados/progressaoSoloCore.mjs'
import { migrarPresetsSolo } from '../dados/baralhosSolo'
import { cartasCaatinga } from '../dados/cartasCaatinga'
import { gravarPerfisContaLocais } from '../servicos/perfisContaApi'
import { classeSeloHabitat } from '../dados/estiloHabitat'
import { regrasPredacao } from '../dados/regrasPredacao'
import { raridadeConservacaoCarta } from '../dados/raridadeConservacao'
import IndicadoresCarta from './IndicadoresCarta'
import {
    cartasAnimaisIniciais, cartasDoRascunhoInicial, cartasPredadorasIniciais, cartasVegetacaoInicial,
    contarCopias, QUANTIDADES_BARALHO_INICIAL, rascunhoBaralhoVazio,
    sortearAnimaisIniciais, sortearPredadorInicial, sortearVegetacoesIniciais,
    validarRascunhoBaralhoInicial, type RascunhoBaralhoInicial,
} from '../dados/selecaoBaralhoInicial'
import './TelaPerfisSolo.css'
import './IdentidadeCartas.css'

const chavePerfis = 'biosdeck.perfisConta.v1'
const formatarXP = new Intl.NumberFormat('pt-BR')

type Props = {
    aoVoltar: () => void
    aoContinuar: (perfil: PerfilSolo) => void
    aoExcluir: (id: string) => void
    nickConta?: string
}

type AcaoPerfil =
    | { tipo: 'criar'; slot: number }
    | { tipo: 'editar' | 'excluir'; perfil: PerfilSolo }

function lerPerfis(): PerfilSolo[] {
    try {
        const dados: unknown = JSON.parse(localStorage.getItem(chavePerfis) ?? '[]')
        return Array.isArray(dados)
            ? dados.filter((perfil): perfil is PerfilSolo =>
                typeof perfil?.id === 'string' && typeof perfil?.nome === 'string').map(perfil => ({
                    ...perfil,
                    moedas: Number.isFinite(perfil.moedas) ? Math.max(0, Number(perfil.moedas)) : 0,
                    ...migrarPresetsSolo(perfil),
                }))
            : []
    } catch {
        return []
    }
}

function DialogoPerfil({ children, aoFechar }: { children: ReactNode; aoFechar: () => void }) {
    const dialogo = useRef<HTMLDialogElement>(null)

    useEffect(() => {
        dialogo.current?.showModal()
    }, [])

    return <dialog ref={dialogo} className="dialogo-perfil-solo" aria-labelledby="titulo-dialogo-perfil"
        onCancel={evento => { evento.preventDefault(); aoFechar() }}>
        <button type="button" className="fechar-dialogo-perfil botao-fechar-padronizado" aria-label="Fechar janela do perfil" onClick={aoFechar}>×</button>
        {children}
    </dialog>
}

function SeletorBaralhoInicial({ rascunho, aoMudar, aoVoltarIdentidade, aoConfirmar }: {
    rascunho: RascunhoBaralhoInicial
    aoMudar: (rascunho: RascunhoBaralhoInicial) => void
    aoVoltarIdentidade: () => void
    aoConfirmar: () => void
}) {
    const [etapa, setEtapa] = useState<'vegetacoes' | 'predador' | 'animais' | 'revisao'>('vegetacoes')
    const [busca, setBusca] = useState('')
    const alvo = etapa === 'vegetacoes' ? QUANTIDADES_BARALHO_INICIAL.vegetacoes
        : etapa === 'predador' ? QUANTIDADES_BARALHO_INICIAL.predadores
            : etapa === 'animais' ? QUANTIDADES_BARALHO_INICIAL.animais : 30
    const grupo = etapa === 'vegetacoes' ? rascunho.vegetacoes : rascunho.animais
    const total = etapa === 'predador' ? Number(Boolean(rascunho.predador)) : contarCopias(grupo)
    const opcoes = etapa === 'vegetacoes' ? cartasVegetacaoInicial
        : etapa === 'predador' ? cartasPredadorasIniciais : cartasAnimaisIniciais
    const filtradas = opcoes.filter(carta => carta.nome.toLocaleLowerCase('pt-BR').includes(busca.trim().toLocaleLowerCase('pt-BR')))
    const etapaAtual = etapa === 'revisao' ? 3 : etapa === 'vegetacoes' ? 0 : etapa === 'predador' ? 1 : 2
    const cartasRevisao = Object.entries(cartasDoRascunhoInicial(rascunho)).flatMap(([id, quantidade]) =>
        Array.from({ length: quantidade }, (_, indice) => ({ id, indice })))

    function quantidade(id: string) { return grupo[id] ?? 0 }

    function avancar() {
        setBusca('')
        if (etapa === 'vegetacoes') setEtapa('predador')
        else if (etapa === 'predador') setEtapa('animais')
        else setEtapa('revisao')
    }

    function voltar() {
        setBusca('')
        if (etapa === 'predador') setEtapa('vegetacoes')
        else if (etapa === 'animais') setEtapa('predador')
        else if (etapa === 'revisao') setEtapa('animais')
        else aoVoltarIdentidade()
    }

    function alterarQuantidade(id: string, delta: number) {
        const atual = quantidade(id)
        const proxima = Math.max(0, Math.min(2, atual + delta))
        if (proxima === atual || (delta > 0 && total >= alvo)) return
        const novoGrupo = { ...grupo }
        if (proxima === 0) delete novoGrupo[id]
        else novoGrupo[id] = proxima
        aoMudar(etapa === 'vegetacoes' ? { ...rascunho, vegetacoes: novoGrupo } : { ...rascunho, animais: novoGrupo })
    }

    return <section className={`seletor-baralho-inicial ${etapa === 'revisao' ? 'em-revisao' : ''}`} aria-label="Montagem do baralho inicial">
        <div className="seletor-inicial-cabecalho">
            <div>
                <h3>{etapa === 'revisao' ? 'Revise seu baralho inicial' : etapa === 'vegetacoes' ? 'Escolha 8 vegetações' : etapa === 'predador' ? 'Escolha 1 predador' : 'Escolha 21 animais'}</h3>
                <p>{etapa === 'revisao' ? 'Confira as 30 cartas antes de confirmar a criação do perfil.' : 'Até duas cópias por espécie. As opções pertencem aos três baralhos predefinidos.'}</p>
            </div>
            {etapa !== 'revisao' && <button type="button" className="sortear-baralho-inicial" onClick={() => {
                if (etapa === 'vegetacoes') aoMudar({ ...rascunho, vegetacoes: sortearVegetacoesIniciais() })
                else if (etapa === 'predador') aoMudar({ ...rascunho, predador: sortearPredadorInicial() })
                else aoMudar({ ...rascunho, animais: sortearAnimaisIniciais() })
            }}>{etapa === 'vegetacoes' ? 'Sortear vegetações' : etapa === 'predador' ? 'Sortear predador' : 'Sortear animais'}</button>}
        </div>
        <ol className="etapas-baralho-inicial" aria-label="Etapas de escolha do baralho">
            {([
                ['Vegetações', QUANTIDADES_BARALHO_INICIAL.vegetacoes, contarCopias(rascunho.vegetacoes)],
                ['Predador', QUANTIDADES_BARALHO_INICIAL.predadores, Number(Boolean(rascunho.predador))],
                ['Animais', QUANTIDADES_BARALHO_INICIAL.animais, contarCopias(rascunho.animais)],
                ['Revisão', 30, cartasRevisao.length],
            ] as const).map(([titulo, limite, escolhido], indice) => <li key={titulo}
                className={`${indice === etapaAtual ? 'atual' : ''} ${indice < etapaAtual ? 'concluida' : ''}`}>
                <span>{indice + 1}. {titulo}</span><strong>{escolhido}/{limite}</strong>
            </li>)}
        </ol>
        {etapa === 'revisao' ? <div className="revisao-baralho-inicial" aria-label="As 30 cartas escolhidas">
            {cartasRevisao.map(({ id, indice }) => {
                const carta = cartasCaatinga.find(item => item.id === id)!
                return <article key={`${id}-${indice}`} className={`carta-revisao-inicial carta-preparacao ${carta.tipo === 'Vegetação' ? 'carta-preparacao-planta' : 'carta-preparacao-animal'} ${classeSeloHabitat(carta.habitatPrincipal)} ${regrasPredacao[carta.id] ? 'carta-predadora' : ''} ${raridadeConservacaoCarta(carta.id) ? 'carta-rara-conservacao' : ''}`}>
                    <span className="imagem-carta-preparacao"><img src={`/cartas/guache-otimizada/${id}.webp`} alt="" loading="lazy" /></span>
                    <span className="carta-rodape-nome"><span className="nome-destaque-carta">{carta.nome}</span></span>
                    <IndicadoresCarta habitat={carta.habitatPrincipal} energia={carta.custo} pontos={carta.pontosBase} />
                </article>
            })}
        </div> : <>
            <label className="busca-baralho-inicial">Buscar carta
                <input type="search" value={busca} onChange={evento => setBusca(evento.target.value)} placeholder="Nome da espécie" />
            </label>
            <div className="cartas-baralho-inicial" aria-label={etapa === 'vegetacoes' ? 'Opções de vegetação' : etapa === 'predador' ? 'Opções de predador' : 'Opções de outros animais'}>
                {filtradas.map(carta => {
                    const selecionada = etapa === 'predador' ? rascunho.predador === carta.id : quantidade(carta.id) > 0
                    const copias = etapa === 'predador' ? Number(selecionada) : quantidade(carta.id)
                    return <article key={carta.id} className={`carta-opcao-inicial ${selecionada ? 'selecionada' : ''}`}>
                        <button type="button" className={`carta-opcao-inicial-selecionar carta-preparacao ${carta.tipo === 'Vegetação' ? 'carta-preparacao-planta' : 'carta-preparacao-animal'} ${classeSeloHabitat(carta.habitatPrincipal)} ${regrasPredacao[carta.id] ? 'carta-predadora' : ''} ${raridadeConservacaoCarta(carta.id) ? 'carta-rara-conservacao' : ''}`} onClick={() => etapa === 'predador'
                            ? aoMudar({ ...rascunho, predador: carta.id })
                            : copias === 0 && alterarQuantidade(carta.id, 1)} aria-pressed={selecionada}>
                            <span className="imagem-carta-preparacao"><img src={`/cartas/guache-otimizada/${carta.id}.webp`} alt="" loading="lazy" /></span>
                            <span className="carta-rodape-nome"><span className="nome-destaque-carta">{carta.nome}</span></span>
                            <IndicadoresCarta habitat={carta.habitatPrincipal} energia={carta.custo} pontos={carta.pontosBase} />
                        </button>
                        {etapa === 'predador' ? <span className="predador-unico-inicial">{selecionada ? 'Escolhido · cópia única' : 'Escolher predador'}</span>
                            : <div className="controle-copias-inicial" aria-label={`Cópias de ${carta.nome}`}>
                                <button type="button" aria-label={`Remover cópia de ${carta.nome}`} disabled={copias === 0} onClick={() => alterarQuantidade(carta.id, -1)}>−</button>
                                <span>{copias}/2</span>
                                <button type="button" aria-label={`Adicionar cópia de ${carta.nome}`} disabled={copias >= 2 || contarCopias(grupo) >= alvo} onClick={() => alterarQuantidade(carta.id, 1)}>+</button>
                            </div>}
                    </article>
                })}
                {filtradas.length === 0 && <p className="nenhuma-carta-inicial">Nenhuma carta encontrada.</p>}
            </div>
        </>}
        <div className="navegacao-baralho-inicial">
            <button type="button" className="voltar-etapa-inicial" onClick={voltar}>{etapa === 'vegetacoes' ? 'Voltar aos dados do perfil' : etapa === 'revisao' ? 'Voltar à seleção' : 'Voltar'}</button>
            {etapa === 'revisao' ? <button type="button" className="confirmar-baralho-inicial" onClick={aoConfirmar} disabled={Boolean(validarRascunhoBaralhoInicial(rascunho))}>Confirmar perfil</button>
                : <button type="button" className="avancar-etapa-inicial" onClick={avancar} disabled={total !== alvo}>{etapa === 'animais' ? 'Revisar baralho' : 'Continuar'}</button>}
        </div>
    </section>
}

function EditorPerfil({ perfil, nickConta, aoSalvar, aoFechar }: {
    perfil?: PerfilSolo
    nickConta?: string
    aoSalvar: (campos: Pick<PerfilSolo, 'nome' | 'avatar' | 'baralho'> & Partial<Pick<PerfilSolo, 'colecao' | 'presets' | 'presetAtivoId'>>) => void
    aoFechar: () => void
}) {
    const [nome, setNome] = useState(perfil?.nome ?? nickConta ?? '')
    const [avatar, setAvatar] = useState<number | null>(perfil?.avatar ?? null)
    const [escolhendoBaralho, setEscolhendoBaralho] = useState(false)
    const [rascunho, setRascunho] = useState<RascunhoBaralhoInicial>(rascunhoBaralhoVazio)
    const avatarEscolhido = avatar === null ? null : avatarDoPerfil(avatar)

    function confirmar(evento: FormEvent<HTMLFormElement>) {
        evento.preventDefault()
        if (!nome.trim() || avatar === null) return
        if (!perfil && !escolhendoBaralho) {
            setEscolhendoBaralho(true)
            return
        }
        if (perfil) aoSalvar({ nome: nome.trim(), avatar, baralho: perfil.baralho })
    }

    function confirmarBaralho() {
        if (!nome.trim() || avatar === null || validarRascunhoBaralhoInicial(rascunho)) return
        const cartas = cartasDoRascunhoInicial(rascunho)
        aoSalvar({ nome: nome.trim(), avatar, baralho: 'Personalizado', colecao: cartas,
            presets: [{ id: 'preset-1', nome: 'Meu primeiro baralho', cartas }], presetAtivoId: 'preset-1' })
    }

    return <form onSubmit={confirmar}>
        <h2 id="titulo-dialogo-perfil">{perfil ? 'Editar perfil' : 'Criar perfil'}</h2>
        {escolhendoBaralho ? <>
            <p className="resumo-novo-perfil">
                {avatarEscolhido && <img src={avatarEscolhido.imagem} alt={avatarEscolhido.nome} />}
                <strong>{nome.trim()}</strong>
            </p>
            <SeletorBaralhoInicial rascunho={rascunho} aoMudar={setRascunho}
                aoVoltarIdentidade={() => setEscolhendoBaralho(false)} aoConfirmar={confirmarBaralho} />
        </> : <>
            <label className="nome-editor-perfil">{nickConta ? 'Nick da conta' : 'Nome do perfil'}
                <input autoFocus required maxLength={24} value={nome} readOnly={Boolean(nickConta)}
                    onChange={evento => setNome(evento.target.value)} />
            </label>
            <fieldset className="escolha-avatar-perfil">
                <legend>Escolha seu avatar</legend>
                {([['Animais', 0, 15], ['Vegetações', 15, 25]] as const).map(([grupo, inicio, fim]) =>
                    <section key={grupo}>
                        <h3>{grupo}</h3>
                        <div className="grade-avatares-perfil">
                            {AVATARES_SOLO.slice(inicio, fim).map(([id, rotulo], indice) => {
                                const posicao = inicio + indice
                                const avatarDaOpcao = avatarDoPerfil(posicao)
                                return <label key={id}>
                                    <input type="radio" name="avatar" value={id}
                                        checked={avatar === posicao} onChange={() => setAvatar(posicao)} />
                                    <img src={avatarDaOpcao.imagem} alt="" />
                                    <span>{rotulo}</span>
                                </label>
                            })}
                        </div>
                    </section>
                )}
            </fieldset>
        </>}
        {!escolhendoBaralho && <div className="acoes-dialogo-perfil">
            <button type="button" onClick={aoFechar}>Cancelar</button>
            <button type="submit" disabled={!nome.trim() || avatar === null}>
                {perfil ? 'Salvar alterações' : 'Escolher cartas'}
            </button>
        </div>}
    </form>
}

export default function TelaPerfisSolo({ aoVoltar, aoContinuar, aoExcluir, nickConta }: Props) {
    const [perfis, setPerfis] = useState(lerPerfis)
    const [acao, setAcao] = useState<AcaoPerfil | null>(null)
    const [erro, setErro] = useState('')
    const slots = distribuirPerfisSolo(perfis)

    useEffect(() => {
        if (!nickConta || perfis.some(perfil => perfil.nome.toLocaleLowerCase('pt-BR') === nickConta.toLocaleLowerCase('pt-BR'))) return
        const slotLivre = slots.findIndex(perfil => perfil === null)
        if (slotLivre >= 0) setAcao({ tipo: 'criar', slot: slotLivre })
    }, [nickConta])

    function gravar(lista: PerfilSolo[]) {
        try {
            gravarPerfisContaLocais(lista)
            setPerfis(lista)
            return true
        } catch {
            setErro('Não foi possível salvar as alterações neste navegador.')
            return false
        }
    }

    function abrir(acaoEscolhida: AcaoPerfil) {
        setErro('')
        setAcao(acaoEscolhida)
    }

    function fechar() {
        setErro('')
        setAcao(null)
    }

    function salvar(campos: Pick<PerfilSolo, 'nome' | 'avatar' | 'baralho'> & Partial<Pick<PerfilSolo, 'colecao' | 'presets' | 'presetAtivoId'>>) {
        const lista = slots.filter(perfil => perfil !== null)
        if (acao?.tipo === 'criar' && slots[acao.slot] === null) {
            const novo = { ...campos, id: crypto.randomUUID(), xp: 0, moedas: 0, ...migrarPresetsSolo(campos), slot: acao.slot }
            if (gravar([...lista, novo])) {
                fechar()
                if (nickConta) aoContinuar(novo)
            }
        } else if (acao?.tipo === 'editar') {
            const id = acao.perfil.id
            if (gravar(lista.map(perfil => perfil.id === id ? { ...perfil, ...campos } : perfil))) fechar()
        }
    }

    function excluir(perfil: PerfilSolo) {
        const restantes = slots.filter(p => p !== null).filter(p => p.id !== perfil.id)
        if (!gravar(restantes)) return
        aoExcluir(perfil.id)
        fechar()
    }

    return <main className={`tela-perfis-solo${nickConta ? ' tela-perfis-conta' : ''}`}>
        <div className="cena-perfis-solo">
            <CabecalhoPerfilSolo aoVoltar={aoVoltar} selecaoPerfis rotuloVoltar={nickConta ? 'Sair' : undefined}
                logoImagem={nickConta ? '/branding/biosdeck-logo-xilogravura-verde-cobre-folhas-verdes.png' : undefined} />
            <section className="selecao-perfis-solo" aria-labelledby="titulo-perfis">
                <div className="barra-perfis-solo">
                    <h1 id="titulo-perfis"><img src="/perfis-solo/titulo.svg" alt="Seus perfis" /></h1>
                </div>
                <div className="grade-perfis-solo">
                    {slots.map((perfil, slot) => {
                        if (!perfil) return <button key={slot} className="botao-arte slot-perfil-vazio" type="button"
                            aria-label={'Criar perfil no espaço ' + (slot + 1)}
                            onClick={() => abrir({ tipo: 'criar', slot })}>
                            <span className="sinal-slot-perfil" aria-hidden="true">+</span>
                            <span className="rotulo-slot-perfil">Criar perfil</span>
                        </button>
                        const avatar = avatarDoPerfil(perfil.avatar)
                        const xp = Number.isFinite(perfil.xp) ? Math.max(0, perfil.xp) : 0
                        const progresso = progressoNivelSolo(xp)
                        return <article key={slot} className="cartao-perfil-solo">
                            <div className="retrato-perfil-solo">
                                <img src={avatar.imagem} alt={avatar.nome} />
                                <span className="nivel-perfil-solo" role="img" aria-label={`Nível ${progresso.nivel}`}>{progresso.nivel}</span>
                            </div>
                            <div className="info-perfil-solo">
                                <h2 title={perfil.nome}>{perfil.nome}</h2>
                                <div className="xp-perfil-solo">
                                    <span>XP</span>
                                    <progress value={progresso.percentual} max={100} aria-label={progresso.proximo === null ? 'Nível máximo alcançado' : `Progresso para o nível ${progresso.nivel + 1}`} />
                                    <strong>{progresso.proximo === null ? `${formatarXP.format(xp)} XP` : `${formatarXP.format(progresso.atual)} / ${formatarXP.format(progresso.necessario)}`}</strong>
                                </div>
                            </div>
                            <div className="acoes-cartao-perfil">
                                <button type="button" className="botao-acao-perfil continuar"
                                    aria-label={'Continuar com ' + perfil.nome} onClick={() => aoContinuar(perfil)}>
                                    <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M7 4.8c0-.8.9-1.3 1.6-.8l10.1 6.8a1.4 1.4 0 0 1 0 2.4L8.6 20A1 1 0 0 1 7 19.2z" fill="currentColor" /></svg>
                                    <span>Continuar</span>
                                </button>
                                <button type="button" className="botao-acao-perfil editar" aria-label={'Editar perfil de ' + perfil.nome}
                                    onClick={() => abrir({ tipo: 'editar', perfil })}>
                                    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m14 5 5 5M4 20l4.2-.9L19 8.3a2.1 2.1 0 0 0-3-3L5.2 16.1z" /><path d="M4 20h16" /></svg>
                                    <span>Editar</span>
                                </button>
                                <button type="button" className="botao-acao-perfil excluir" aria-label={'Excluir perfil de ' + perfil.nome}
                                    onClick={() => abrir({ tipo: 'excluir', perfil })}>
                                    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 7h16M10 11v6m4-6v6M5 7l1 14h12l1-14M9 7V4h6v3" /></svg>
                                    <span>Excluir</span>
                                </button>
                            </div>
                        </article>
                    })}
                </div>
            </section>
        </div>
        {acao && <DialogoPerfil aoFechar={fechar}>
            {acao.tipo === 'excluir' ? <>
                <h2 id="titulo-dialogo-perfil">Excluir perfil?</h2>
                <p>Excluir o perfil <strong>{acao.perfil.nome}</strong> deste computador?</p>
                <div className="acoes-dialogo-perfil">
                    <button autoFocus type="button" onClick={fechar}>Cancelar</button>
                    <button type="button" onClick={() => excluir(acao.perfil)}>Excluir</button>
                </div>
            </> : <EditorPerfil perfil={acao.tipo === 'editar' ? acao.perfil : undefined} nickConta={acao.tipo === 'criar' ? nickConta : undefined}
                aoFechar={fechar} aoSalvar={salvar} />}
            {erro && <p role="alert">{erro}</p>}
        </DialogoPerfil>}
    </main>
}
