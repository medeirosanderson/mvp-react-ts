import { preload } from 'react-dom'
import { PREDADORES_COM_ARTE } from '../dados/animacaoPredacao'
import './ReacaoPredacao.css'

export function prepararArtesPredacao(idsEmUso: string[]) {
    for (const id of new Set(idsEmUso)) {
        if (PREDADORES_COM_ARTE.some(predador => predador === id)) {
            preload(`/solo/efeitos-predacao/guache-v1/${id}-sequencia.webp`, { as:'image' })
        }
    }
}

export default function ReacaoPredacao({ idPredador, aoTerminar }: { idPredador: string; aoTerminar?: () => void }) {
    return <span className="reacao-predacao" aria-hidden="true" onAnimationEnd={evento => {
        if (evento.animationName === 'predacao-presenca') aoTerminar?.()
    }}>
        <span className="reacao-predacao-animal" style={{backgroundImage:`url('/solo/efeitos-predacao/guache-v1/${idPredador}-sequencia.webp')`}} />
    </span>
}
