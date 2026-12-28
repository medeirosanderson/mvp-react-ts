import type {
    EstadoJogoSolo,
    VisaoPreparacaoJogador,
} from '../tipos/Carta'
import { fetchApi } from './urlApi'


export type RespostaStatus = {
    mensagem: string
}

export async function consultarStatusApi(): Promise<RespostaStatus> {
    const resposta = await fetchApi('/api/status')

    if (!resposta.ok) {
    throw new Error('Resposta inválida do backend')
    }

    return resposta.json()
}

export type DadosNovaPartida = {
    cartasPresetSolo?: Record<string, number>
    nomeJogador: string
}

export type PartidaCriada = {
    id: number
    nomeJogador: string
}

export async function criarPartidaApi(
    dados: DadosNovaPartida,
): Promise<PartidaCriada> {
    const resposta = await fetchApi('/api/partidas', {
    method: 'POST',
    headers: {
        'Content-Type': 'application/json',
    },
    body: JSON.stringify(dados),
    })

    if (!resposta.ok) {
    throw new Error('Não foi possível criar a partida')
    }

    return resposta.json()
}

export async function abandonarPartidaSoloApi(idPartida: number): Promise<void> {
    const resposta = await fetchApi(`/api/partidas/${idPartida}/solo`, { method: 'DELETE' })
    if (!resposta.ok) throw new Error('Não foi possível abandonar a partida.')
}

export async function buscarPartidaApi(id: number): Promise<PartidaCriada> {
    const resposta = await fetchApi(`/api/partidas/${id}`)

    if (!resposta.ok) {
        throw new Error('Não foi possível buscar a partida')
    }

    return resposta.json()
}

export async function iniciarPreparacaoApi(idPartida: number): Promise<void> {
    const resposta = await fetchApi(`/api/partidas/${idPartida}/preparacao`, {
        method: 'POST'
    })

    if (!resposta.ok) {
        throw new Error('Não foi possível iniciar a preparação')
    }
}

export async function buscarVisaoPreparacaoApi(
    idPartida: number,
    numeroJogador: number
): Promise<VisaoPreparacaoJogador> {
    const resposta = await fetchApi(
        `/api/partidas/${idPartida}/preparacao/jogador/${numeroJogador}`
    )

    if (!resposta.ok) {
        throw new Error('Não foi possível buscar as cartas do jogador')
    }

    return resposta.json()
}

export async function confirmarEscolhaInicialApi(
    idPartida: number,
    idsCartasSelecionadas: string[]
): Promise<VisaoPreparacaoJogador> {
    const resposta = await fetchApi(
        `/api/partidas/${idPartida}/preparacao/escolha-inicial`,
        {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ idsCartasSelecionadas }),
        }
    )

    if (!resposta.ok) {
        throw new Error('Não foi possível confirmar a escolha das cartas')
    }

    return resposta.json()
}

export async function buscarEstadoJogoSoloApi(
    idPartida: number
): Promise<EstadoJogoSolo> {
    const resposta = await fetchApi(`/api/partidas/${idPartida}/jogo-solo`)

    if (!resposta.ok) {
        throw new Error('Não foi possível buscar o estado do jogo')
    }

    return resposta.json()
}

export async function consultarEstadoPainelSoloApi(idPartida: number): Promise<EstadoJogoSolo | null> {
    const resposta = await fetchApi(`/api/partidas/${idPartida}/jogo-solo`)

    if (resposta.status === 404) {
        // A partida começa a ter estado de jogo quando a escolha inicial termina.
        await buscarPartidaApi(idPartida)
        return null
    }
    if (!resposta.ok) throw new Error('Não foi possível conferir a partida')
    return resposta.json()
}

export async function baixarCartaApi(
    idPartida: number,
    idDaCopia: string,
    posicao: number
): Promise<EstadoJogoSolo> {
    const resposta = await fetchApi(
        `/api/partidas/${idPartida}/jogo-solo/baixar-carta`,
        {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ idDaCopia, posicao }),
        }
    )

    if (!resposta.ok) {
        throw new Error('Não foi possível baixar a carta')
    }

    return resposta.json()
}

export async function moverCartaCampoApi(
    idPartida: number, idCarta: string, posicao: number
): Promise<EstadoJogoSolo> {
    const resposta = await fetchApi(`/api/partidas/${idPartida}/jogo-solo/mover-carta-campo`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idCarta, posicao }),
    })
    if (!resposta.ok) throw new Error('Não foi possível mudar a posição da carta')
    return resposta.json()
}

