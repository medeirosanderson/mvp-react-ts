import { cartasCaatinga } from '../dados/cartasCaatinga'
import { raridadeConservacaoCarta } from '../dados/raridadeConservacao'
import EmblemaSolo from './EmblemaSolo'
import JanelaSolo from './JanelaSolo'
import './AlertaEmblemaRaroSolo.css'

export default function AlertaEmblemaRaroSolo({ idCarta, aoFechar }: { idCarta: string; aoFechar: () => void }) {
    const carta = cartasCaatinga.find(item => item.id === idCarta)
    const raridade = raridadeConservacaoCarta(idCarta)
    if (!carta || !raridade) return null
    return <JanelaSolo titulo="Novo emblema raro" aoFechar={aoFechar}>
        <section className="alerta-emblema-raro-solo" aria-live="polite">
            <EmblemaSolo familia={`conservacao-${idCarta}`} etapa={1} />
            <p className="alerta-emblema-raro-solo-chamada">Emblema desbloqueado!</p>
            <h3>{carta.nome}</h3>
            <p>Ao comprar esta carta, você conquistou o emblema raro de conservação <strong>{raridade.sigla}</strong> ({raridade.categoria}).</p>
            <p className="alerta-emblema-raro-solo-destino">Ele foi adicionado à seção <strong>Emblemas Raros</strong>, em Desafios.</p>
        </section>
    </JanelaSolo>
}
