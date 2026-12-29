import type { CampanhaHistoria, CampanhaSlotHistoria, ConfiguracaoPartidaHistoria } from '../tipos/CampanhaHistoria'
import type { PartidaCriada } from './api'
import { fetchApi } from './urlApi.ts'
import { normalizarProgressoCampanha } from '../dados/progressoCampanha.ts'

async function validarResposta<T>(resposta: Response): Promise<T> {
    if (!resposta.ok) {
        let mensagem = ''
        const corpo = await resposta.text().catch(() => '')
        try {
            const dados = JSON.parse(corpo) as { detail?: string; message?: string; title?: string; error?: string }
            mensagem = dados.detail ?? dados.message ?? dados.error ?? dados.title ?? ''
        } catch {
            // Algumas falhas do proxy/servidor retornam texto ou HTML, sem JSON.
        }
        if (!mensagem && resposta.statusText) mensagem = resposta.statusText
        throw new Error(mensagem
            ? `${mensagem} (HTTP ${resposta.status})`
            : `Não foi possível concluir a operação da campanha (HTTP ${resposta.status}).`)
    }
    if (resposta.status === 204) return undefined as T
    return resposta.json() as Promise<T>
}

export async function listarEspacosCampanhaApi(): Promise<CampanhaSlotHistoria[]> {
    const resposta = await fetchApi('/api/historia/campanhas')
    return validarResposta(resposta)
}

export async function buscarCampanhaApi(numeroEspaco: number): Promise<CampanhaHistoria> {
    const resposta = await fetchApi(`/api/historia/campanhas/${numeroEspaco}`)
    return normalizarProgressoCampanha(await validarResposta<CampanhaHistoria>(resposta))
}

export async function salvarCampanhaApi(
    numeroEspaco: number,
    campanha: CampanhaHistoria,
    novaCampanha: boolean,
    confirmarSobrescrita: boolean,
): Promise<CampanhaHistoria> {
    const resposta = await fetchApi(`/api/historia/campanhas/${numeroEspaco}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            nome: campanha.nome,
            pontosPesquisa: campanha.pontosPesquisa,
            missoesLiberadas: campanha.missoesLiberadas,
            missoesConcluidas: campanha.missoesConcluidas,
            recompensasConcedidas: campanha.recompensasConcedidas,
            cartasPesquisaveis: campanha.cartasPesquisaveis,
            cartasNaColecao: campanha.cartasNaColecao,
            cartasNoBaralho: campanha.cartasNoBaralho,
            novaCampanha,
            confirmarSobrescrita,
        }),
    })
    return normalizarProgressoCampanha(await validarResposta<CampanhaHistoria>(resposta))
}

export async function excluirCampanhaApi(numeroEspaco: number): Promise<void> {
    const resposta = await fetchApi(`/api/historia/campanhas/${numeroEspaco}?confirmar=true`, {
        method: 'DELETE',
    })
    await validarResposta<void>(resposta)
}

export async function iniciarMissaoHistoriaApi(
    campanha: CampanhaHistoria,
    configuracao: ConfiguracaoPartidaHistoria,
    nomeJogador: string,
): Promise<PartidaCriada> {
    let resposta: Response
    try {
        resposta = await fetchApi('/api/historia/missoes/iniciar', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                nomeJogador,
                missaoId: configuracao.idMissao,
                personagemId: configuracao.personagemId,
                cartasNoBaralho: campanha.cartasNoBaralho,
            }),
        })
    } catch {
        throw new Error('Não foi possível conectar ao servidor do jogo. Confira se o backend está em execução.')
    }
    return validarResposta(resposta)
}

