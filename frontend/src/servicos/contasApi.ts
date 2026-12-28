import { fetchApi } from './urlApi'

export type ContaSessao = { id: string; nick: string; emailGoogle: string }
type ErroConta = { codigo: string; mensagem: string }

export class ErroContaApi extends Error {
    readonly codigo: string
    constructor(mensagem: string, codigo = 'ERRO_CONTA') {
        super(mensagem)
        this.name = 'ErroContaApi'
        this.codigo = codigo
    }
}

async function lerConta(resposta: Response): Promise<ContaSessao> {
    if (resposta.ok) return resposta.json() as Promise<ContaSessao>
    let erro: ErroConta = { codigo: 'ERRO_CONTA', mensagem: 'Não foi possível acessar a conta.' }
    try { erro = await resposta.json() as ErroConta } catch { /* Mantém a mensagem genérica. */ }
    throw new ErroContaApi(erro.mensagem, erro.codigo)
}

export async function consultarSessaoContaApi(): Promise<ContaSessao | null> {
    const resposta = await fetchApi('/api/conta/sessao', { credentials: 'same-origin' })
    if (resposta.status === 204) return null
    return lerConta(resposta)
}

export async function entrarContaApi(nick: string, senha: string): Promise<ContaSessao> {
    const resposta = await fetchApi('/api/conta/entrar', {
        method: 'POST', credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nick, senha }),
    })
    return lerConta(resposta)
}

export async function cadastrarContaApi(nick: string, senha: string, idTokenGoogle: string): Promise<ContaSessao> {
    const resposta = await fetchApi('/api/conta/cadastro', {
        method: 'POST', credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nick, senha, idTokenGoogle }),
    })
    return lerConta(resposta)
}

export async function entrarComGoogleApi(idToken: string): Promise<ContaSessao> {
    const resposta = await fetchApi('/api/conta/google', {
        method: 'POST', credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
    })
    return lerConta(resposta)
}

export async function sairContaApi(): Promise<void> {
    const resposta = await fetchApi('/api/conta/sair', { method: 'POST', credentials: 'same-origin' })
    if (!resposta.ok) throw new Error('Não foi possível encerrar a sessão.')
}
