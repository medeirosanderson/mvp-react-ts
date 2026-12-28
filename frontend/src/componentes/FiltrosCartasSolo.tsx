import { useState } from 'react'

export type OpcoesFiltrosCartasSolo = {
    tipos: string[]
    habitats: string[]
    climas: string[]
    caracteristicas: string[]
}

type PropriedadesFiltrosCartasSolo = {
    idPainel: string
    opcoes: OpcoesFiltrosCartasSolo
    tiposSelecionados: string[]
    habitatsSelecionados: string[]
    climasSelecionados: string[]
    caracteristicasSelecionadas: string[]
    aoMudarTipos: (valores: string[]) => void
    aoMudarHabitats: (valores: string[]) => void
    aoMudarClimas: (valores: string[]) => void
    aoMudarCaracteristicas: (valores: string[]) => void
    aoLimpar: () => void
    ordemPreco?: string
    aoMudarOrdemPreco?: (valor: string) => void
}

function alternarSelecionado(selecionados: string[], valor: string): string[] {
    return selecionados.includes(valor)
        ? selecionados.filter(item => item !== valor)
        : [...selecionados, valor]
}

export default function FiltrosCartasSolo({
    idPainel,
    opcoes,
    tiposSelecionados,
    habitatsSelecionados,
    climasSelecionados,
    caracteristicasSelecionadas,
    aoMudarTipos,
    aoMudarHabitats,
    aoMudarClimas,
    aoMudarCaracteristicas,
    aoLimpar,
    ordemPreco,
    aoMudarOrdemPreco,
}: PropriedadesFiltrosCartasSolo) {
    const [aberto, setAberto] = useState(false)
    const quantidadeAtiva = tiposSelecionados.length + habitatsSelecionados.length + climasSelecionados.length + caracteristicasSelecionadas.length
        + (ordemPreco && ordemPreco !== 'padrao' ? 1 : 0)

    function limpar() {
        aoLimpar()
    }

    const grupos = [
        { titulo: 'Tipo', opcoes: opcoes.tipos, selecionados: tiposSelecionados, alterar: aoMudarTipos },
        { titulo: 'Habitat principal', opcoes: opcoes.habitats, selecionados: habitatsSelecionados, alterar: aoMudarHabitats },
        { titulo: 'Clima', opcoes: opcoes.climas, selecionados: climasSelecionados, alterar: aoMudarClimas },
        { titulo: 'Características', opcoes: opcoes.caracteristicas, selecionados: caracteristicasSelecionadas, alterar: aoMudarCaracteristicas },
    ]

    return <div className={`filtros-cartas-controle ${aberto ? 'aberto' : ''}`}>
        <button type="button" className="filtros-cartas-botao" aria-expanded={aberto} aria-controls={idPainel} onClick={() => setAberto(!aberto)}>
            Filtros{quantidadeAtiva > 0 && <span className="filtros-cartas-contador">{quantidadeAtiva}</span>}
        </button>
        {aberto && <section className="filtros-cartas-painel" id={idPainel} aria-label="Opções de filtro">
                <header><strong>Filtrar cartas</strong><div><button type="button" onClick={limpar}>Mostrar todas</button><button type="button" className="filtros-cartas-fechar" onClick={() => setAberto(false)}>Fechar</button></div></header>
                <div className="filtros-cartas-grupos">
                    {grupos.map(grupo => <fieldset key={grupo.titulo}>
                        <legend>{grupo.titulo}</legend>
                        <div className="filtros-cartas-opcoes">
                            {grupo.opcoes.map(opcao => <label key={opcao}>
                                <input type="checkbox" checked={grupo.selecionados.includes(opcao)} onChange={() => grupo.alterar(alternarSelecionado(grupo.selecionados, opcao))} />
                                <span>{opcao}</span>
                            </label>)}
                        </div>
                    </fieldset>)}
                    {ordemPreco !== undefined && aoMudarOrdemPreco && <fieldset>
                        <legend>Preço</legend>
                        <div className="filtros-cartas-opcoes">
                            {[['padrao', 'Padrão'], ['menor', 'Menor valor'], ['maior', 'Maior valor']].map(([valor, rotulo]) => <label key={valor}>
                                <input type="radio" name={`ordem-preco-${idPainel}`} checked={ordemPreco === valor} onChange={() => aoMudarOrdemPreco(valor)} />
                                <span>{rotulo}</span>
                            </label>)}
                        </div>
                    </fieldset>}
                </div>
                <p>Dentro de cada grupo, basta uma opção corresponder. Grupos diferentes se combinam.</p>
            </section>}
    </div>
}

