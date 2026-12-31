import './CabecalhoPerfilSolo.css'

type Props = {
    aoVoltar: () => void
    rotuloVoltar?: string
    voltandoIndisponivel?: boolean
    selecaoPerfis?: boolean
    aoAbrirBiblioteca?: () => void
    logoImagem?: string
}

export default function CabecalhoPerfilSolo({
    aoVoltar, rotuloVoltar = 'Voltar', voltandoIndisponivel = false, selecaoPerfis = false, aoAbrirBiblioteca, logoImagem,
}: Props) {
    return <header className={`cabecalho-perfil-solo${selecaoPerfis ? ' cabecalho-perfil-solo-selecao' : ''}`} aria-label="BiOsDeck">
        <img className="cabecalho-perfil-solo-logo-imagem" src={logoImagem ?? '/branding/biosdeck-logo-xilogravura-verde-cobre-folhas-verdes.png'} alt="BiOsDeck" />
        <div className="cabecalho-perfil-solo-acoes">
            <button type="button" className={`cabecalho-perfil-solo-voltar${rotuloVoltar === 'Sair' ? ' cabecalho-perfil-solo-sair' : ''}`} onClick={aoVoltar}
                aria-label={rotuloVoltar} disabled={voltandoIndisponivel}>
                <span aria-hidden="true">{rotuloVoltar === 'Sair' ? '↪' : '←'}</span><span>{rotuloVoltar}</span>
            </button>
            {aoAbrirBiblioteca && <button type="button" className="cabecalho-perfil-solo-biblioteca" onClick={aoAbrirBiblioteca} aria-label="Abrir biblioteca de combos">
                <span aria-hidden="true">▤</span><span>Biblioteca</span>
            </button>}
        </div>
    </header>
}
