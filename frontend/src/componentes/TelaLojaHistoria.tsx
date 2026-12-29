import { useEffect, useMemo, useRef, useState } from 'react'
import { cartasCaatinga } from '../dados/cartasCaatinga'
import { raridadeConservacaoCarta } from '../dados/raridadeConservacao.ts'
import { regrasPredacao } from '../dados/regrasPredacao.ts'
import { classeSeloHabitat } from '../dados/estiloHabitat.ts'
import { correspondeHabitatPrincipal, custoPesquisaCarta, pesquisarCopiaDeCarta } from '../dados/catalogoLojaHistoria.ts'
import type { Carta, HabitatCarta, TipoCarta } from '../tipos/Carta'
import type { CampanhaHistoria } from '../tipos/CampanhaHistoria'
import AlertaCampanhaSalva from './AlertaCampanhaSalva'
import CabecalhoJogoHistoria from './CabecalhoJogoHistoria'
import SeloRaridadeConservacao from './SeloRaridadeConservacao'
import IndicadoresCarta from './IndicadoresCarta'
import './TelaLojaHistoria.css'
import './RaridadeConservacao.css'
import './IdentidadeCartas.css'

type PropriedadesTelaLoja = {
    campanha: CampanhaHistoria
    salvando: boolean
    mensagem: string
    erro: string
    aoVoltar: () => void
    aoSalvar: () => void
    aoBaralho: () => void
    aoSolo: () => void
    aoAlterarCampanha: (campanha: CampanhaHistoria) => void
    aoLimparMensagem: () => void
}

type FiltroTipo = 'Todas' | TipoCarta

function imagemCarta(carta: Carta) {
    return `/cartas/guache-otimizada/${carta.id}.webp`
}

