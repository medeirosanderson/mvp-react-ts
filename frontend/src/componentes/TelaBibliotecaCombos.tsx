import { useState } from 'react'
import { cartasCaatinga } from '../dados/cartasCaatinga'
import { regrasPredacao } from '../dados/regrasPredacao'
import { classeSeloHabitat } from '../dados/estiloHabitat'
import type { Carta } from '../tipos/Carta'
import IndicadoresCarta from './IndicadoresCarta'
import './TelaBibliotecaCombos.css'

export default function TelaBibliotecaCombos({ idCarta, colecao = {}, aoAbrirCarta, aoVoltar }: {
    idCarta: string | null
    colecao?: Record<string, number>
    aoAbrirCarta: (id: string) => void
    aoVoltar: () => void
}) {
    const [busca, setBusca] = useState('')
    const carta = cartasCaatinga.find(item => item.id === idCarta)
    const buscaNormalizada = busca.trim().toLocaleLowerCase('pt-BR')
    const cartas = cartasCaatinga.filter(item => !buscaNormalizada || item.nome.toLocaleLowerCase('pt-BR').includes(buscaNormalizada))
    const normalizarNome = (nome: string) => nome.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('pt-BR').trim()
    const nomesDosCombos = (efeito: string | null) => Array.from(efeito?.matchAll(/combos? de (?:pontuação|frutos|energia) com ([^.:]+)/gi) ?? [])
        .flatMap(resultado => resultado[1].split(/,|\s+e\s+/i).map(nome => normalizarNome(nome)))
    const combosEspecificos = carta ? cartasCaatinga.filter(item => item.id !== carta.id && (
        nomesDosCombos(carta.efeito).includes(normalizarNome(item.nome)) || nomesDosCombos(item.efeito).includes(normalizarNome(carta.nome))
    )) : []
    const regraPredador = carta ? regrasPredacao[carta.id] : undefined
    const presasComuns = regraPredador ? regraPredador.presas.slice(0, 5).map(id => cartasCaatinga.find(item => item.id === id)).filter((item): item is Carta => Boolean(item)) : []
    const predadoresDaCarta = carta ? Object.entries(regrasPredacao)
        .filter(([, regra]) => regra.presas.includes(carta.id))
        .map(([id]) => cartasCaatinga.find(item => item.id === id))
        .filter((item): item is Carta => Boolean(item)) : []
    const arte = (item: Carta, classe = '') => <img className={classe} src={`/cartas/guache-otimizada/${item.id}.webp`} alt={`Ilustração de ${item.nome}`} />
    const gradeRelacionados = (titulo: string, relacionados: Carta[]) => relacionados.length > 0 && <div className="biblioteca-combos-grupo-relacionado"><h4>{titulo}</h4><div>{relacionados.map(parceiro => <button key={parceiro.id} type="button" className={`biblioteca-combos-parceiro ${classeSeloHabitat(parceiro.habitatPrincipal)}`} onClick={() => aoAbrirCarta(parceiro.id)} aria-label={`Abrir carta ${parceiro.nome}`}>
        {arte(parceiro)}<strong>{parceiro.nome}</strong>
    </button>)}</div></div>
    const catalogo = <section className="biblioteca-combos-catalogo"><h2>Todas as cartas</h2><div>{cartas.map(item => <button type="button" key={item.id} className={`biblioteca-combos-carta-catalogo ${classeSeloHabitat(item.habitatPrincipal)} ${(colecao[item.id] ?? 0) > 0 ? 'carta-possuida' : 'carta-nao-possuida'}`} onClick={() => aoAbrirCarta(item.id)}>{arte(item)}<strong>{item.nome}</strong></button>)}</div></section>
    return <main className={`biblioteca-combos-tela ${carta ? 'biblioteca-combos-modo-detalhe' : ''}`} aria-label="Biblioteca de combos" onClick={evento => {
        if (carta && evento.target instanceof HTMLElement && !evento.target.closest('.biblioteca-combos-topo, .biblioteca-combos-janela-detalhe')) aoAbrirCarta('')
    }}>
        <header className="biblioteca-combos-topo">
            <button type="button" className="biblioteca-combos-voltar" onClick={() => carta ? aoAbrirCarta('') : aoVoltar()}>{carta ? '← Biblioteca' : '← Voltar'}</button>
            <h1><span className="biblioteca-combos-sobretitulo">ACERVO DA CAATINGA</span><span className="biblioteca-combos-titulo-principal">Biblioteca</span></h1>
            <input type="search" placeholder="Buscar carta ou espécie…" aria-label="Buscar carta" value={busca} onChange={evento => setBusca(evento.target.value)} />
        </header>
        {carta && <section className="biblioteca-combos-catalogo-fundo" aria-hidden="true"><h2>Todas as cartas</h2><div>{cartas.slice(0, 24).map(item => <div key={item.id} className={`biblioteca-combos-catalogo-fundo-carta ${classeSeloHabitat(item.habitatPrincipal)}`}>{arte(item)}<strong>{item.nome}</strong></div>)}</div></section>}
        {carta ? <div className="biblioteca-combos-janela-detalhe">
            <button type="button" className="biblioteca-combos-fechar-detalhe botao-fechar-padronizado" aria-label="Fechar detalhes e voltar à biblioteca" onClick={() => aoAbrirCarta('')}>×</button>
            <section className="biblioteca-combos-detalhe">
            <p className="biblioteca-combos-migalha"><button type="button" onClick={() => aoAbrirCarta('')}>Biblioteca</button> / {carta.nome}</p>
            <div className="biblioteca-combos-resumo">
                <article className={`biblioteca-combos-carta-principal ${classeSeloHabitat(carta.habitatPrincipal)}`} aria-label={`Carta ${carta.nome}`}>
                    {arte(carta, 'biblioteca-combos-arte-principal')}
                    <div className="biblioteca-combos-fade-carta" />
                    <IndicadoresCarta habitat={carta.habitatPrincipal} energia={carta.custo} pontos={carta.pontosBase} className="biblioteca-combos-indicadores" />
                    <h2>{carta.nome}</h2>
                </article>
                <section className="biblioteca-combos-dados" aria-label={`Informações de ${carta.nome}`}>
                    <div className="biblioteca-combos-identidade"><span>{carta.tipo} · {carta.biomaNatural}</span><h2>{carta.nome}</h2></div>
                    <dl className="biblioteca-combos-fatos">
                        <div><dt>Habitat principal</dt><dd>{carta.habitatPrincipal ?? 'Não definido'}</dd></div>
                        <div><dt>Clima</dt><dd>{carta.climas.length ? carta.climas.join(' · ') : 'Não definido'}</dd></div>
                        {carta.tipo === 'Animal' && <div><dt>Tamanho médio</dt><dd>{carta.tamanhoMedioCm} cm</dd></div>}
                        {carta.marcadores.length > 0 && <div><dt>Marcadores</dt><dd>{carta.marcadores.join(' · ')}</dd></div>}
                    </dl>
                    <div className="biblioteca-combos-efeitos"><h3>Efeito e pontuação</h3><p>{carta.efeito || 'Sem efeito especial registrado.'}</p></div>
                    <section className="biblioteca-combos-parceiros"><h3>Cartas relacionadas</h3>
                        {gradeRelacionados('Combos específicos', combosEspecificos)}
                        {gradeRelacionados('Presas mais comuns', presasComuns)}
                        {gradeRelacionados('Predadores que caçam esta espécie', predadoresDaCarta)}
                        {!combosEspecificos.length && !presasComuns.length && !predadoresDaCarta.length && <p className="biblioteca-combos-sem-parceiro">Nenhum combo específico ou relação de predação registrado.</p>}
                    </section>
                </section>
            </div>
            <p className="biblioteca-combos-ajuda">Selecione uma carta relacionada para consultar seus próprios efeitos e conexões.</p>
            </section>
        </div> : catalogo}
    </main>
}
