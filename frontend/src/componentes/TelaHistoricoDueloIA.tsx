import { useEffect, useState } from 'react'
import { consultarHistoricoDueloIa, listarHistoricoDueloIa, type RegistroDueloIa } from '../servicos/resultadosIa'
import { lerProgressoCarreiraSolo, type RegistroPartidaSolo } from '../dados/emblemasSolo'
import { ResultadoDuelo } from './TelaDueloIA'
import './TelaHistoricoDueloIA.css'

import CartoesExpedicao from './CartoesExpedicao'

export type RegistroHistorico = ({ modo: 'sabia' } & RegistroDueloIa) | RegistroPartidaSolo

export default function TelaHistoricoDueloIA({ contaId, perfilId, aoVoltar }: { contaId: string; perfilId: string; aoVoltar: () => void }) {
    const [pagina, setPagina] = useState(1)
    const solo = () => lerProgressoCarreiraSolo(perfilId).historicoPartidas.map(partida => partida satisfies RegistroHistorico)
    const [selecionado, setSelecionado] = useState<RegistroHistorico | null>(null)
    const [registros, setRegistros] = useState<RegistroHistorico[]>(() => [
        ...listarHistoricoDueloIa(contaId).map(partida => ({ ...partida, modo: 'sabia' as const })), ...solo(),
    ].sort((a, b) => (Date.parse(b.criadoEm ?? '') || 0) - (Date.parse(a.criadoEm ?? '') || 0)).slice(0, 10))
    useEffect(() => {
        let ativo = true
        void consultarHistoricoDueloIa(contaId).then(lista => {
            if (ativo) setRegistros([
                ...lista.map(partida => ({ ...partida, modo: 'sabia' as const })), ...solo(),
            ].sort((a, b) => (Date.parse(b.criadoEm ?? '') || 0) - (Date.parse(a.criadoEm ?? '') || 0)).slice(0, 10))
        })
        return () => { ativo = false }
    }, [contaId, perfilId])
    const retorno = <button className="duelo-historico-retorno" type="button" onClick={() => setSelecionado(null)}>← Voltar ao histórico</button>
    if (selecionado?.modo === 'solo') return <main className="duelo-historico-cena expedicoes">

        <section className="expedicoes-papel expedicao-detalhe-solo" data-modo="solo">
            <span>PARTIDA SOLO · EXPEDIÇÃO CONCLUÍDA</span>
            <h1>Registro de campo</h1>
            <p>{selecionado.criadoEm ? new Date(selecionado.criadoEm).toLocaleString('pt-BR') : 'Registro anterior · data indisponível'}</p>
            <strong>{selecionado.pontuacaoFinal} pontos</strong>
            <p>Esta partida Solo foi concluída e registrada no perfil.</p>
            {retorno}
        </section>
    </main>
    if (selecionado?.modo === 'sabia' && !selecionado.estado) return <main className="duelo-historico-cena"><section className="duelo-historico-vazio"><h2>{selecionado.vencedor === 'jogador' ? 'Vitória' : selecionado.vencedor === 'ia' ? 'Vitória da SábIA' : 'Empate'}</h2><p>Placar final: Você {selecionado.pontosJogador} · SábIA {selecionado.pontosIa}</p><p>Este registro veio de uma versão anterior e não guarda o tabuleiro final.</p>{retorno}</section></main>
    if (selecionado?.modo === 'sabia' && selecionado.estado?.jogador && selecionado.estado.ia) return <main className="duelo-historico-cena duelo-ia-tela duelo-ia-resultado">

        <div className="duelo-ia-conteudo">
            {(selecionado.bonusValidado || !selecionado.sincronizado) && <div className="duelo-historico-recompensa">{selecionado.bonusValidado
                ? `Bônus validado · +${selecionado.xpGanho} XP · +${selecionado.moedasGanhas} moedas`
                : 'Resultado salvo · aguardando conexão e verificação'}</div>}
            <ResultadoDuelo estado={selecionado.estado} jogador={selecionado.estado.jogador} ia={selecionado.estado.ia}
                aoVoltar={() => setSelecionado(null)} />
        </div>
    </main>
    return <CartoesExpedicao registros={registros} pagina={pagina} mudarPagina={setPagina}
        abrir={setSelecionado} aoVoltar={aoVoltar} />
}
