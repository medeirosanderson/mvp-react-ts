import { raridadeConservacaoCarta } from '../dados/raridadeConservacao.ts'

export default function SeloRaridadeConservacao({ idCarta }: { idCarta: string }) {
    const raridade = raridadeConservacaoCarta(idCarta)
    if (!raridade) return null

    const descricao = `${raridade.categoria}${raridade.detalhe ? ` · ${raridade.detalhe}` : ''}`
    return (
        <span
            className="selo-raridade-conservacao"
            title={`Raridade de conservação: ${descricao}`}
            aria-label={`Raridade de conservação: ${descricao}`}
        >
            <img src="/icones/selo-conservacao.svg" alt="" aria-hidden="true" />
            <span>{raridade.sigla}</span>
        </span>
    )
}
