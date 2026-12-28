import { useEffect, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import './JanelaSolo.css'

export default function JanelaSolo({ titulo, aoFechar, children, ampla = false }: {
    titulo: string; aoFechar: () => void; children: ReactNode; ampla?: boolean
}) {
    const dialogo = useRef<HTMLDialogElement>(null)
    useEffect(() => {
        const elemento = dialogo.current!
        const focoAnterior = document.activeElement as HTMLElement | null
        elemento.showModal()
        return () => { elemento.close(); focoAnterior?.focus() }
    }, [])
    return createPortal(<dialog ref={dialogo} className={`janela-solo ${ampla ? 'janela-solo-ampla' : ''}`}
        aria-label={titulo} onCancel={evento => { evento.preventDefault(); aoFechar() }}>
        <header className="janela-solo-topo"><h2>{titulo}</h2>
            <button type="button" className="janela-solo-fechar botao-fechar-padronizado" aria-label={`Fechar ${titulo}`} onClick={aoFechar}>×</button>
        </header>
        <div className="janela-solo-conteudo">{children}</div>
    </dialog>, document.body)
}
