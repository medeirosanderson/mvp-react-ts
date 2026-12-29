export type AvaliacaoPoliticaSenha = {
    tamanho: boolean
    maiuscula: boolean
    numero: boolean
    especial: boolean
    valida: boolean
}

export function avaliarPoliticaSenha(senha: string): AvaliacaoPoliticaSenha
