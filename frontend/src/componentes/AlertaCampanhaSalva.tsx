import { useEffect } from 'react'

type PropriedadesAlertaCampanhaSalva = {
    mensagem: string
    aoFechar: () => void
}

const conteudoAlerta = {
    'Campanha salva': {
        rotulo: 'REGISTRO ATUALIZADO',
        titulo: 'Campanha salva',
        descricao: 'Seu progresso foi registrado com sucesso.',
        icone: '/historia/icone-campanha-salva.svg',
        descricaoFechar: 'Fechar confirmação de salvamento',
    },
    'Campanha excluída.': {
        rotulo: 'DIÁRIO DE CAMPO ATUALIZADO',
        titulo: 'Campanha excluída',
        descricao: 'O registro foi removido dos espaços salvos.',
        icone: '/historia/icone-campanha-excluida.svg',
        descricaoFechar: 'Fechar confirmação de exclusão',
    },
} as const

export default function AlertaCampanhaSalva({ mensagem, aoFechar }: PropriedadesAlertaCampanhaSalva) {
    useEffect(() => {
        if (!(mensagem in conteudoAlerta)) return
        const temporizador = window.setTimeout(aoFechar, 5000)
        return () => window.clearTimeout(temporizador)
    }, [mensagem, aoFechar])

    if (!(mensagem in conteudoAlerta)) return null
    const conteudo = conteudoAlerta[mensagem as keyof typeof conteudoAlerta]

    return <div className="alerta-campanha-overlay" role="presentation" onKeyDown={(evento) => { if (evento.key === 'Escape') aoFechar() }} onClick={(evento) => { if (evento.target === evento.currentTarget) aoFechar() }}>
        <section className="alerta-campanha-dialogo" role="alertdialog" aria-modal="true" aria-labelledby="titulo-campanha-salva">
            <button type="button" className="fechar-alerta-campanha botao-fechar-padronizado" aria-label={conteudo.descricaoFechar} autoFocus onClick={aoFechar}>×</button>
            <img className="simbolo-campanha-salva" src={conteudo.icone} alt="" aria-hidden="true" />
            <span className="sobretitulo-historia">{conteudo.rotulo}</span>
            <h2 id="titulo-campanha-salva">{conteudo.titulo}</h2>
            <p>{conteudo.descricao}</p>
            <small>Este aviso fecha automaticamente em 5 segundos.</small>
        </section>
    </div>
}
