import type { HabitatCarta } from '../tipos/Carta'
import { classeSeloHabitat } from '../dados/estiloHabitat'
import './IdentidadeCartas.css'

export function EmblemaHabitatCarta({ habitat }: { habitat: HabitatCarta | null | undefined }) {
    if (!habitat) return <span className="ilustracao-habitat-carta habitat-indefinido" role="img" aria-label="Habitat não definido" title="Habitat não definido" />
    const arquivos: Record<HabitatCarta, string> = {
        'Água': 'habitat-ilustracao-agua.png',
        'Arbustos': 'habitat-ilustracao-arbustos.png',
        'Árvores': 'habitat-ilustracao-arvores.png',
        'Campo aberto': 'habitat-ilustracao-campo-aberto.png',
        'Rocha': 'habitat-ilustracao-rocha.png',
    }
    return <img
        className={`ilustracao-habitat-carta ${classeSeloHabitat(habitat)}`}
        src={`/icones/${arquivos[habitat]}`}
        alt={`Habitat: ${habitat}`}
        title={`Habitat: ${habitat}`}
    />
}

export default function IndicadoresCarta({ habitat, energia, pontos, preco, descricaoPontos, className = '' }: {
    habitat: HabitatCarta | null | undefined
    energia: number | string
    pontos: number | string
    preco?: number
    descricaoPontos?: string
    className?: string
}) {
    return <span className={`indicadores-carta-horizontal ${preco === undefined ? '' : 'indicadores-com-preco-carta'} ${className}`} role="group" aria-label={`Habitat ${habitat ?? 'não definido'}, ${energia} de energia${preco === undefined ? '' : `, preço ${preco} moedas`}, ${pontos} pontos`}>
        <EmblemaHabitatCarta habitat={habitat} />
        <span className="indicador-redondo-carta indicador-custo-carta" title={`${energia} de energia`}>
            <img className="icone-energia-carta" src="/icones/energia-raio-xilogravura.png" alt="" aria-hidden="true" /><b>{energia}</b>
        </span>
        {preco !== undefined && <span className="indicador-preco-carta" title={`Preço: ${preco} moedas`}><img src="/icones/moeda-biosdeck-amarela.png" alt="" aria-hidden="true" /><b>{preco}</b></span>}
        <span className="indicador-redondo-carta indicador-pontos-carta" title={descricaoPontos ?? `${pontos} pontos`}>
            <b>{pontos}</b>
        </span>
    </span>
}
