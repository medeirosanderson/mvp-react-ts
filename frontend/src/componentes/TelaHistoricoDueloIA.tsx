import { useEffect, useState } from 'react'
import { consultarHistoricoDueloIa, listarHistoricoDueloIa, type RegistroDueloIa } from '../servicos/resultadosIa'
import { ResultadoDuelo } from './TelaDueloIA'
import './TelaHistoricoDueloIA.css'

import CartoesExpedicao from './CartoesExpedicao'

export default function TelaHistoricoDueloIA({ contaId, aoVoltar }: { contaId: string; aoVoltar: () => void }) {
    const [pagina, setPagina] = useState(1)
    const [selecionado, setSelecionado] = useState<RegistroDueloIa | null>(null)
    const [registros, setRegistros] = useState(() => listarHistoricoDueloIa(contaId))
    useEffect(() => { let ativo = true; void consultarHistoricoDueloIa(contaId).then(lista => { if (ativo) setRegistros(lista) }); return () => { ativo = false } }, [contaId])
    if (selecionado && !selecionado.estado) return <main className="duelo-historico-cena"><button className="duelo-historico-retorno" type="button" onClick={() => setSelecionado(null)}>← Voltar ao histórico</button><section className="duelo-historico-vazio"><h2>{selecionado.vencedor === 'jogador' ? 'Vitória' : selecionado.vencedor === 'ia' ? 'Vitória da SábIA' : 'Empate'}</h2><p>Placar final: Você {selecionado.pontosJogador} · SábIA {selecionado.pontosIa}</p><p>Este registro veio de uma versão anterior e não guarda o tabuleiro final.</p></section></main>
    if (selecionado?.estado?.jogador && selecionado.estado.ia) return <main className="duelo-historico-cena duelo-ia-tela duelo-ia-resultado">
        <button className="duelo-historico-retorno" type="button" onClick={() => setSelecionado(null)}>← Voltar ao histórico</button>
        <div className="duelo-ia-conteudo">
            <div className="duelo-historico-recompensa">{selecionado.bonusValidado
                ? `Bônus validado · +${selecionado.xpGanho} XP · +${selecionado.moedasGanhas} moedas`
                : !selecionado.sincronizado ? 'Resultado salvo · aguardando conexão e verificação'
                    : 'Partida registrada sem bônus'}</div>
            <ResultadoDuelo estado={selecionado.estado} jogador={selecionado.estado.jogador} ia={selecionado.estado.ia}
                aoJogarNovamente={() => setSelecionado(null)} aoVoltar={() => setSelecionado(null)} />
        </div>
    </main>
    return <CartoesExpedicao registros={registros} pagina={pagina} mudarPagina={setPagina}
        abrir={setSelecionado} aoVoltar={aoVoltar} />
}
