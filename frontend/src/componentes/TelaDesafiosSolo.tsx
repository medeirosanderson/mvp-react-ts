import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { avatarDoPerfil, type PerfilSolo } from '../dados/perfisSolo'
import {
    FAMILIAS_EMBLEMAS_SOLO, lerProgressoCarreiraSolo, marcosConquistados, obterValorEmblema,
} from '../dados/emblemasSolo'
import EmblemaSolo from './EmblemaSolo'
import { emblemasRarosConquistados } from '../dados/emblemasRarosSolo'
import CabecalhoPerfilSolo from './CabecalhoPerfilSolo'
import './TelaDesafiosSolo.css'
import './FundoTelasSolo.css'

const formatar = new Intl.NumberFormat('pt-BR')
const grupoFamilias = [
    { id: 'pontuacao', nome: 'Pontuação' }, { id: 'predacao', nome: 'Predação' },
    { id: 'composicao', nome: 'Composição' }, { id: 'fauna', nome: 'Fauna' }, { id: 'partidas', nome: 'Partidas' },
] as const
const abasDesafios = [
    { id: 'desbloqueados', nome: 'Desbloqueados' },
    ...grupoFamilias,
    { id: 'raros', nome: 'Emblemas Raros' },
] as const
type AbaDesafios = typeof abasDesafios[number]['id']
const unidadeSingular: Record<string, string> = {
    pontos: 'ponto', partidas: 'partida', alimentações: 'alimentação', espécies: 'espécie',
}
type EmblemaCarreira = { tipo: 'carreira'; familia: typeof FAMILIAS_EMBLEMAS_SOLO[number]; etapa: number; desbloqueado: boolean }
type EmblemaRaro = { tipo: 'raro'; emblema: (ReturnType<typeof emblemasRarosConquistados>)[number] }
type EmblemaVisivel = EmblemaCarreira | EmblemaRaro
type SelecaoEmblema = (EmblemaCarreira | EmblemaRaro) & { ancora: DOMRect }

