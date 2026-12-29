import { useEffect, useMemo, useState } from 'react'
import { cartasCaatinga } from '../dados/cartasCaatinga'
import {
    NIVEIS_DESBLOQUEIO_PRESET_SOLO, copiaCartasPresetSolo, limitePresetsSolo,
    migrarPresetsSolo, totalCartasPresetSolo, validarPresetSolo,
    type PresetSolo,
} from '../dados/baralhosSolo'
import { progressoNivelSolo } from '../dados/progressaoSoloCore.mjs'
import { avatarDoPerfil, type PerfilSolo } from '../dados/perfisSolo'
import { regrasPredacao } from '../dados/regrasPredacao.ts'
import { raridadeConservacaoCarta } from '../dados/raridadeConservacao.ts'
import { classeSeloHabitat } from '../dados/estiloHabitat'
import { cartaCorrespondeFiltrosSolo } from '../dados/filtrosCartasSolo'
import CabecalhoPerfilSolo from './CabecalhoPerfilSolo'
import FiltrosCartasSolo from './FiltrosCartasSolo'
import JanelaSolo from './JanelaSolo'
import IndicadoresCarta from './IndicadoresCarta'
import './TelaBaralhosSolo.css'
import './FundoTelasSolo.css'
import './IdentidadeCartas.css'

const numero = new Intl.NumberFormat('pt-BR')
const vegetacoesIniciais = new Set(['junco', 'umbuizeiro', 'umbuzeiro', 'capim-panasco', 'juazeiro', 'jurema-preta', 'chapeu-de-couro', 'lentilha-dagua', 'mandacaru', 'xique-xique', 'facheiro', 'ninfeia', 'taboa', 'ingazeiro-de-margem', 'catingueira'])
const nomesEspeciais: Record<string, string> = {
    punare: 'Punaré', acara: 'Acará', 'cascudo-preto': 'Cascudo-preto', matrinxa: 'Matrinxã',
    'pacu-do-sao-francisco': 'Pacu-do-São-Francisco', 'pira-tamandua': 'Pirá-tamanduá',
    'chapeu-de-couro': 'Chapéu-de-couro', 'lentilha-dagua': 'Lentilha-d’água', ninfeia: 'Ninfeia',
    umbuizeiro: 'Umbuzeiro',
}
const habitats = ['Todos', 'Água', 'Arbustos', 'Árvores', 'Campo aberto', 'Rocha']

type EscopoColecao = 'fora' | 'todas'

function nomeCarta(id: string) {
    return cartasCaatinga.find(carta => carta.id === id)?.nome ?? nomesEspeciais[id] ?? id.replaceAll('-', ' ').replace(/\b\p{L}/gu, letra => letra.toLocaleUpperCase('pt-BR'))
}

function tipoCarta(id: string) {
    return cartasCaatinga.find(carta => carta.id === id)?.tipo ?? (vegetacoesIniciais.has(id) ? 'Vegetação' : 'Animal')
}

function habitatCarta(id: string) {
    return cartasCaatinga.find(carta => carta.id === id)?.habitatPrincipal ?? 'Habitat pendente'
}