export async function trocarCartasApi(
    idPartida: number, idsDasCopias: string[]
): Promise<EstadoJogoSolo> {
    const resposta = await fetchApi(`/api/partidas/${idPartida}/jogo-solo/trocar-cartas`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idsDasCopias }),
    })
    if (!resposta.ok) throw new Error('Não foi possível trocar as cartas')
    return resposta.json()
}

export async function descartarCartaApi(
    idPartida: number,
    idDaCopia: string
): Promise<EstadoJogoSolo> {
    const resposta = await fetchApi(
        `/api/partidas/${idPartida}/jogo-solo/descartar-carta`,
        {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ idDaCopia }),
        }
    )

    if (!resposta.ok) {
        throw new Error('Não foi possível descartar a carta')
    }

    return resposta.json()
}

export async function removerCartaCampoApi(
    idPartida: number,
    idCarta: string
): Promise<EstadoJogoSolo> {
    const resposta = await fetchApi(
        `/api/partidas/${idPartida}/jogo-solo/remover-carta-campo`,
        {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ idCarta }),
        }
    )
    if (!resposta.ok) throw new Error('Não foi possível remover a carta do ecossistema')
    return resposta.json()
}

export async function comprarCartaApi(
    idPartida: number
): Promise<EstadoJogoSolo> {
    const resposta = await fetchApi(
        `/api/partidas/${idPartida}/jogo-solo/comprar-carta`,
        { method: 'POST' }
    )

    if (!resposta.ok) {
        throw new Error('Não foi possível comprar uma carta')
    }

    return resposta.json()
}

export async function escolherCartaHabitatApi(
    idPartida: number,
    idDaCopia: string,
): Promise<EstadoJogoSolo> {
    const resposta = await fetchApi(`/api/partidas/${idPartida}/jogo-solo/escolher-carta-habitat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idDaCopia }),
    })
    if (!resposta.ok) throw new Error('Não foi possível escolher uma carta do habitat')
    return resposta.json()
}

export async function alimentarPredadorApi(
    idPartida: number, idPredador: string, idDaPresa: string
): Promise<EstadoJogoSolo> {
    const resposta = await fetchApi(`/api/partidas/${idPartida}/jogo-solo/alimentar-predador`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idPredador, idDaPresa }),
    })
    if (!resposta.ok) throw new Error('Não foi possível alimentar o predador')
    return resposta.json()
}

export async function resolverTrocaClimaticaApi(
    idPartida: number,
    idsDasCopias: string[]
): Promise<EstadoJogoSolo> {
    const resposta = await fetchApi(
        `/api/partidas/${idPartida}/jogo-solo/resolver-troca-climatica`,
        {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ idsDasCopias }),
        }
    )
    if (!resposta.ok) throw new Error('Não foi possível resolver a troca climática')
    return resposta.json()
}

export async function encerrarTurnoApi(
    idPartida: number
): Promise<EstadoJogoSolo> {
    const resposta = await fetchApi(
        `/api/partidas/${idPartida}/jogo-solo/encerrar-turno`,
        { method: 'POST' }
    )

    if (!resposta.ok) {
        throw new Error('Não foi possível encerrar o turno')
    }

    return resposta.json()
}

export async function conterIncendioApi(idPartida: number): Promise<EstadoJogoSolo> {
    const resposta = await fetchApi(`/api/partidas/${idPartida}/jogo-solo/conter-incendio`, { method: 'POST' })
    if (!resposta.ok) throw new Error('Não foi possível conter o incêndio.')
    return resposta.json()
}

export async function armazenarEnergiaRenovavelApi(idPartida: number): Promise<EstadoJogoSolo> {
    const resposta = await fetchApi(`/api/partidas/${idPartida}/jogo-solo/armazenar-energia-renovavel`, { method: 'POST' })
    if (!resposta.ok) throw new Error('Não foi possível armazenar a energia.')
    return resposta.json()
}

export async function escolherObjetivoSoloApi(idPartida: number, objetivoId: string): Promise<EstadoJogoSolo> {
    const resposta = await fetchApi(`/api/partidas/${idPartida}/jogo-solo/escolher-objetivo`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ objetivoId }),
    })
    if (!resposta.ok) throw new Error('Não foi possível escolher o objetivo.')
    return resposta.json()
}

