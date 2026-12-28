import { FAMILIAS_EMBLEMAS_SOLO } from '../dados/emblemasSolo'
import { marcoVisualEmblemaSolo } from '../dados/emblemaSoloArte.mjs'
import './EmblemaSolo.css'

const caminho = '/perfis-solo/emblemas/'

/** The first-stage engraving stays fixed; each approved later artwork grows behind it as a frame. */
export default function EmblemaSolo({ familia, etapa, pequeno = false, bloqueado = false }: {
    familia: string
    etapa: number
    marco?: number
    pequeno?: boolean
    bloqueado?: boolean
}) {
    const definicao = FAMILIAS_EMBLEMAS_SOLO.find(item => item.id === familia)
    const marcosProgresso = definicao?.marcos ?? []
    const marcoBase = marcoVisualEmblemaSolo(familia, 1, marcosProgresso)
    const marcoEtapa = marcoVisualEmblemaSolo(familia, etapa, marcosProgresso)
    const crescimento = etapa > 1 ? (etapa - 1) * 7 : 0
    const arteNova = ['animais-raros-carreira', 'ecossistema-raro', 'ecossistema-multicultural'].includes(familia) || familia.startsWith('conservacao-')
    const url = (valor: number) => `${caminho}${familia}/${valor}.webp`
    return <span className={`emblema-solo-arte${pequeno ? ' emblema-solo-pequeno' : ''}${bloqueado ? ' emblema-solo-bloqueado' : ''}`}
        style={{ '--crescimento-aro': `${crescimento}px` } as React.CSSProperties} aria-hidden="true">
        {etapa > 1 && (arteNova ? <span className="emblema-solo-aro emblema-solo-aro-novo" /> : <img className="emblema-solo-aro" src={url(marcoEtapa)} alt="" />)}
        <img className="emblema-solo-base" src={familia.startsWith('conservacao-')
            ? `${caminho}${familia}.png` : arteNova ? `${caminho}${familia}.png` : url(marcoBase)} alt="" />
    </span>
}
