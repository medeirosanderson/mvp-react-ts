type PropriedadesCampoJogador = {
    id: string
    rotulo: string
    nome: string
    bloqueado: boolean
    aoAlterar: (nome: string) => void
}

export default function CampoNomeJogador({
    id,
    rotulo,
    nome,
    bloqueado,
    aoAlterar
}: PropriedadesCampoJogador) {
    return (
        <div className='campo-jogador'>
        <label htmlFor={id}>{rotulo}</label>
        <input 
        id={id}
        value={nome}
        placeholder="Digite seu nome"
        disabled={bloqueado}
        onChange={(evento) => aoAlterar(evento.target.value)}
        />
        </div>
    )
}