function CartaComposicao({ id, origem, aoAdicionar, aoRemover, maximo, selecionada, aoSelecionar }: {
    id: string
    origem: 'preset' | 'colecao'
    aoAdicionar: () => void
    aoRemover: () => void
    maximo: number
    selecionada: boolean
    aoSelecionar: () => void
}) {
    const carta = cartasCaatinga.find(item => item.id === id)
    const [imagemFalhou, setImagemFalhou] = useState(false)
    const classes = `baralhos-solo-carta-grade ${tipoCarta(id) === 'Vegetação' ? 'vegetacao' : 'animal'} ${carta ? classeSeloHabitat(carta.habitatPrincipal) : ''} ${raridadeConservacaoCarta(id) ? 'rara' : ''} ${regrasPredacao[id] ? 'predadora' : ''} ${selecionada ? 'selecionada' : ''}`
    return <article className={classes}>
        <button type="button" className="baralhos-solo-carta-resumo" onClick={aoSelecionar} aria-haspopup="dialog" aria-label={`Detalhes de ${nomeCarta(id)}`}>
            <span className="baralhos-solo-arte-carta">
                {carta && !imagemFalhou ? <img src={`/cartas/guache-otimizada/${id}.webp`} alt={`Ilustração de ${carta.nome}`} loading="lazy" onError={() => setImagemFalhou(true)} />
                    : <span aria-hidden="true">{tipoCarta(id) === 'Vegetação' ? '❧' : '✧'}</span>}
            </span>
            <span className="carta-rodape-nome"><span className="nome-destaque-carta">{nomeCarta(id)}</span></span>
            <IndicadoresCarta habitat={carta?.habitatPrincipal} energia={carta?.custo ?? '—'} pontos={carta?.pontosBase ?? '—'} />
        </button>
        {origem === 'preset' ? <button type="button" className="baralhos-solo-acao-carta-flutuante" onClick={aoRemover} disabled={maximo <= 0} aria-label={`Remover uma cópia de ${nomeCarta(id)} do preset`} title="Remover uma cópia">−</button>
            : <button type="button" className="baralhos-solo-acao-carta-flutuante" onClick={aoAdicionar} disabled={maximo <= 0} aria-label={`Adicionar uma cópia de ${nomeCarta(id)} ao preset`} title="Adicionar uma cópia">＋</button>}
    </article>
}

