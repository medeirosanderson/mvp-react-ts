import { useMemo, useState, type ReactNode } from 'react'
import { cartasCaatinga } from '../dados/cartasCaatinga'
import { raridadeConservacaoCarta } from '../dados/raridadeConservacao.ts'
import { regrasPredacao } from '../dados/regrasPredacao.ts'
import { classeSeloHabitat } from '../dados/estiloHabitat.ts'
import type { Carta, HabitatCarta, TipoCarta } from '../tipos/Carta'
import type { CampanhaHistoria } from '../tipos/CampanhaHistoria'
import AlertaCampanhaSalva from './AlertaCampanhaSalva'
import CabecalhoJogoHistoria from './CabecalhoJogoHistoria'
import IndicadoresCarta from './IndicadoresCarta'
import './TelaBaralhoHistoria.css'
import './RaridadeConservacao.css'
import './IdentidadeCartas.css'

type FiltroTipo = 'Todas' | TipoCarta
type FiltroHabitat = 'Todos' | HabitatCarta
type EscopoColecao = 'fora' | 'todas'

type PropriedadesTelaBaralho = {
    campanha: CampanhaHistoria
    salvando: boolean
    mensagem: string
    erro: string
    aoVoltar: () => void
    aoSalvar: () => void
    aoSolo: () => void
    aoAlterarCampanha: (campanha: CampanhaHistoria) => void
    aoLimparMensagem: () => void
}

const habitats: HabitatCarta[] = ['Água', 'Arbustos', 'Árvores', 'Campo aberto', 'Rocha']

function filtrar(cartas: Carta[], tipo: FiltroTipo, habitat: FiltroHabitat) {
    return cartas.filter((carta) =>
        (tipo === 'Todas' || carta.tipo === tipo) &&
        (habitat === 'Todos' || carta.habitats.includes(habitat)),
    )
}

function ImagemCarta({ carta }: { carta: Carta }) {
    return <img src={`/cartas/guache-otimizada/${carta.id}.webp`} alt={`Ilustração de ${carta.nome}`} loading="lazy" />
}

function FiltrosCartas({ tipo, habitat, prefixo, aoTipo, aoHabitat, children }: {
    tipo: FiltroTipo
    habitat: FiltroHabitat
    prefixo: string
    aoTipo: (tipo: FiltroTipo) => void
    aoHabitat: (habitat: FiltroHabitat) => void
    children?: ReactNode
}) {
    return <div className="filtros-baralho-campanha">
        <div className="filtros-tipo-baralho" role="group" aria-label={`Filtrar ${prefixo} por tipo`}>
            {(['Todas', 'Animal', 'Vegetação'] as FiltroTipo[]).map((opcao) => <button type="button" key={opcao} className={tipo === opcao ? 'ativo' : ''} aria-pressed={tipo === opcao} onClick={() => aoTipo(opcao)}>{opcao === 'Todas' ? 'Todas' : opcao === 'Animal' ? 'Animais' : 'Vegetação'}</button>)}
        </div>
        {children}
        <label>Habitat <select aria-label={`Filtrar ${prefixo} por habitat`} value={habitat} onChange={(evento) => aoHabitat(evento.target.value as FiltroHabitat)}>
            <option value="Todos">Todos</option>{habitats.map((item) => <option value={item} key={item}>{item}</option>)}
        </select></label>
    </div>
}

function CartaoColecao({ carta, quantidadeBaralho, quantidadeColecao, lado, aoDetalhar, selecionada, aoAdicionar, aoRemover }: {
    carta: Carta
    quantidadeBaralho: number
    quantidadeColecao: number
    lado: 'baralho' | 'colecao'
    aoDetalhar: () => void
    selecionada: boolean
    aoAdicionar: () => void
    aoRemover: () => void
}) {
    const disponiveis = Math.max(0, quantidadeColecao - quantidadeBaralho)
    const raridadeConservacao = raridadeConservacaoCarta(carta.id)
    const predadora = Boolean(regrasPredacao[carta.id])
    return <article className={`cartao-gerenciador-campanha ${carta.tipo === 'Animal' ? 'cartao-animal-campanha' : 'cartao-vegetacao-campanha'} ${classeSeloHabitat(carta.habitatPrincipal)} ${raridadeConservacao ? 'carta-rara-conservacao' : ''} ${predadora ? 'carta-predadora' : ''} ${selecionada ? 'selecionado' : ''}`}>
        <button type="button" className="cartao-resumo-campanha" onClick={aoDetalhar} aria-expanded={selecionada}>
            <ImagemCarta carta={carta} />
            <span className="carta-rodape-nome"><span className="nome-destaque-carta">{carta.nome}</span></span>
            <IndicadoresCarta habitat={carta.habitatPrincipal} energia={carta.custo} pontos={carta.pontosBase} />
        </button>
        <div className="acoes-cartao-campanha">
            <span>{lado === 'baralho' ? `No baralho · ${quantidadeBaralho}` : `${disponiveis} fora do baralho`}</span>
            {lado === 'baralho'
                ? <button type="button" aria-label={`Remover uma cópia de ${carta.nome} do baralho`} onClick={aoRemover}>−</button>
                : <button type="button" aria-label={`Adicionar uma cópia de ${carta.nome} ao baralho`} disabled={disponiveis <= 0} onClick={aoAdicionar}>＋</button>}
        </div>
        {selecionada && <div className="detalhes-cartao-campanha">
            <p><b>Habitats:</b> {carta.habitats.join(' · ') || '—'}</p>
            <p><b>Climas:</b> {carta.climas.join(' · ') || '—'}</p>
            {carta.efeito && <p><b>Efeito / combo:</b> {carta.efeito}</p>}
            {lado === 'colecao' && <p><b>Coleção:</b> {quantidadeColecao} · <b>No baralho:</b> {quantidadeBaralho}</p>}
        </div>}
    </article>
}

