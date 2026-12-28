import { useEffect, useRef } from 'react'
import { xpParaAlcancarNivel } from '../dados/progressaoSoloCore.mjs'
import type { AvisoNivelSolo } from '../dados/emblemasSolo'
import './AlertaNivelSolo.css'

const numero = new Intl.NumberFormat('pt-BR')

export default function AlertaNivelSolo({ aviso, aoFechar }: { aviso: AvisoNivelSolo; aoFechar: () => void }) {
    const fechar = useRef<HTMLButtonElement>(null)
    const xpProximo = aviso.nivel < 20 ? xpParaAlcancarNivel(aviso.nivel + 1) : null
    const inicioNivel = xpParaAlcancarNivel(aviso.nivel)
    const progresso = xpProximo === null ? 100 : 0
    const faltam = xpProximo === null ? 0 : xpProximo - aviso.xpTotal

    useEffect(() => {
        const focoAnterior = document.activeElement
        fechar.current?.focus()
        function teclaEscape(evento: KeyboardEvent) {
            if (evento.key === 'Escape') { evento.preventDefault(); aoFechar() }
        }
        document.addEventListener('keydown', teclaEscape)
        return () => {
            document.removeEventListener('keydown', teclaEscape)
            if (focoAnterior instanceof HTMLElement && focoAnterior.isConnected) focoAnterior.focus()
        }
    }, [aoFechar])

    return <div className="alerta-nivel-cobertura">
        <section className="alerta-nivel-solo" role="dialog" aria-modal="true" aria-labelledby="titulo-alerta-nivel">
            <header className="alerta-nivel-topo">
                <span>NÍVEL ALCANÇADO</span>
                <span>{aviso.indice} de {aviso.total} avisos de nível</span>
                <button ref={fechar} type="button" className="alerta-nivel-fechar botao-fechar-padronizado" onClick={aoFechar} aria-label="Fechar aviso">×</button>
            </header>
            <div className="alerta-nivel-miolo">
                <div className="alerta-nivel-selo" aria-label={`Nível ${aviso.nivel}`}>
                    <span>NÍVEL</span><strong>{aviso.nivel}</strong>
                </div>
                <p className="alerta-nivel-etapa">Sua carreira avançou</p>
                <h1 id="titulo-alerta-nivel">Você chegou ao nível {aviso.nivel}!</h1>
                <p className="alerta-nivel-motivo">Sua carreira alcançou {numero.format(aviso.xpTotal)} XP.</p>
                <div className="alerta-nivel-recompensa">
                    <img src="/icones/moeda-biosdeck-amarela.png" alt="" />
                    <span><small>Recompensa deste nível</small><strong>+60 moedas</strong></span>
                </div>
                <section className="alerta-nivel-proximo" aria-label="Progresso para o próximo nível">
                    {xpProximo === null ? <div className="alerta-nivel-maximo"><strong>Nível máximo alcançado</strong><span>Você chegou ao nível 20.</span></div> : <>
                        <div className="alerta-nivel-proximo-topo">
                            <span>Próximo nível<strong>Nível {aviso.nivel + 1} · {numero.format(xpProximo)} XP totais</strong></span>
                            <b>Faltam {numero.format(faltam)} XP</b>
                        </div>
                        <progress value={progresso} max={100} aria-label={`Progresso para o nível ${aviso.nivel + 1}`} />
                        <div className="alerta-nivel-contagem"><strong>{numero.format(aviso.xpTotal)} / {numero.format(xpProximo)} XP totais</strong><span>{numero.format(Math.max(0, aviso.xpTotal - inicioNivel))} / {numero.format(xpProximo - inicioNivel)} XP neste nível</span></div>
                    </>}
                </section>
            </div>
        </section>
    </div>
}
