import type { ReactNode } from 'react'
import { imagensMissao } from '../dados/apresentacaoMissoesHistoria'
import type { CampanhaSlotHistoria } from '../tipos/CampanhaHistoria'
import './TelaContinuarHistoria.css'

type Propriedades = {
    slots: CampanhaSlotHistoria[]
    carregando: boolean
    erro: string
    nomeMissao: (id: string | null) => string
    formatarData: (data: string | null) => string
    aoVoltar: () => void
    aoContinuar: (numero: number) => void
    aoSubstituir: (slot: CampanhaSlotHistoria) => void
    aoExcluir: (slot: CampanhaSlotHistoria) => void
    aoCriar: (numero: number) => void
    children?: ReactNode
}

export default function TelaContinuarHistoria({
    slots, carregando, erro, nomeMissao, formatarData,
    aoVoltar, aoContinuar, aoSubstituir, aoExcluir, aoCriar, children,
}: Propriedades) {
    const ocupados = slots.filter(slot => slot.ocupado)
    const livres = slots.filter(slot => !slot.ocupado)

    return <main className="tela-historia tela-lista-saves">
        <header className="cabecalho-tela-historia">
            <button type="button" className="botao-voltar-historia" aria-label="Voltar" onClick={aoVoltar}>
                <img src="/icones/seta-voltar.svg" alt="" />
            </button>
            <div><span className="sobretitulo-historia">Modo história</span><h1>Continuar jogo</h1></div>
        </header>
        {erro && <p className="aviso-historia erro-historia" role="alert">{erro}</p>}
        {carregando && <p className="aviso-historia aviso-carregar-campanhas" role="status">Carregando campanhas…</p>}
        {!carregando && ocupados.length > 0 && <section className="capas-campanhas" aria-label="Campanhas salvas">
            {ocupados.map(slot => {
                const capa = (slot.ultimaMissaoConcluida && imagensMissao[slot.ultimaMissaoConcluida]) || '/historia/centro-pesquisa.webp'
                return <article className="capa-campanha" key={slot.numeroEspaco}>
                    <img className="arte-capa-campanha" src={capa} alt="" />
                    <div className="corpo-capa-campanha">
                        <div className="titulo-capa-campanha">
                            <span className="numero-slot-historia">Espaço {slot.numeroEspaco}</span>
                            <span className="pontos-capa-campanha" aria-label={`${slot.pontosPesquisa} Pontos de Pesquisa`}>{slot.pontosPesquisa} PP</span>
                            <h2>{slot.nome || 'Campanha'}</h2>
                        </div>
                        <p className="missao-capa-campanha">{nomeMissao(slot.ultimaMissaoConcluida)}</p>
                        <p className="data-capa-campanha">{slot.salvoEm ? `Salvo em ${formatarData(slot.salvoEm)}` : 'Ainda não salvo'}</p>
                        <div className="acoes-capa-campanha">
                            <button type="button" className="botao-principal-historia" onClick={() => aoContinuar(slot.numeroEspaco)}>Continuar</button>
                            <button type="button" className="botao-secundario-historia" onClick={() => aoSubstituir(slot)}>Substituir</button>
                            <button type="button" className="botao-texto-perigo" onClick={() => aoExcluir(slot)}>Excluir</button>
                        </div>
                    </div>
                </article>
            })}
        </section>}
        {!carregando && livres.length > 0 && <section className="espacos-livres-campanhas" aria-label="Espaços livres">
            {livres.map(slot => <article className="espaco-livre-campanha" key={slot.numeroEspaco}>
                <div><span className="numero-slot-historia">Espaço {slot.numeroEspaco}</span><h2>Espaço livre</h2></div>
                <button className="botao-secundario-historia botao-novo-save" type="button" onClick={() => aoCriar(slot.numeroEspaco)}>
                    <img src="/historia/icone-nova-campanha.svg" alt="" /> Nova campanha
                </button>
            </article>)}
        </section>}
        {children}
    </main>
}
