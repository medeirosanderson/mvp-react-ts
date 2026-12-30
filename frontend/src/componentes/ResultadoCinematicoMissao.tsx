import type { Carta } from '../tipos/Carta'
import { CartaVisual } from './TelaJogoSolo'
import './ResultadoCinematicoMissao.css'

type ResultadoCinematicoMissaoProps = {
    titulo: string
    local: string
    imagemFundo: string
    personagem: string
    imagemPersonagem: string
    venceu: boolean
    motivo: string
    pontuacao: number
    pesquisaRecebida: number
    cartasDesbloqueadas?: Carta[]
    falas?: string[]
    acoes: { rotulo: string; executar: () => void; principal?: boolean }[]
}

export default function ResultadoCinematicoMissao({
    titulo, local, imagemFundo, personagem, imagemPersonagem, venceu, motivo,
    pontuacao, pesquisaRecebida, cartasDesbloqueadas = [], falas, acoes,
}: ResultadoCinematicoMissaoProps) {
    return (
        <main className={`resultado-cinematico-missao ${venceu ? 'cena-vitoria' : 'cena-falha'}`}>
            <div className="resultado-cena-fundo" aria-hidden="true" style={{
                backgroundImage: `linear-gradient(90deg, rgba(25,38,28,.58), rgba(25,38,28,.08) 57%, rgba(25,38,28,.48)), linear-gradient(0deg, #23362a 0%, transparent 48%), url('${imagemFundo}')`,
            }} />
            <header className="resultado-cena-cabecalho">
                <span>{local}</span>
                <h1>{titulo}</h1>
            </header>
            <div className="resultado-cena-personagem">
                <img src={imagemPersonagem} alt={personagem} />
            </div>
            <div className="resultado-cena-painel">
                <p className={`resultado-cena-status ${venceu ? 'status-vitoria' : 'status-falha'}`}>
                    {venceu ? 'Missão concluída' : 'Missão não concluída'}
                </p>
                <aside className="resultado-cena-registro" aria-label="Resumo da missão">
                    <span className="resultado-cena-rotulo">Registro da missão</span>
                    <div className="resultado-cena-resumo">
                        {cartasDesbloqueadas.length > 0 && <div className={`resultado-cena-cartas ${cartasDesbloqueadas.length > 1 ? 'resultado-cena-cartas-multiplas' : ''}`}>
                            <span className="resultado-cena-legenda">{cartasDesbloqueadas.length > 1 ? 'Cartas liberadas' : 'Carta liberada'}</span>
                            <div className="resultado-cena-lista-cartas">
                                {cartasDesbloqueadas.map((carta) => <div className="resultado-cena-carta" key={carta.id}>
                                    <CartaVisual carta={carta} pontos={carta.pontosBase} custo={carta.custo} somenteLeitura />
                                </div>)}
                            </div>
                        </div>}
                        <div className="resultado-cena-numeros">
                            <div className="resultado-cena-pontos"><strong>{pontuacao}</strong><span>pontos finais</span></div>
                            <div className="resultado-cena-recompensa">
                                <span>Pontos de Pesquisa</span><b>+{pesquisaRecebida} PP</b>
                            </div>
                        </div>
                    </div>
                    {cartasDesbloqueadas.length > 0 && <p className="resultado-cena-desbloqueio">{cartasDesbloqueadas.length === 1 ? `Carta de ${cartasDesbloqueadas[0].nome} liberada para pesquisa na loja.` : `${cartasDesbloqueadas.map((carta) => carta.nome).join(' e ')} liberadas para pesquisa na loja.`}</p>}
                </aside>
            </div>
            <section className="resultado-cena-dialogo" aria-label="Encerramento da missão">
                <div className="resultado-cena-texto">
                    <span className="resultado-cena-rotulo">{venceu && falas?.length ? `${personagem} · Encerramento` : 'Resultado da missão'}</span>
                    {venceu && falas?.length ? falas.map((fala) => <p key={fala}>{fala}</p>) : <p>{motivo}</p>}
                </div>
                <nav className="resultado-cena-acoes" aria-label="Navegação após a missão">
                    {acoes.map((acao) => <button key={acao.rotulo} type="button"
                        className={[acao.principal && 'resultado-cena-acao-principal', acao.rotulo.startsWith('Voltar') && 'botao-retorno'].filter(Boolean).join(' ')}
                        onClick={acao.executar}>{acao.rotulo}</button>)}
                </nav>
            </section>
        </main>
    )
}