export default function TelaBaralhoHistoria({ campanha, salvando, mensagem, erro, aoVoltar, aoSalvar, aoSolo, aoAlterarCampanha, aoLimparMensagem }: PropriedadesTelaBaralho) {
    const [filtroDeckTipo, setFiltroDeckTipo] = useState<FiltroTipo>('Todas')
    const [filtroDeckHabitat, setFiltroDeckHabitat] = useState<FiltroHabitat>('Todos')
    const [filtroColecaoTipo, setFiltroColecaoTipo] = useState<FiltroTipo>('Todas')
    const [filtroColecaoHabitat, setFiltroColecaoHabitat] = useState<FiltroHabitat>('Todos')
    const [escopoColecao, setEscopoColecao] = useState<EscopoColecao>('fora')
    const [cartaSelecionada, setCartaSelecionada] = useState<string | null>(null)
    const [cartaParaAdicionar, setCartaParaAdicionar] = useState<string | null>(null)
    const totalBaralho = Object.values(campanha.cartasNoBaralho).reduce((total, quantidade) => total + quantidade, 0)
    const cartasDoDeck = useMemo(() => cartasCaatinga.filter((carta) => (campanha.cartasNoBaralho[carta.id] ?? 0) > 0), [campanha.cartasNoBaralho])
    const cartasColecionadas = useMemo(() => cartasCaatinga.filter((carta) => (campanha.cartasNaColecao[carta.id] ?? 0) > 0), [campanha.cartasNaColecao])
    const cartasForaDoDeck = cartasColecionadas.filter((carta) => (campanha.cartasNaColecao[carta.id] ?? 0) > (campanha.cartasNoBaralho[carta.id] ?? 0))
    const deckFiltrado = filtrar(cartasDoDeck, filtroDeckTipo, filtroDeckHabitat)
    const colecaoExibida = escopoColecao === 'fora' ? cartasForaDoDeck : cartasColecionadas
    const colecaoFiltrada = filtrar(colecaoExibida, filtroColecaoTipo, filtroColecaoHabitat)

    function adicionarCarta(idCarta: string, idParaRetirar?: string) {
        const cartasNoBaralhoAtual = { ...campanha.cartasNoBaralho }
        if (idParaRetirar) {
            const quantidadeAtual = cartasNoBaralhoAtual[idParaRetirar] ?? 0
            if (quantidadeAtual <= 1) delete cartasNoBaralhoAtual[idParaRetirar]
            else cartasNoBaralhoAtual[idParaRetirar] = quantidadeAtual - 1
        }
        cartasNoBaralhoAtual[idCarta] = (cartasNoBaralhoAtual[idCarta] ?? 0) + 1
        aoAlterarCampanha({ ...campanha, cartasNoBaralho: cartasNoBaralhoAtual })
        setCartaParaAdicionar(null)
    }

    function solicitarAdicao(idCarta: string) {
        if (totalBaralho >= 50) setCartaParaAdicionar(idCarta)
        else adicionarCarta(idCarta)
    }

    function removerCarta(idCarta: string) {
        const cartasNoBaralhoAtual = { ...campanha.cartasNoBaralho }
        if ((cartasNoBaralhoAtual[idCarta] ?? 0) <= 1) delete cartasNoBaralhoAtual[idCarta]
        else cartasNoBaralhoAtual[idCarta] -= 1
        aoAlterarCampanha({ ...campanha, cartasNoBaralho: cartasNoBaralhoAtual })
    }

    return <main className="tela-historia tela-baralho-historia tela-baralho-campanha">
        <div className="fundo-baralho-campanha" aria-hidden="true" />
        <CabecalhoJogoHistoria
            titulo="Meu baralho"
            voltar={{ rotulo: 'Voltar', executar: aoVoltar }}
            contador={`${totalBaralho}/50 cartas`}
            aoSalvar={aoSalvar}
            salvando={salvando}
            aoSolo={aoSolo}
            pontosPesquisa={campanha.pontosPesquisa}
        />

        {mensagem && mensagem !== 'Campanha salva' && <p className="aviso-historia sucesso-historia aviso-colecao-historia" role="status">{mensagem}</p>}
        {erro && <p className="aviso-historia erro-historia aviso-colecao-historia" role="alert">{erro}</p>}

        <div className="colunas-gerenciador-baralho colunas-baralho-campanha">
            <section className="lista-baralho lista-baralho-campanha" aria-label="Cartas incluídas no baralho">
                <header className="cabecalho-lista-baralho cabecalho-lista-campanha">
                    <div className="titulo-lista-campanha">
                        <div><span className="sobretitulo-historia">Cartas escolhidas</span><h2>No baralho</h2></div>
                        <small>{totalBaralho} cartas</small>
                    </div>
                    <FiltrosCartas tipo={filtroDeckTipo} habitat={filtroDeckHabitat} prefixo="baralho" aoTipo={setFiltroDeckTipo} aoHabitat={setFiltroDeckHabitat} />
                </header>
                <div className="grade-cartas-baralho grade-cartas-campanha">
                    {deckFiltrado.length === 0 ? <p className="lista-vazia-baralho">Nenhuma carta no baralho para estes filtros.</p> : deckFiltrado.map((carta) => <CartaoColecao key={carta.id} carta={carta} quantidadeBaralho={campanha.cartasNoBaralho[carta.id] ?? 0} quantidadeColecao={campanha.cartasNaColecao[carta.id] ?? 0} lado="baralho" selecionada={cartaSelecionada === `deck-${carta.id}`} aoDetalhar={() => setCartaSelecionada((atual) => atual === `deck-${carta.id}` ? null : `deck-${carta.id}`)} aoAdicionar={() => solicitarAdicao(carta.id)} aoRemover={() => removerCarta(carta.id)} />)}
                </div>
            </section>

            <section className="lista-baralho lista-baralho-campanha lista-inventario-campanha" aria-labelledby="titulo-inventario-campanha">
                <header className="cabecalho-lista-baralho cabecalho-lista-campanha">
                    <div className="titulo-lista-campanha">
                        <div>
                            <span className="sobretitulo-historia">{escopoColecao === 'fora' ? 'Cartas disponíveis' : 'Cartas pesquisadas'}</span>
                            <h2 id="titulo-inventario-campanha">{escopoColecao === 'fora' ? 'Fora do baralho' : 'Na coleção'}</h2>
                        </div>
                        <small>{colecaoExibida.length} {colecaoExibida.length === 1 ? 'espécie' : 'espécies'}</small>
                    </div>
                    <FiltrosCartas tipo={filtroColecaoTipo} habitat={filtroColecaoHabitat} prefixo="coleção" aoTipo={setFiltroColecaoTipo} aoHabitat={setFiltroColecaoHabitat}>
                        <label className="escopo-colecao-campanha">Exibir
                            <select value={escopoColecao} onChange={(evento) => setEscopoColecao(evento.target.value as EscopoColecao)}>
                                <option value="fora">Fora do baralho</option>
                                <option value="todas">Todas da coleção</option>
                            </select>
                        </label>
                    </FiltrosCartas>
                </header>
                <div className="grade-cartas-baralho grade-cartas-campanha">
                    {colecaoFiltrada.length === 0 ? <p className="lista-vazia-baralho">{escopoColecao === 'fora' ? 'Todas as cartas pesquisadas já estão no baralho.' : 'Nenhuma carta na coleção para estes filtros.'}</p> : colecaoFiltrada.map((carta) => <CartaoColecao key={carta.id} carta={carta} quantidadeBaralho={campanha.cartasNoBaralho[carta.id] ?? 0} quantidadeColecao={campanha.cartasNaColecao[carta.id] ?? 0} lado="colecao" selecionada={cartaSelecionada === `collection-${carta.id}`} aoDetalhar={() => setCartaSelecionada((atual) => atual === `collection-${carta.id}` ? null : `collection-${carta.id}`)} aoAdicionar={() => solicitarAdicao(carta.id)} aoRemover={() => removerCarta(carta.id)} />)}
                </div>
            </section>
        </div>

        {cartaParaAdicionar && <div className="sobreposicao-historia" role="presentation"><section className="modal-historia modal-substituir-carta" role="dialog" aria-modal="true" aria-labelledby="titulo-substituir-carta"><h2 id="titulo-substituir-carta">Baralho completo</h2><p>Escolha uma cópia para retirar. Ela continuará na sua coleção.</p><div className="lista-substituir-carta">{cartasDoDeck.map((carta) => <button type="button" key={carta.id} onClick={() => adicionarCarta(cartaParaAdicionar, carta.id)}><span>{carta.nome}</span><small>×{campanha.cartasNoBaralho[carta.id]}</small></button>)}</div><button type="button" className="botao-secundario-historia" onClick={() => setCartaParaAdicionar(null)}>Cancelar</button></section></div>}
        <AlertaCampanhaSalva mensagem={mensagem} aoFechar={aoLimparMensagem} />
    </main>
}
