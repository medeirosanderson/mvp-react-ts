import { useState } from 'react'
import { avatarDoPerfil, type PerfilSolo } from '../dados/perfisSolo'
import { classificacaoSolo, lerPerfisRankingSolo } from '../dados/rankingSolo'
import CabecalhoPerfilSolo from './CabecalhoPerfilSolo'
import './TelaBaralhosSolo.css'
import './FundoTelasSolo.css'
import './TelaRankingSolo.css'

const numero = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
const pontos = (valor: number | null) => valor === null ? '—' : numero.format(valor)

export default function TelaRankingSolo({ perfil, aoVoltar }: { perfil: PerfilSolo; aoVoltar: () => void }) {
    const [linhas] = useState(() => classificacaoSolo(lerPerfisRankingSolo(perfil)))
    const atual = linhas.find(linha => linha.perfil.id === perfil.id)!
    const classificados = linhas.filter(linha => linha.posicao !== null).length
    return <main className="baralhos-solo-cena fundo-telas-solo ranking-solo-cena">
        <CabecalhoPerfilSolo aoVoltar={aoVoltar} />
        <section className="baralhos-solo-pagina ranking-solo-pagina" aria-labelledby="titulo-ranking-solo">
            <header className="baralhos-solo-titulo">
                <p className="baralhos-solo-identidade-perfil"><img src={avatarDoPerfil(perfil.avatar).imagem} alt="" />PERFIL SOLO · {perfil.nome}</p>
                <h1 className="baralhos-solo-titulo-central" id="titulo-ranking-solo">Ranking Solo</h1>
                <div className="baralhos-solo-acoes-topo ranking-solo-local">Classificação local</div>
            </header>
            <div className="ranking-solo-resumo">
                <article><h2>Sua posição</h2><strong>{atual.posicao === null ? 'Sem classificação' : `${atual.posicao}º lugar`}</strong><p>{classificados ? `Entre ${classificados} ${classificados === 1 ? 'perfil com partidas' : 'perfis com partidas'}` : 'Conclua uma partida para entrar'}</p></article>
                <article><h2>Sua média recente</h2><strong>{pontos(atual.media)}{atual.media !== null && ' pontos'}</strong><p>{atual.partidas ? `${atual.partidas === 1 ? 'Última partida' : `Últimas ${atual.partidas} partidas`}${atual.provisoria ? ' · provisório' : ''}` : 'Nenhuma pontuação registrada'}</p></article>
                <article><h2>Seu recorde</h2><strong>{pontos(atual.recorde)}{atual.recorde !== null && ' pontos'}</strong><p>Melhor pontuação da carreira</p></article>
                <article className="ranking-solo-faixa"><img src="/perfis-solo/painel/ranking.webp" alt="" /><div><h2>Sua faixa</h2><strong>{atual.faixa}</strong></div></article>
            </div>
            <div className="ranking-solo-tabela-rolagem" tabIndex={0} role="region" aria-label="Classificação dos perfis locais">
                <table className="ranking-solo-tabela"><caption className="ranking-solo-leitor">Ranking dos perfis locais por média das dez partidas mais recentes</caption><thead><tr><th scope="col">Posição</th><th scope="col">Jogador</th><th scope="col">Faixa</th><th scope="col">Média</th><th scope="col">Recorde</th><th scope="col">Partidas na média</th></tr></thead>
                    <tbody>{linhas.map(linha => <tr key={linha.perfil.id} className={linha.perfil.id === perfil.id ? 'ranking-solo-ativo' : undefined}>
                        <td className="ranking-solo-posicao">{linha.posicao ?? '—'}</td>
                        <th scope="row"><div className="ranking-solo-jogador"><img src={avatarDoPerfil(linha.perfil.avatar).imagem} alt="" /><span title={linha.perfil.nome}>{linha.perfil.nome}</span>{linha.perfil.id === perfil.id && <small>Você</small>}</div></th>
                        <td>{linha.faixa}</td><td className="ranking-solo-media">{pontos(linha.media)}</td><td className="ranking-solo-recorde">{pontos(linha.recorde)}</td><td className="ranking-solo-contagem">{linha.partidas ? `${linha.partidas} / 10${linha.provisoria ? ' · provisório' : ''}` : 'Nenhuma partida registrada'}</td>
                    </tr>)}</tbody>
                </table>
            </div>
            <footer className="ranking-solo-notas"><p>A média considera as 10 partidas mais recentes. Antes disso, a classificação é provisória.</p><p>Em caso de empate, vence o maior recorde individual. Cada partida concluída atualiza sua posição.</p>{linhas.some(linha => linha.historicoAnterior) && <p>As pontuações individuais de partidas anteriores a esta atualização não foram armazenadas. Elas continuam contando para a carreira; a média será formada pelas próximas partidas.</p>}</footer>
        </section>
    </main>
}