export default function TelaBaralhosSolo({ perfil, aoVoltar, aoAtualizarPerfil, aoAbrirLoja, aoAbrirBiblioteca }: {
    perfil: PerfilSolo
    aoAbrirLoja: () => void
    aoAbrirBiblioteca: (id: string) => void
    aoVoltar: () => void
    aoAtualizarPerfil: (perfil: PerfilSolo) => void
}) {
    const dados = migrarPresetsSolo(perfil)
    const [buscarPreset, setBuscarPreset] = useState('')
    const [buscarColecao, setBuscarColecao] = useState('')
    const [tipoPreset, setTipoPreset] = useState<string[]>([])
    const [tipoColecao, setTipoColecao] = useState<string[]>([])
    const [habitatPreset, setHabitatPreset] = useState<string[]>([])
    const [habitatColecao, setHabitatColecao] = useState<string[]>([])
    const [climaPreset, setClimaPreset] = useState<string[]>([])
    const [climaColecao, setClimaColecao] = useState<string[]>([])
    const [caracteristicaPreset, setCaracteristicaPreset] = useState<string[]>([])
    const [caracteristicaColecao, setCaracteristicaColecao] = useState<string[]>([])
    const [escopoColecao, setEscopoColecao] = useState<EscopoColecao>('fora')
    const [nomePreset, setNomePreset] = useState('')
    const [cartaEmFoco, setCartaEmFoco] = useState<string | null>(null)
    const [colecaoAberta, setColecaoAberta] = useState(false)
    const [editandoNome, setEditandoNome] = useState(false)
    const nivel = progressoNivelSolo(Math.max(0, Number(perfil.xp) || 0)).nivel
    const limitePresets = limitePresetsSolo(nivel)
    const presetAtivo = dados.presets.find(preset => preset.id === dados.presetAtivoId) ?? dados.presets[0]
    useEffect(() => setNomePreset(presetAtivo.nome), [presetAtivo.id, presetAtivo.nome])
    const cartasPreset = useMemo(() => Object.entries(presetAtivo.cartas).filter(([, quantidade]) => quantidade > 0), [presetAtivo])
    const totalPreset = totalCartasPresetSolo(presetAtivo.cartas)
    const idsColecao = Object.entries(dados.colecao).filter(([, quantidade]) => quantidade > 0).map(([id]) => id)
    const idsColecaoExibidos = idsColecao.filter(id => escopoColecao === 'todas' || (dados.colecao[id] ?? 0) > (presetAtivo.cartas[id] ?? 0))

    function publicar(atualizado: PerfilSolo) {
        aoAtualizarPerfil(atualizado)
    }

    function editarPreset(atualizar: (preset: PresetSolo) => PresetSolo) {
        const presets = dados.presets.map(preset => preset.id === presetAtivo.id ? atualizar(preset) : preset)
        publicar({ ...perfil, ...dados, presets })
    }

    function salvarNomePreset() {
        const nome = nomePreset.trim().slice(0, 24)
        if (!nome) { setNomePreset(presetAtivo.nome); setEditandoNome(false); return }
        if (nome !== presetAtivo.nome) editarPreset(preset => ({ ...preset, nome }))
        else setNomePreset(nome)
        setEditandoNome(false)
    }

    function selecionarPreset(id: string) {
        const existente = dados.presets.find(preset => preset.id === id)
        if (existente) { publicar({ ...perfil, ...dados, presetAtivoId: id }); return }
        const indice = Number(id.replace('preset-', '')) - 1
        if (!Number.isInteger(indice) || indice < dados.presets.length || indice >= limitePresets) return
        const criado: PresetSolo = { id, nome: `Preset ${indice + 1}`, cartas: copiaCartasPresetSolo(presetAtivo.cartas) }
        publicar({ ...perfil, ...dados, presets: [...dados.presets, criado], presetAtivoId: id })
    }

    function adicionar(id: string) {
        const quantidade = presetAtivo.cartas[id] ?? 0
        if (totalPreset >= 50 || quantidade >= 2 || quantidade >= (dados.colecao[id] ?? 0)) return
        editarPreset(preset => ({ ...preset, cartas: { ...preset.cartas, [id]: quantidade + 1 } }))
    }

    function remover(id: string) {
        const quantidade = presetAtivo.cartas[id] ?? 0
        if (totalPreset <= 30 || quantidade <= 0) return
        const cartas = { ...presetAtivo.cartas }
        if (quantidade === 1) delete cartas[id]
        else cartas[id] = quantidade - 1
        editarPreset(preset => ({ ...preset, cartas }))
    }

    const opcoesFiltros = { tipos: ['Animal', 'Vegetação'], habitats: habitats.slice(1), climas: [...new Set(cartasCaatinga.flatMap(carta => carta.climas))], caracteristicas: ['Predadores', 'Oportunistas', 'Ameaçadas ou extintas', 'Frutíferas'] }
    const filtradasPreset = cartasPreset.filter(([id]) => cartaCorrespondeFiltrosSolo(cartasCaatinga.find(carta => carta.id === id), nomeCarta(id), { tipos: tipoPreset, habitats: habitatPreset, climas: climaPreset, caracteristicas: caracteristicaPreset }, buscarPreset))
    const filtradasColecao = idsColecaoExibidos.filter(id => cartaCorrespondeFiltrosSolo(cartasCaatinga.find(carta => carta.id === id), nomeCarta(id), { tipos: tipoColecao, habitats: habitatColecao, climas: climaColecao, caracteristicas: caracteristicaColecao }, buscarColecao))
    const cartaDetalhe = cartasCaatinga.find(carta => carta.id === cartaEmFoco)
    const erroPreset = validarPresetSolo(presetAtivo.cartas, dados.colecao)

    return <main className="baralhos-solo-cena fundo-telas-solo">
        <CabecalhoPerfilSolo aoVoltar={aoVoltar} rotuloVoltar="Voltar ao perfil" />
        <section className="baralhos-solo-pagina baralhos-solo-pagina-ampla" aria-labelledby="titulo-baralhos-solo">
            <header className="baralhos-solo-titulo">
                <p className="baralhos-solo-identidade-perfil"><img src={avatarDoPerfil(perfil.avatar).imagem} alt="" />PERFIL SOLO · {perfil.nome}</p>
                <h1 className="baralhos-solo-titulo-central" id="titulo-baralhos-solo">Meus baralhos</h1>
                <div className="baralhos-solo-acoes-topo" aria-label="Presets, loja e moedas">
                    <div className="baralhos-solo-seletor-presets" role="group" aria-label="Escolher preset">
                        {NIVEIS_DESBLOQUEIO_PRESET_SOLO.map((nivelNecessario, indice) => {
                            const id = `preset-${indice + 1}`
                            const existente = dados.presets.find(preset => preset.id === id)
                            const desbloqueado = indice < limitePresets
                            const ativo = existente?.id === presetAtivo.id
                            return <button key={id} type="button" className={`baralhos-solo-preset-numero ${ativo ? 'ativo' : ''} ${!desbloqueado ? 'bloqueado' : ''}`}
                                disabled={!desbloqueado} onClick={() => selecionarPreset(id)} aria-pressed={ativo}
                                aria-label={desbloqueado ? `Preset ${indice + 1}${existente ? `: ${existente.nome}` : ''}${ativo ? ', ativo' : ''}` : `Preset ${indice + 1}, bloqueado até o nível ${nivelNecessario}`}>
                                {indice + 1}{!desbloqueado && <span aria-hidden="true">🔒</span>}
                            </button>
                        })}
                    </div>
                    <button className="baralhos-solo-botao-loja" type="button" onClick={() => setColecaoAberta(true)}>Adicionar cartas</button>
                    <button className="baralhos-solo-botao-loja" type="button" onClick={aoAbrirLoja}>Loja <span aria-hidden="true">›</span></button>
                    <span className="baralhos-solo-saldo"><img src="/icones/moeda-biosdeck-amarela.png" alt="" />{numero.format(perfil.moedas ?? 0)} moedas</span>
                </div>
            </header>
            <div className="baralhos-solo-colunas">
                <section className="baralhos-solo-painel baralhos-solo-editor" aria-labelledby="titulo-preset-ativo">
                    <header className="baralhos-solo-painel-topo">
                        <div className="baralhos-solo-painel-cabecalho-principal">
                            <div className="baralhos-solo-painel-identidade">
                                <div className="baralhos-solo-titulo-preset"><h2 id="titulo-preset-ativo">{presetAtivo.nome}</h2>
                                    {editandoNome ? <input autoFocus maxLength={24} value={nomePreset} onChange={evento => setNomePreset(evento.target.value.slice(0, 24))} onBlur={salvarNomePreset} onKeyDown={evento => { if (evento.key === 'Enter') evento.currentTarget.blur(); if (evento.key === 'Escape') { setNomePreset(presetAtivo.nome); setEditandoNome(false) } }} aria-label="Editar nome do preset" />
                                        : <button type="button" className="baralhos-solo-editar-nome" onClick={() => { setNomePreset(presetAtivo.nome); setEditandoNome(true) }} aria-label={`Editar nome do preset ${presetAtivo.nome}`} title="Editar nome do preset">✎</button>}
                                </div>
                                <small>{totalPreset} cartas</small>
                            </div>
                            <div className="baralhos-solo-filtros baralhos-solo-filtros-preset">
                                <input type="search" placeholder="Buscar no baralho" aria-label="Buscar no baralho" value={buscarPreset} onChange={evento => setBuscarPreset(evento.target.value)} />
                                <FiltrosCartasSolo idPainel="painel-filtros-preset-solo" opcoes={opcoesFiltros} tiposSelecionados={tipoPreset} habitatsSelecionados={habitatPreset} climasSelecionados={climaPreset} caracteristicasSelecionadas={caracteristicaPreset} aoMudarTipos={setTipoPreset} aoMudarHabitats={setHabitatPreset} aoMudarClimas={setClimaPreset} aoMudarCaracteristicas={setCaracteristicaPreset} aoLimpar={() => { setBuscarPreset(''); setTipoPreset([]); setHabitatPreset([]); setClimaPreset([]); setCaracteristicaPreset([]) }} />
                            </div>
                        </div>
                        <label className="baralhos-solo-contador"><strong>{totalPreset} / 50 cartas</strong><progress value={totalPreset} max={50} aria-label="Cartas no preset" /></label>
                    </header>
                    <div className="baralhos-solo-lista" aria-label="Cartas no preset" tabIndex={0}>
                        <div className="baralhos-solo-grade-cartas">
                        {filtradasPreset.length ? filtradasPreset.map(([id]) => <CartaComposicao key={id} id={id} origem="preset" maximo={totalPreset - 30} aoAdicionar={() => adicionar(id)} aoRemover={() => remover(id)} selecionada={cartaEmFoco === id} aoSelecionar={() => setCartaEmFoco(id)} />)
                            : <p className="baralhos-solo-vazio">Nenhuma carta corresponde aos filtros.</p>}
                        </div>
                    </div>
                    <p className={`baralhos-solo-regra ${erroPreset ? 'erro' : ''}`} role={erroPreset ? 'status' : undefined}>{erroPreset ?? 'Cada espécie pode aparecer até duas vezes. O preset precisa ter entre 30 e 50 cartas.'}</p>
                </section>

            </div>
        </section>
        {colecaoAberta && <JanelaSolo titulo="Adicionar cartas ao baralho" ampla aoFechar={() => setColecaoAberta(false)}>
                <section className="baralhos-solo-painel baralhos-solo-colecao" aria-labelledby="titulo-colecao-solo">
                    <header className="baralhos-solo-painel-topo">
                        <div><small id="titulo-colecao-solo">Adicione ao preset as cartas que já possui.</small></div>
                        <strong className="baralhos-solo-total-colecao">{idsColecao.length} espécies · {totalCartasPresetSolo(dados.colecao)} cartas</strong>
                    </header>
                    <div className="baralhos-solo-filtros">
                        <input type="search" placeholder="Buscar na coleção" aria-label="Buscar na coleção" value={buscarColecao} onChange={evento => setBuscarColecao(evento.target.value)} />
                        <FiltrosCartasSolo idPainel="painel-filtros-colecao-solo" opcoes={opcoesFiltros} tiposSelecionados={tipoColecao} habitatsSelecionados={habitatColecao} climasSelecionados={climaColecao} caracteristicasSelecionadas={caracteristicaColecao} aoMudarTipos={setTipoColecao} aoMudarHabitats={setHabitatColecao} aoMudarClimas={setClimaColecao} aoMudarCaracteristicas={setCaracteristicaColecao} aoLimpar={() => { setBuscarColecao(''); setTipoColecao([]); setHabitatColecao([]); setClimaColecao([]); setCaracteristicaColecao([]) }} />
                        <select aria-label="Cartas exibidas da coleção" value={escopoColecao} onChange={evento => setEscopoColecao(evento.target.value as EscopoColecao)}><option value="fora">Fora do preset</option><option value="todas">Todas da coleção</option></select>
                    </div>
                    <div className={`baralhos-solo-lista ${filtradasColecao.length === 0 && escopoColecao === 'fora' ? 'colecao-vazia-lista' : ''}`} aria-label="Cartas na coleção" tabIndex={0}>
                        <div className="baralhos-solo-grade-cartas">
                        {filtradasColecao.length ? filtradasColecao.map(id => {
                            const quantidade = dados.colecao[id] ?? 0
                            const noPreset = presetAtivo.cartas[id] ?? 0
                            return <CartaComposicao key={id} id={id} origem="colecao" maximo={Math.min(50 - totalPreset, 2 - noPreset, quantidade - noPreset)} aoAdicionar={() => adicionar(id)} aoRemover={() => remover(id)} selecionada={cartaEmFoco === id} aoSelecionar={() => setCartaEmFoco(id)} />
                        }) : <p className={`baralhos-solo-vazio ${escopoColecao === 'fora' ? 'colecao-vazia' : ''}`}>{escopoColecao === 'fora' ? 'Todas as cartas da coleção já estão neste preset. Cartas compradas na Loja aparecerão aqui.' : 'Nenhuma carta corresponde aos filtros.'}</p>}
                        </div>
                    </div>
                </section>
        </JanelaSolo>}
        {cartaEmFoco && <JanelaSolo titulo={nomeCarta(cartaEmFoco)} aoFechar={() => setCartaEmFoco(null)}>
            <div className="baralhos-solo-ficha-modal">
                <article className={`baralhos-solo-carta-grade baralhos-solo-carta-resumo baralhos-solo-carta-modal-card ${tipoCarta(cartaEmFoco) === 'Vegetação' ? 'vegetacao' : 'animal'} ${cartaDetalhe ? classeSeloHabitat(cartaDetalhe.habitatPrincipal) : ''} ${raridadeConservacaoCarta(cartaEmFoco) ? 'rara' : ''} ${regrasPredacao[cartaEmFoco] ? 'predadora' : ''}`} aria-label={`Carta ${nomeCarta(cartaEmFoco)}`}>
                    <span className="baralhos-solo-arte-carta"><img src={`/cartas/guache-otimizada/${cartaEmFoco}.webp`} alt={`Ilustração de ${nomeCarta(cartaEmFoco)}`} /></span>
                    <span className="carta-rodape-nome"><span className="nome-destaque-carta">{nomeCarta(cartaEmFoco)}</span></span>
                    <IndicadoresCarta habitat={cartaDetalhe?.habitatPrincipal} energia={cartaDetalhe?.custo ?? '—'} pontos={cartaDetalhe?.pontosBase ?? '—'} />
                </article>
                <div className="baralhos-solo-informacoes-modal">
                    <p><b>Energia:</b> {cartaDetalhe?.custo ?? '—'} · <b>Pontos:</b> {cartaDetalhe?.pontosBase ?? '—'}</p>
                    <p><b>Habitat principal:</b> {habitatCarta(cartaEmFoco)}</p>
                    <p><b>Habitats:</b> {cartaDetalhe?.habitats.join(' · ') ?? '—'}</p>
                    <p><b>Climas:</b> {cartaDetalhe?.climas.join(' · ') ?? '—'}</p>
                    {cartaDetalhe?.efeito && <p><b>Efeito / combo:</b> {cartaDetalhe.efeito}</p>}
                    <button className="baralhos-solo-biblioteca" type="button" onClick={() => { setCartaEmFoco(null); aoAbrirBiblioteca(cartaEmFoco) }}>Ver na biblioteca de combos</button>
                    <p><b>Na coleção:</b> {dados.colecao[cartaEmFoco] ?? 0} / 2</p>
                    <p><b>No baralho {presetAtivo.nome}:</b> {presetAtivo.cartas[cartaEmFoco] ?? 0} / 2</p>
                    <div className="baralhos-solo-controles-modal">
                        <button type="button" onClick={() => remover(cartaEmFoco)} disabled={totalPreset <= 30 || !(presetAtivo.cartas[cartaEmFoco] > 0)}>Remover uma cópia</button>
                        <button type="button" onClick={() => adicionar(cartaEmFoco)} disabled={totalPreset >= 50 || (presetAtivo.cartas[cartaEmFoco] ?? 0) >= Math.min(2, dados.colecao[cartaEmFoco] ?? 0)}>Adicionar uma cópia</button>
                    </div>
                    <small>O baralho precisa ter de 30 a 50 cartas, com até duas cópias por espécie.</small>
                </div>
            </div>
        </JanelaSolo>}
    </main>
}
