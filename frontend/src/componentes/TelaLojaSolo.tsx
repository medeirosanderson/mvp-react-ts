import { useState } from 'react'
import { cartasCaatinga } from '../dados/cartasCaatinga'
import { avatarDoPerfil, type PerfilSolo } from '../dados/perfisSolo'
import { migrarPresetsSolo } from '../dados/baralhosSolo'
import { comprarCartaSolo, precoCartaSolo } from '../dados/lojaSolo'
import { raridadeConservacaoCarta } from '../dados/raridadeConservacao'
import { regrasPredacao } from '../dados/regrasPredacao'
import { classeSeloHabitat } from '../dados/estiloHabitat'
import { cartaCorrespondeFiltrosSolo } from '../dados/filtrosCartasSolo'
import type { Carta } from '../tipos/Carta'
import CabecalhoPerfilSolo from './CabecalhoPerfilSolo'
import FiltrosCartasSolo from './FiltrosCartasSolo'
import JanelaSolo from './JanelaSolo'
import SeloRaridadeConservacao from './SeloRaridadeConservacao'
import './TelaBaralhosSolo.css'
import './FundoTelasSolo.css'
import './RaridadeConservacao.css'
import './TelaLojaSolo.css'
import IndicadoresCarta from './IndicadoresCarta'
import AlertaEmblemaRaroSolo from './AlertaEmblemaRaroSolo'