export default function TelaLojaHistoria({ campanha, salvando, mensagem, erro, aoVoltar, aoSalvar, aoBaralho, aoSolo, aoAlterarCampanha, aoLimparMensagem }: PropriedadesTelaLoja) {
    const catalogo = useMemo(() => cartasCaatinga.filter((carta) => campanha.cartasPesquisaveis.includes(carta.id)), [campanha.cartasPesquisaveis])
    const habitats = useMemo(() => [...new Set(catalogo.map((carta) => carta.habitatPrincipal).filter((habitat): habitat is HabitatCarta => habitat !== null))].sort((a, b) => a.localeCompare(b, 'pt-BR')), [catalogo])
    const [filtroTipo, setFiltroTipo] = useState<FiltroTipo>('Todas')
    const [filtroHabitat, setFiltroHabitat] = useState<HabitatCarta | 'Todos'>('Todos')
    const [selecionadaId, setSelecionadaId] = useState(catalogo[0]?.id ?? '')
    const [quantidade, setQuantidade] = useState(1)
    const [limiteAberto, setLimiteAberto] = useState(false)
    const [compraConfirmada, setCompraConfirmada] = useState(false)
    const timerCompra = useRef<ReturnType<typeof setTimeout> | null>(null)

    useEffect(() => {
        if (!catalogo.some((carta) => carta.id === selecionadaId)) setSelecionadaId(catalogo[0]?.id ?? '')
    }, [catalogo, selecionadaId])

    useEffect(() => () => {
        if (timerCompra.current) clearTimeout(timerCompra.current)
    }, [])

    const cartasFiltradas = catalogo.filter((carta) =>
        (filtroTipo === 'Todas' || carta.tipo === filtroTipo) &&
        correspondeHabitatPrincipal(carta, filtroHabitat),
    )
    const cartaSelecionada = cartasFiltradas.find((carta) => carta.id === selecionadaId) ?? cartasFiltradas[0]
    const raridadeCartaSelecionada = cartaSelecionada ? raridadeConservacaoCarta(cartaSelecionada.id) : null
    const preco = cartaSelecionada ? custoPesquisaCarta(cartaSelecionada.custo) : 0
    const maximoCompra = preco > 0 ? Math.floor(campanha.pontosPesquisa / preco) : 0
    const quantidadeCompra = Math.max(1, Math.min(quantidade, maximoCompra || 1))
    const totalCompra = preco * quantidadeCompra
    const copiasPesquisadas = cartaSelecionada ? campanha.cartasNaColecao[cartaSelecionada.id] ?? 0 : 0

    function comprarCarta() {
        if (!cartaSelecionada || quantidadeCompra > maximoCompra || totalCompra > campanha.pontosPesquisa) return
        aoAlterarCampanha(pesquisarCopiaDeCarta(campanha, cartaSelecionada.id, quantidadeCompra))
        setQuantidade(1)
        setCompraConfirmada(true)
        if (timerCompra.current) clearTimeout(timerCompra.current)
        timerCompra.current = setTimeout(() => setCompraConfirmada(false), 5000)
    }

    function fecharConfirmacaoCompra() {
        setCompraConfirmada(false)
        if (timerCompra.current) clearTimeout(timerCompra.current)
    }

    return (
        <main className="tela-historia tela-loja-historia">
            <div className="fundo-loja-historia" aria-hidden="true" />
            <CabecalhoJogoHistoria
                titulo="Loja de cartas"
                voltar={{ rotulo: 'Voltar', executar: aoVoltar }}
                aoBaralho={aoBaralho}
                aoSalvar={aoSalvar}
                salvando={salvando}
                aoSolo={aoSolo}
                pontosPesquisa={campanha.pontosPesquisa}
            />

            {mensagem && mensagem !== 'Campanha salva' && !mensagem.startsWith('Carta pesquisada') && <p className="aviso-historia sucesso-historia aviso-colecao-historia" role="status">{mensagem}</p>}
            {erro && <p className="aviso-historia erro-historia aviso-colecao-historia" role="alert">{erro}</p>}

            <div className="loja-corpo-historia">
                <section className="painel-catalogo-loja" aria-label="Cartas disponíveis para pesquisa">
                    <aside className="filtros-verticais-loja">
                        <span className="sobretitulo-historia">FILTRAR POR</span>
                        <h2>Tipo</h2>
                        {(['Todas', 'Animal', 'Vegetação'] as FiltroTipo[]).map((filtro) => <button type="button" key={filtro} className={filtroTipo === filtro ? 'filtro-vertical-loja ativo' : 'filtro-vertical-loja'} aria-pressed={filtroTipo === filtro} onClick={() => setFiltroTipo(filtro)}>{filtro === 'Todas' ? 'Todas' : filtro === 'Animal' ? 'Animais' : 'Vegetação'}</button>)}
                        <hr />
                        <h2>Habitat</h2>
                        <button type="button" className={filtroHabitat === 'Todos' ? 'filtro-vertical-loja ativo' : 'filtro-vertical-loja'} aria-pressed={filtroHabitat === 'Todos'} onClick={() => setFiltroHabitat('Todos')}>Todos</button>
                        {habitats.map((habitat) => <button type="button" key={habitat} className={filtroHabitat === habitat ? 'filtro-vertical-loja ativo' : 'filtro-vertical-loja'} aria-pressed={filtroHabitat === habitat} onClick={() => setFiltroHabitat(habitat)}>{habitat}</button>)}
                    </aside>

                    <div className="prateleira-loja-historia">
                        <div className="cabecalho-prateleira-loja"><div><span className="sobretitulo-historia">ACERVO DISPONÍVEL</span><h2>Cartas para pesquisar</h2></div><span>{cartasFiltradas.length} cartas</span></div>
                        <div className="grade-prateleira-loja">
                            {cartasFiltradas.length === 0 ? <p className="vazio-colecao-historia">Nenhuma carta encontrada para estes filtros.</p> : cartasFiltradas.map((carta) => {
                                const precoCarta = custoPesquisaCarta(carta.custo)
                                const raridadeConservacao = raridadeConservacaoCarta(carta.id)
                                const predadora = Boolean(regrasPredacao[carta.id])
                                const escolhida = cartaSelecionada?.id === carta.id
                                return <button type="button" key={carta.id} className={`mini-carta-loja ${classeSeloHabitat(carta.habitatPrincipal)} ${raridadeConservacao ? 'carta-rara-conservacao' : ''} ${predadora ? 'carta-predadora' : ''} ${escolhida ? 'selecionada' : ''}`} aria-pressed={escolhida} onClick={() => { setSelecionadaId(carta.id); setQuantidade(1) }}>
                                    <img className="imagem-mini-carta-loja" src={imagemCarta(carta)} alt="" loading="lazy" />
                                    <span className="carta-rodape-nome"><span className="nome-destaque-carta">{carta.nome}</span><span className="carta-preco-rodape">✦ {precoCarta} PP</span></span>
                                    <IndicadoresCarta habitat={carta.habitatPrincipal} energia={carta.custo} pontos={carta.pontosBase} />
                                </button>
                            })}
                        </div>
                    </div>
                </section>

                    <aside className="ficha-compra-loja" aria-label="Detalhes da carta selecionada">
                    {cartaSelecionada ? <>
                        <div className="ficha-compra-cabecalho"><span className="sobretitulo-historia">CARTA SELECIONADA</span><span className="contador-acervo-loja">Na coleção: {copiasPesquisadas}</span></div>
                        <article className={`carta-detalhe-loja ${cartaSelecionada.tipo === 'Animal' ? 'carta-animal-loja' : 'carta-vegetacao-loja'} ${classeSeloHabitat(cartaSelecionada.habitatPrincipal)} ${raridadeCartaSelecionada ? 'carta-rara-conservacao' : ''} ${regrasPredacao[cartaSelecionada.id] ? 'carta-predadora' : ''}`}>
                            <img className="imagem-detalhe-carta-loja" src={imagemCarta(cartaSelecionada)} alt={`Ilustração de ${cartaSelecionada.nome}`} />
                            <span className="carta-rodape-nome"><span className="nome-destaque-carta">{cartaSelecionada.nome}</span></span>
                            <IndicadoresCarta habitat={cartaSelecionada.habitatPrincipal} energia={cartaSelecionada.custo} pontos={cartaSelecionada.pontosBase} />
                        </article>
                        <div className="compra-rodape-loja">
                            <div className="linha-preco-compra"><span>Valor unitário</span><strong>✦ {preco} PP</strong></div>
                            <div className="controles-compra-loja"><label htmlFor="quantidade-compra-loja">Quantidade</label><div className="passo-compra-loja"><button type="button" aria-label="Diminuir quantidade" disabled={quantidade <= 1} onClick={() => setQuantidade((valor) => Math.max(1, valor - 1))}>−</button><input id="quantidade-compra-loja" type="number" min={1} max={maximoCompra || 1} value={quantidadeCompra} onChange={(evento) => setQuantidade(Math.max(1, Number(evento.target.value) || 1))} /><button type="button" aria-label="Aumentar quantidade" disabled={quantidade >= maximoCompra} onClick={() => setQuantidade((valor) => Math.min(maximoCompra, valor + 1))}>＋</button></div></div>
                            <button type="button" className="botao-pesquisar-loja" disabled={maximoCompra < 1} onClick={comprarCarta}>{maximoCompra < 1 ? 'PP insuficientes' : `Pesquisar · ${totalCompra} PP`}</button>
                            {maximoCompra > 0 && <button type="button" className="ajuda-limite-compra" aria-haspopup="dialog" onClick={() => setLimiteAberto(true)}>Ver limite: até {maximoCompra} {maximoCompra === 1 ? 'cópia' : 'cópias'}</button>}
                        </div>
                        <dl className="atributos-compra-loja">
                            <div><dt>Tipo</dt><dd>{cartaSelecionada.tipo}</dd></div>
                            <div><dt>Habitat principal</dt><dd>{cartaSelecionada.habitatPrincipal ?? 'Não definido'}</dd></div>
                            <div><dt>Outros habitats</dt><dd>{cartaSelecionada.habitats.filter((habitat) => habitat !== cartaSelecionada.habitatPrincipal).join(' · ') || '—'}</dd></div>
                            <div><dt>Clima</dt><dd>{cartaSelecionada.climas.join(' · ') || '—'}</dd></div>
                            {cartaSelecionada.tamanhoMedioCm > 0 && <div><dt>Tamanho médio</dt><dd>{cartaSelecionada.tamanhoMedioCm} cm</dd></div>}
                            {(cartaSelecionada.efeito || raridadeCartaSelecionada) && <div className="efeito-compra-loja"><dt>Efeito / conservação</dt><dd>
                                {cartaSelecionada.efeito && <span className="texto-efeito-compra">{cartaSelecionada.efeito}</span>}
                                {raridadeCartaSelecionada && <span className="texto-conservacao-compra"><SeloRaridadeConservacao idCarta={cartaSelecionada.id} />Esta carta está na categoria {raridadeCartaSelecionada.categoria}{raridadeCartaSelecionada.detalhe ? ` (${raridadeCartaSelecionada.detalhe})` : ''} da lista nacional de espécies ameaçadas; o fundo roxo identifica essa raridade de conservação.</span>}
                            </dd></div>}
                        </dl>
                    </> : <div className="vazio-detalhe-loja"><span>✦</span><h2>Escolha uma carta</h2><p>Selecione uma espécie na prateleira para consultar seus dados e pesquisar cópias.</p></div>}
                </aside>
            </div>
            {limiteAberto && <div className="modal-limite-compra" role="presentation" onKeyDown={(evento) => { if (evento.key === 'Escape') setLimiteAberto(false) }} onClick={(evento) => { if (evento.target === evento.currentTarget) setLimiteAberto(false) }}>
                <section className="dialogo-limite-compra" role="dialog" aria-modal="true" aria-labelledby="titulo-limite-compra">
                    <button className="fechar-limite-compra botao-fechar-padronizado" type="button" autoFocus aria-label="Fechar informação de limite" onClick={() => setLimiteAberto(false)}>×</button>
                    <span className="sobretitulo-historia">LIMITE DE PESQUISA</span>
                    <h2 id="titulo-limite-compra">Quantidade disponível</h2>
                    <p>Com seu saldo atual, você pode pesquisar até <strong>{maximoCompra} {maximoCompra === 1 ? 'cópia' : 'cópias'}</strong> desta carta.</p>
                    <p>O limite é calculado pelo custo unitário da carta e pelos seus Pontos de Pesquisa disponíveis.</p>
                </section>
            </div>}
            {compraConfirmada && <div className="alerta-compra-overlay" role="presentation" onKeyDown={(evento) => { if (evento.key === 'Escape') fecharConfirmacaoCompra() }} onClick={(evento) => { if (evento.target === evento.currentTarget) fecharConfirmacaoCompra() }}>
                <section className="alerta-compra-dialogo" role="alertdialog" aria-modal="true" aria-labelledby="titulo-compra-confirmada">
                    <button className="fechar-limite-compra botao-fechar-padronizado" type="button" autoFocus aria-label="Fechar confirmação da compra" onClick={fecharConfirmacaoCompra}>×</button>
                    <span className="selo-compra-confirmada" aria-hidden="true">✓</span>
                    <h2 id="titulo-compra-confirmada">Carta pesquisada</h2>
                    <p>A carta foi adicionada à sua coleção. Salve a campanha para manter a alteração.</p>
                    <small>Este aviso fechará automaticamente em 5 segundos.</small>
                </section>
            </div>}
            <AlertaCampanhaSalva mensagem={mensagem} aoFechar={aoLimparMensagem} />
        </main>
    )
}
