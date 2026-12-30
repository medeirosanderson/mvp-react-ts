import { classeSeloHabitat } from '../dados/estiloHabitat'
import { raridadeConservacaoCarta } from '../dados/raridadeConservacao'
import type { ReactNode } from 'react'
import type { CartaDoBaralho } from '../tipos/Carta'
import { regrasPredacao } from '../dados/regrasPredacao'
import IndicadoresCarta from './IndicadoresCarta'
import './MesaAberta.css'

type Props = {
    recebidas: CartaDoBaralho[]
    oferta: CartaDoBaralho[]
    ids: string[]
    limite: number
    alternar: (id: string) => void
    iniciar: () => void
    voltar: () => void
    ocupada: boolean
    erro: string
    children?: ReactNode
}

export default function MesaAberta({ recebidas, oferta, ids, limite, alternar, iniciar, voltar, ocupada, erro, children }: Props) {
    const faltam = limite - ids.length
    const mao = [...recebidas, ...ids.flatMap(id => oferta.filter(c => c.idDaCopia === id))]
    const total = recebidas.length + limite
    function cartaVisual({ carta }: CartaDoBaralho) {
        const classes = ['carta-visual', classeSeloHabitat(carta.habitatPrincipal),
            regrasPredacao[carta.id] && 'carta-predadora',
            raridadeConservacaoCarta(carta.id) && 'carta-rara-conservacao']
        return <span className={classes.filter(Boolean).join(' ')}>
            <img className="expedicao-arte" src={'/cartas/guache-otimizada/' + carta.id + '.webp'} alt="" />
            <span className="carta-rodape-nome"><span className="nome-destaque-carta">{carta.nome}</span></span>
            <IndicadoresCarta habitat={carta.habitatPrincipal} pontos={carta.pontosBase} energia={carta.custo} />
        </span>
    }
    return <main className="mesa-aberta">
        <header>
            <h1>Prepare sua expedição</h1>
            <em>{children ? 'Duelo contra a SábIA' : 'Solo Ranqueado'}</em>
            <button className="botao-retorno" type="button" disabled={ocupada} onClick={voltar}>← Voltar</button>
        </header>
        <div className="mesa-niveis">{children}</div>
        <section className="mesa-ofertas" aria-label="Opções da fileira">
            {oferta.map((c, indice) => {
                const marcada = ids.includes(c.idDaCopia)
                const bloqueada = ocupada || (!marcada && !faltam)
                const fichaAEsquerda = indice >= Math.ceil(oferta.length / 2)
                const detalhesDeCombo = c.carta.tipo === 'Vegetação'
                    ? 'O habitat principal participa da progressão de habitat do ecossistema.'
                    : c.carta.climas.includes('Seca')
                        ? 'Cartas com clima Seca podem receber bônus nos espaços sorteados.'
                        : ''
                return <button key={c.idDaCopia} type="button" aria-pressed={marcada} aria-disabled={bloqueada}
                    onClick={() => !bloqueada && alternar(c.idDaCopia)} aria-describedby={`mesa-detalhes-${c.idDaCopia}`}>
                    {cartaVisual(c)}
                    {marcada && <b aria-hidden="true">✓</b>}
                    <span className={`mesa-ficha ${fichaAEsquerda ? 'mesa-ficha-esquerda' : 'mesa-ficha-direita'}`} id={`mesa-detalhes-${c.idDaCopia}`} role="tooltip">
                        <strong>{c.carta.nome}</strong>
                        {regrasPredacao[c.carta.id] && <span className="mesa-ficha-predador"><b>Predador</b> · {regrasPredacao[c.carta.id].resumo}</span>}
                        <span className="mesa-ficha-tipo">{c.carta.tipo} · {c.carta.biomaNatural}</span>
                        <dl className="mesa-ficha-atributos">
                            <div><dt>Custo</dt><dd>{c.carta.custo} energia</dd></div>
                            <div><dt>Pontuação</dt><dd>{c.carta.pontosBase} {c.carta.pontosBase === 1 ? 'ponto' : 'pontos'}</dd></div>
                            {c.carta.tamanhoMedioCm > 0 && <div><dt>Tamanho médio</dt><dd>{c.carta.tamanhoMedioCm} cm</dd></div>}
                            <div><dt>Habitat principal</dt><dd>{c.carta.habitatPrincipal || 'Não informado'}{c.carta.habitats.length > 1 ? ` · ${c.carta.habitats.slice(1).join(' · ')}` : ''}</dd></div>
                            <div><dt>Clima</dt><dd>{c.carta.climas.join(' · ') || 'Não informado'}</dd></div>
                        </dl>
                        {!regrasPredacao[c.carta.id] && <span className="mesa-ficha-efeito"><b>Efeito e combos:</b> {c.carta.efeito || 'Sem efeito especial registrado.'}</span>}
                        {detalhesDeCombo && <span className="mesa-ficha-efeito"><b>Sinergia:</b> {detalhesDeCombo}</span>}
                    </span>
                </button>
            })}
        </section>
        <footer>
            <section className="mesa-leque" aria-label="Sua mão inicial">
                {Array.from({ length: total }, (_, i) => {
                    const c = mao[i]
                    const desvio = i - (total - 1) / 2
                    return <div key={c?.idDaCopia ?? i} style={{ transform: 'translateY(' + desvio ** 2 * 2 + '%) rotate(' + desvio * 5 + 'deg)' }}>
                        {c ? <div tabIndex={0} role="group" aria-label={i < recebidas.length ? 'Carta recebida' : 'Carta escolhida'}>
                            {cartaVisual(c)}

                        </div> : <span aria-hidden="true">?</span>}
                    </div>
                })}
            </section>
            <section className="mesa-confirmar" aria-live="polite">
                <strong>{faltam ? 'Escolha mais ' + faltam + (faltam === 1 ? ' carta' : ' cartas') : 'Mão completa'}</strong>
                <span>{ids.length} de {limite} escolhidas</span>
                {erro && <small role="alert">{erro}</small>}
                <button type="button" disabled={!!faltam || ocupada} onClick={iniciar}>{ocupada ? 'Iniciando…' : 'Começar partida'}</button>
            </section>
        </footer>
    </main>
}