function ArteCarta({ carta }: { carta: Carta }) {
    const [falhou, setFalhou] = useState(false)
    return <span className="loja-solo-arte">{falhou ? <span>Arte indisponível</span> : <img src={`/cartas/guache-otimizada/${carta.id}.webp`} alt={`Ilustração de ${carta.nome}`} loading="lazy" onError={() => setFalhou(true)} />}</span>
}
function classeCarta(carta: Carta) {
    return raridadeConservacaoCarta(carta.id) ? 'rara' : regrasPredacao[carta.id] ? 'predadora' : ''
}
export default function TelaLojaSolo({ perfil, aoVoltar, aoAtualizarPerfil, aoAbrirBiblioteca }: {
    perfil: PerfilSolo; aoVoltar: () => void; aoAtualizarPerfil: (perfil: PerfilSolo) => void; aoAbrirBiblioteca: (id: string) => void
}) {
    const [busca, setBusca] = useState('')
    const [tipos, setTipos] = useState<string[]>([])
    const [habitats, setHabitats] = useState<string[]>([])
    const [climas, setClimas] = useState<string[]>([])
    const [caracteristicas, setCaracteristicas] = useState<string[]>([])
    const [ordemPreco, setOrdemPreco] = useState('padrao')
    const [id, setId] = useState<string | null>(null)
    const [quantidade, setQuantidade] = useState(1)
    const [mensagem, setMensagem] = useState('')
    const [erro, setErro] = useState('')
    const [emblemaRaroNovo, setEmblemaRaroNovo] = useState<string | null>(null)
    const dados = migrarPresetsSolo(perfil)
    const colecao = dados.colecao
    const presetAtivo = dados.presets.find(preset => preset.id === dados.presetAtivoId) ?? dados.presets[0]
    const filtradas = cartasCaatinga.filter(carta => cartaCorrespondeFiltrosSolo(carta, carta.nome, { tipos, habitats, climas, caracteristicas }, busca))
        .sort((a, b) => ordemPreco === 'menor' ? precoCartaSolo(a) - precoCartaSolo(b)
            : ordemPreco === 'maior' ? precoCartaSolo(b) - precoCartaSolo(a) : 0)
    const carta = cartasCaatinga.find(item => item.id === id)
    const copias = carta ? colecao[carta.id] ?? 0 : 0
    const preco = carta ? precoCartaSolo(carta) : 0
    const maximo = preco > 0 ? Math.max(0, Math.min(2 - copias, Math.floor((perfil.moedas ?? 0) / preco))) : 0
    const unidades = Math.min(quantidade, Math.max(1, maximo))
    const raridade = carta ? raridadeConservacaoCarta(carta.id) : null
    function comprar() {
        if (!carta || maximo < 1) return
        try {
            const emblemaNovo = Boolean(raridadeConservacaoCarta(carta.id)) && (perfil.colecao?.[carta.id] ?? 0) === 0
                && !perfil.emblemasConservacao?.includes(carta.id)
            aoAtualizarPerfil(comprarCartaSolo(perfil, carta.id, unidades))
            setMensagem(`${unidades} ${unidades === 1 ? 'cópia adicionada' : 'cópias adicionadas'} à coleção: ${carta.nome}.`)
            if (emblemaNovo) setEmblemaRaroNovo(carta.id)
            setQuantidade(1); setErro('')
        } catch (e) { setErro(e instanceof Error ? e.message : 'Não foi possível salvar a compra. Tente novamente.') }
    }
    return <main className="baralhos-solo-cena fundo-telas-solo loja-solo-cena">
        <CabecalhoPerfilSolo aoVoltar={aoVoltar} />
        <section className="baralhos-solo-pagina loja-solo-pagina" aria-labelledby="titulo-loja-solo">
            <header className="baralhos-solo-titulo">
                <p className="baralhos-solo-identidade-perfil"><img src={avatarDoPerfil(perfil.avatar).imagem} alt="" />PERFIL SOLO · {perfil.nome}</p>
                <h1 className="baralhos-solo-titulo-central" id="titulo-loja-solo">Loja</h1>
                <div className="baralhos-solo-acoes-topo"><span className="baralhos-solo-saldo" aria-label={`Saldo: ${perfil.moedas ?? 0} moedas`}><img src="/icones/moeda-biosdeck-amarela.png" alt="" />{perfil.moedas ?? 0}</span></div>
            </header>
            <div className="loja-solo-colunas">
                <section className="baralhos-solo-painel loja-solo-catalogo" aria-label="Catálogo de cartas">
                    <div className="loja-solo-cabecalho-catalogo">
                        <div className="loja-solo-titulo-catalogo"><h2>Catálogo</h2><span>{filtradas.length} de {cartasCaatinga.length} espécies</span></div>
                        <div className="baralhos-solo-filtros">
                            <input aria-label="Buscar carta" placeholder="Buscar carta" value={busca} onChange={e => setBusca(e.target.value)} />
                            <FiltrosCartasSolo idPainel="painel-filtros-loja-solo" opcoes={{ tipos: ['Animal', 'Vegetação'], habitats: [...new Set(cartasCaatinga.flatMap(item => item.habitats))], climas: [...new Set(cartasCaatinga.flatMap(item => item.climas))], caracteristicas: ['Predadores', 'Oportunistas', 'Ameaçadas ou extintas', 'Frutíferas'] }} tiposSelecionados={tipos} habitatsSelecionados={habitats} climasSelecionados={climas} caracteristicasSelecionadas={caracteristicas} aoMudarTipos={setTipos} aoMudarHabitats={setHabitats} aoMudarClimas={setClimas} aoMudarCaracteristicas={setCaracteristicas} ordemPreco={ordemPreco} aoMudarOrdemPreco={setOrdemPreco} aoLimpar={() => { setBusca(''); setTipos([]); setHabitats([]); setClimas([]); setCaracteristicas([]); setOrdemPreco('padrao') }} />
                        </div>
                    </div>
                    <div className="loja-solo-grade"><div className="loja-solo-grade-cartas">{filtradas.map(item => <button type="button" key={item.id} className={`loja-solo-carta ${classeSeloHabitat(item.habitatPrincipal)} ${classeCarta(item)} ${carta?.id === item.id ? 'selecionada' : ''}`} aria-pressed={carta?.id === item.id} onClick={() => { setId(item.id); setQuantidade(1); setErro(''); setMensagem('') }}>
                        <ArteCarta key={item.id} carta={item} />
                        <span className="carta-rodape-nome"><span className="nome-destaque-carta">{item.nome}</span></span>
                        <IndicadoresCarta habitat={item.habitatPrincipal} energia={item.custo} preco={precoCartaSolo(item)} pontos={item.pontosBase} />
                    </button>)}{!filtradas.length && <p className="loja-solo-vazio">Nenhuma carta encontrada. Ajuste os filtros.</p>}</div></div>
                </section>
        {carta && <JanelaSolo titulo={carta.nome} aoFechar={() => setId(null)}><div className="loja-solo-ficha">
                    {carta ? <><div className="loja-solo-titulo-catalogo"><span>CARTA SELECIONADA</span><span>Na coleção: {copias} / 2 · No baralho: {presetAtivo?.cartas[carta.id] ?? 0}</span></div>
                        <article className={`loja-solo-carta loja-solo-carta-grande ${classeSeloHabitat(carta.habitatPrincipal)} ${classeCarta(carta)}`}><ArteCarta key={carta.id} carta={carta} /><span className="carta-rodape-nome"><span className="nome-destaque-carta">{carta.nome}</span></span><IndicadoresCarta habitat={carta.habitatPrincipal} energia={carta.custo} preco={preco} pontos={carta.pontosBase} /></article>
                        <dl className="loja-solo-descricao"><div><dt>Tipo</dt><dd>{carta.tipo}</dd></div><div><dt>Habitat principal</dt><dd>{carta.habitatPrincipal}</dd></div><div><dt>Outros habitats</dt><dd>{carta.habitats.filter(h => h !== carta.habitatPrincipal).join(' · ') || '—'}</dd></div><div><dt>Clima</dt><dd>{carta.climas.join(' · ')}</dd></div>{carta.marcadores.length > 0 && <div><dt>Marcadores</dt><dd>{carta.marcadores.join(' · ')}</dd></div>}{(carta.efeito || raridade) && <div className="loja-solo-efeito"><dt>Efeito / conservação</dt><dd>{carta.efeito}{raridade && <p><SeloRaridadeConservacao idCarta={carta.id} /> Carta roxa de conservação: {raridade.categoria}{raridade.detalhe ? ` (${raridade.detalhe})` : ''}.</p>}</dd></div>}</dl>
                        <button className="loja-solo-biblioteca" type="button" onClick={() => { setId(null); aoAbrirBiblioteca(carta.id) }}>Ver na biblioteca de combos</button>
                        <div className="loja-solo-compra"><div><span>Preço unitário</span><strong className="loja-solo-preco" aria-label={`Preço unitário: ${preco} moedas`}><img src="/icones/moeda-biosdeck-amarela.png" alt="" />{preco}</strong></div><label>Quantidade<select aria-label="Quantidade de cópias" value={unidades} onChange={e => setQuantidade(Number(e.target.value))} disabled={maximo < 1}><option value={1}>1</option>{maximo >= 2 && <option value={2}>2</option>}</select></label>
                            <button type="button" disabled={maximo < 1} onClick={comprar}>{copias >= 2 ? 'Coleção completa · 2 cópias' : maximo < 1 ? 'Moedas insuficientes' : `Comprar por ${preco * unidades} moedas`}</button>
                            <p>A compra vai para a coleção do perfil. Você escolhe depois em quais presets usar a carta.</p>
                        </div></> : <p>Selecione uma carta do catálogo.</p>}
                    {mensagem && <p role="status" className="loja-solo-mensagem">{mensagem}</p>}{erro && <p role="alert" className="loja-solo-erro">{erro}</p>}
                </div></JanelaSolo>}
        {emblemaRaroNovo && <AlertaEmblemaRaroSolo idCarta={emblemaRaroNovo} aoFechar={() => setEmblemaRaroNovo(null)} />}
            </div>
        </section>
    </main>
}