export default function TelaDesafiosSolo({ perfil, aoVoltar }: { perfil: PerfilSolo; aoVoltar: () => void }) {
    const [aba, setAba] = useState<AbaDesafios>('desbloqueados')
    const [selecionado, setSelecionado] = useState<SelecaoEmblema | null>(null)
    const painelRef = useRef<HTMLElement>(null)
    const carreira = useMemo(() => lerProgressoCarreiraSolo(perfil.id), [perfil.id])
    const avatar = avatarDoPerfil(perfil.avatar)
    const emblemasRaros = useMemo(() => emblemasRarosConquistados(perfil), [perfil])

    const emblemasCarreira = useMemo(() => FAMILIAS_EMBLEMAS_SOLO.map(familia => {
        const etapa = marcosConquistados(obterValorEmblema(familia.id, carreira), familia.marcos)
        return { tipo: 'carreira' as const, familia, etapa, desbloqueado: etapa > 0 }
    }), [carreira])

    const emblemasVisiveis: EmblemaVisivel[] = aba === 'desbloqueados'
        ? [
            ...emblemasCarreira.filter(emblema => emblema.desbloqueado),
            ...emblemasRaros.map(emblema => ({ tipo: 'raro' as const, emblema })),
        ]
        : aba === 'raros'
            ? emblemasRaros.map(emblema => ({ tipo: 'raro' as const, emblema }))
            : emblemasCarreira.filter(emblema => emblema.familia.categoria === aba)

    useLayoutEffect(() => {
        if (!selecionado || !painelRef.current) return
        const caixa = painelRef.current.getBoundingClientRect()
        const esquerdaDireita = selecionado.ancora.right + 11
        const esquerda = esquerdaDireita + caixa.width <= window.innerWidth - 8
            ? esquerdaDireita
            : Math.max(8, selecionado.ancora.left - caixa.width - 11)
        const topo = Math.max(8, Math.min(selecionado.ancora.top, window.innerHeight - caixa.height - 8))
        painelRef.current.style.left = `${esquerda}px`
        painelRef.current.style.top = `${topo}px`
    }, [selecionado])

    useEffect(() => {
        if (!selecionado) return
        function fecharFora(evento: PointerEvent) {
            const alvo = evento.target
            if (alvo instanceof Element && (painelRef.current?.contains(alvo) || alvo.closest('.desafios-solo-emblema'))) return
            setSelecionado(null)
        }
        function fecharEmMovimento() { setSelecionado(null) }
        document.addEventListener('pointerdown', fecharFora)
        window.addEventListener('resize', fecharEmMovimento)
        window.addEventListener('scroll', fecharEmMovimento, true)
        return () => {
            document.removeEventListener('pointerdown', fecharFora)
            window.removeEventListener('resize', fecharEmMovimento)
            window.removeEventListener('scroll', fecharEmMovimento, true)
        }
    }, [selecionado])

    function selecionarEmblema(emblema: EmblemaVisivel, ancora: DOMRect) {
        setSelecionado(atual => {
            const mesmo = atual?.tipo === emblema.tipo && (emblema.tipo === 'raro'
                ? atual.tipo === 'raro' && atual.emblema.familia === emblema.emblema.familia
                : atual.tipo === 'carreira' && atual.familia.id === emblema.familia.id)
            return mesmo ? null : { ...emblema, ancora } as SelecaoEmblema
        })
    }

    const familiaAtual = selecionado?.tipo === 'carreira' ? selecionado.familia : undefined
    const emblemaRaroAtual = selecionado?.tipo === 'raro' ? selecionado.emblema : undefined
    const valorAtual = familiaAtual ? obterValorEmblema(familiaAtual.id, carreira) : 0
    const etapasConquistadas = familiaAtual ? marcosConquistados(valorAtual, familiaAtual.marcos) : 0
    const proximoMarco = familiaAtual?.marcos[etapasConquistadas]
    const nomeAbaAtual = abasDesafios.find(item => item.id === aba)?.nome ?? 'Desbloqueados'

    function imagemEmblema(emblema: EmblemaVisivel) {
        return emblema.tipo === 'raro'
            ? <EmblemaSolo familia={emblema.emblema.familia} etapa={1} />
            : <EmblemaSolo familia={emblema.familia.id} etapa={Math.max(1, emblema.etapa)} bloqueado={!emblema.desbloqueado} />
    }
    function rotuloEmblema(emblema: EmblemaVisivel) {
        return emblema.tipo === 'raro' ? `${emblema.emblema.nome}; emblema raro, ver informações`
            : `${emblema.familia.titulo}; ${emblema.desbloqueado ? 'ver progresso' : 'ainda bloqueado'}`
    }
    function estaSelecionado(emblema: EmblemaVisivel) {
        return selecionado?.tipo === emblema.tipo && (emblema.tipo === 'raro'
            ? selecionado.tipo === 'raro' && selecionado.emblema.familia === emblema.emblema.familia
            : selecionado.tipo === 'carreira' && selecionado.familia.id === emblema.familia.id)
    }

    return <main className="desafios-solo-cena fundo-telas-solo">
        <CabecalhoPerfilSolo aoVoltar={aoVoltar} rotuloVoltar="Voltar ao perfil" />
        <section className="desafios-solo-pagina" aria-labelledby="titulo-desafios-solo">
            <header className="desafios-solo-titulo">
                <p className="desafios-solo-sobretitulo"><img src={avatar.imagem} alt="" />PERFIL SOLO · {perfil.nome}</p>
                <h1 id="titulo-desafios-solo">Desafio</h1>
            </header>
            <nav className="desafios-solo-abas" role="tablist" aria-label="Categorias de emblemas">
                {abasDesafios.map(item => <button key={item.id} id={`aba-desafios-${item.id}`} type="button" role="tab"
                    aria-selected={aba === item.id} aria-controls="painel-emblemas-desafios"
                    className={aba === item.id ? 'ativa' : ''}
                    onClick={() => { setAba(item.id); setSelecionado(null) }}>{item.nome}</button>)}
            </nav>
            <section className="desafios-solo-painel-emblemas" id="painel-emblemas-desafios" role="tabpanel"
                aria-labelledby={`aba-desafios-${aba}`}>
                <header><h2>{nomeAbaAtual}</h2><span>{emblemasVisiveis.length} {emblemasVisiveis.length === 1 ? 'emblema' : 'emblemas'}</span></header>
                {emblemasVisiveis.length ? <div className="desafios-solo-colecao-aba">
                    {emblemasVisiveis.map(emblema => <button className="desafios-solo-emblema" key={emblema.tipo === 'raro' ? `raro-${emblema.emblema.familia}` : emblema.familia.id}
                        type="button" aria-pressed={estaSelecionado(emblema)} aria-label={rotuloEmblema(emblema)}
                        onClick={evento => selecionarEmblema(emblema, evento.currentTarget.getBoundingClientRect())}>
                        {imagemEmblema(emblema)}
                    </button>)}
                </div> : <p className="desafios-solo-vazio">{aba === 'desbloqueados'
                    ? 'Você ainda não desbloqueou emblemas. Conclua desafios ou conquiste emblemas raros na loja.'
                    : aba === 'raros' ? 'Nenhum emblema raro conquistado ainda.' : 'Não há emblemas nesta categoria.'}</p>}
            </section>
        </section>

        {selecionado && (familiaAtual || emblemaRaroAtual) && <aside className="desafios-solo-detalhes" ref={painelRef}
            aria-labelledby="titulo-detalhes-emblema" aria-live="polite">
            <button className="desafios-solo-fechar botao-fechar-padronizado" type="button" aria-label="Fechar detalhes" onClick={() => setSelecionado(null)}>×</button>
            {emblemaRaroAtual ? <>
                <div className="desafios-solo-detalhes-cabecalho">
                    <EmblemaSolo familia={emblemaRaroAtual.familia} etapa={1} pequeno />
                    <div>
                        <p className="desafios-solo-etapa">Emblema raro conquistado · {emblemaRaroAtual.raridade}</p>
                        <h2 id="titulo-detalhes-emblema">{emblemaRaroAtual.nome}</h2>
                        <p className="desafios-solo-descricao">{emblemaRaroAtual.descricao}</p>
                    </div>
                </div>
                <div className="desafios-solo-alvo"><strong>Origem da conquista</strong><p>{emblemaRaroAtual.origem}</p></div>
            </> : familiaAtual && <>
                <div className="desafios-solo-detalhes-cabecalho">
                    <EmblemaSolo familia={familiaAtual.id} etapa={Math.max(1, etapasConquistadas)} pequeno bloqueado={!etapasConquistadas} />
                    <div>
                        <p className="desafios-solo-etapa">{etapasConquistadas ? `Etapa ${etapasConquistadas} de ${familiaAtual.marcos.length}` : 'Ainda sem emblema'}</p>
                        <h2 id="titulo-detalhes-emblema">{familiaAtual.titulo}</h2>
                        <p className="desafios-solo-descricao">{familiaAtual.descricao}</p>
                    </div>
                </div>
                <div className="desafios-solo-progresso-titulo"><h3>Progressão</h3><span>+20 XP por etapa</span></div>
                <div className="desafios-solo-trilha" style={{ '--etapas': familiaAtual.marcos.length } as React.CSSProperties}>
                    {familiaAtual.marcos.map((marco, indice) => <span key={marco}
                        className={`desafios-solo-marco ${indice < etapasConquistadas ? 'conquistado' : indice === etapasConquistadas ? 'proximo' : ''}`}>
                        <i aria-hidden="true">{indice < etapasConquistadas ? '✓' : ''}</i>{formatar.format(marco)}
                    </span>)}
                </div>
                {proximoMarco !== undefined ? <div className="desafios-solo-alvo">
                    <div className="desafios-solo-alvo-linha">
                        <span><small>{etapasConquistadas ? 'Próximo marco' : 'Primeiro marco'}</small>
                            <strong>{formatar.format(proximoMarco)} {familiaAtual.unidade}</strong></span>
                        <b>Etapa {etapasConquistadas + 1}</b>
                    </div>
                    <progress value={Math.min(valorAtual, proximoMarco)} max={proximoMarco}
                        aria-label={`Progresso em ${familiaAtual.titulo}`} />
                    <p className="desafios-solo-status"><strong>{formatar.format(valorAtual)} / {formatar.format(proximoMarco)} {familiaAtual.unidade}</strong>
                        <span>Faltam {formatar.format(Math.max(0, proximoMarco - valorAtual))} {unidadeSingular[familiaAtual.unidade] && Math.max(0, proximoMarco - valorAtual) === 1 ? unidadeSingular[familiaAtual.unidade] : familiaAtual.unidade}</span></p>
                </div> : <div className="desafios-solo-alvo"><strong>Emblema completo</strong><p>Todos os marcos foram conquistados.</p></div>}
                <p className="desafios-solo-rodape">Seu progresso continua entre partidas.</p>
            </>}
        </aside>}
    </main>
}
