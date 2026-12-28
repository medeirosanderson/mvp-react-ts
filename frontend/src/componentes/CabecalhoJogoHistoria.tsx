import './CabecalhoJogoHistoria.css'

type PropriedadesCabecalhoJogo = {
    titulo: string
    voltar: { rotulo: string; executar: () => void }
    pontosPesquisa: number
    aoBaralho?: () => void
    aoSalvar?: () => void
    salvando?: boolean
    aoSolo?: () => void
    contador?: string
}

export default function CabecalhoJogoHistoria({ titulo, voltar, pontosPesquisa, aoBaralho, aoSalvar, salvando = false, aoSolo, contador }: PropriedadesCabecalhoJogo) {
    return <header className="cabecalho-jogo-historia">
        <span className="marca-jogo-historia"><img src="/branding/selo-biosdeck.svg" alt="" aria-hidden="true" /> BiOsDeck</span>
        <div className="titulo-jogo-historia"><h1>{titulo}</h1></div>
        <nav className="acoes-jogo-historia" aria-label="Ações da campanha">
            <button type="button" className="acao-voltar-jogo" onClick={voltar.executar}><span aria-hidden="true">←</span> {voltar.rotulo}</button>
            {aoBaralho && <button type="button" className="acao-secundaria-jogo" onClick={aoBaralho}>Baralho</button>}
            {contador && <span className="contador-jogo-historia">{contador}</span>}
            {aoSalvar && <button type="button" className="acao-secundaria-jogo" onClick={aoSalvar} disabled={salvando}>{salvando ? 'Salvando…' : 'Salvar'}</button>}
            {aoSolo && <button type="button" className="acao-secundaria-jogo" onClick={aoSolo}>Modo Solo</button>}
            <strong className="saldo-jogo-historia" aria-label={`${pontosPesquisa} Pontos de Pesquisa`} title="Pontos de Pesquisa"><span aria-hidden="true">✦</span> {pontosPesquisa} PP</strong>
        </nav>
    </header>
}
