import './ReacaoHabitat.css'
import { preload } from 'react-dom'

const artes: Record<string, string> = {
    Árvores: 'folhas', Arbustos: 'arbustos', Água: 'agua', Rocha: 'pedrinhas', 'Campo aberto': 'capim',
}

export function prepararArtesHabitat() {
    for (const arte of Object.values(artes)) {
        preload(`/solo/efeitos-habitat/guache-v1/${arte}-sequencia.webp`, { as: 'image' })
    }
}

export default function ReacaoHabitat({ habitat }: { habitat: string | null }) {
    const arte = habitat ? artes[habitat] : undefined
    if (!arte) return null
    return <span className={`reacao-colocacao reacao-guache reacao-guache-${arte}`} aria-hidden="true">
        {Array.from({ length: arte === 'folhas' ? 5 : 1 }, (_, indice) =>
            <span className="reacao-guache-trajetoria" key={indice}>
                <span className="reacao-guache-quadro" style={{ backgroundImage: `url('/solo/efeitos-habitat/guache-v1/${arte}-sequencia.webp')` }} />
            </span>)}
    </span>
}
