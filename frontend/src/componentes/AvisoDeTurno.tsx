import type { AvisoEventoMissao } from '../dados/avisosEventosMissao'
import type { AvisoBlocoSolo } from '../dados/blocosModoSolo'

export type DadosAvisoDeTurno = AvisoEventoMissao | AvisoBlocoSolo

const temas = {
    queimada: {
        rotulo: 'Alerta de incêndio',
        icone: '/icones/incendio-icone-chama.svg',
        imagem: '/historia/serra-missoes/serra-em-alerta.webp',
    },
    cacada: {
        rotulo: 'Caçada nas Margens',
        icone: '/icones/aviso-cacada-serpente.svg',
        imagem: '/historia/missoes-mata-ciliar/cacada-nas-margens.webp',
    },
    'bloco-solo': {
        rotulo: 'Modo solo · Fim do bloco',
        icone: '/icones/aviso-fim-bloco.svg',
        imagem: '/caatinga-entardecer-otimizado.webp',
    },
}

export default function AvisoDeTurno({ aviso, imagem, rotulo }: { aviso: DadosAvisoDeTurno; imagem?: string; rotulo?: string }) {
    const tema = temas[aviso.tema]
    return <aside className={`aviso-turno-missao aviso-turno-${aviso.tema}`} role="status">
        <div className="arte-aviso-turno-missao" aria-hidden="true">
            <img src={imagem ?? tema.imagem} alt="" />
        </div>
        <div className="conteudo-aviso-turno-missao">
            <img className="icone-aviso-turno-missao" alt="" src={tema.icone} />
            <div>
                <span className="rotulo-aviso-turno-missao">{rotulo ?? tema.rotulo}</span>
                <p className="prazo-aviso-turno-missao">
                    {aviso.titulo}
                    {aviso.turnos !== null && <> <strong>em {aviso.turnos} {aviso.turnos === 1 ? 'turno' : 'turnos'}</strong></>}
                </p>
                <p className="orientacao-aviso-turno-missao">{aviso.orientacao}</p>
            </div>
        </div>
    </aside>
}
