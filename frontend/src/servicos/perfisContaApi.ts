import type { PerfilSolo } from '../dados/perfisSolo'
import { anexarCarreiraSoloLocal, mesclarPerfisConta } from '../dados/sincronizacaoPerfis.mjs'
import { gravarCarreiraSoloLocal, lerCarreiraSoloLocal } from '../dados/armazenamentoCarreiraSolo.mjs'
import { fetchApi } from './urlApi.ts'

export const CHAVE_PERFIS_CONTA = 'biosdeck.perfisConta.v1'
const CHAVE_PERFIS_EXCLUIDOS = 'biosdeck.perfisConta.removidos.v1'
export const EVENTO_PERFIS_CONTA_ALTERADOS = 'biosdeck:perfis-conta-alterados'

function semDataDeAlteracao(perfil: PerfilSolo): Partial<PerfilSolo> {
    const copia = { ...perfil }
    delete copia.atualizadoEm
    return copia
}

export function lerPerfisContaLocais(): PerfilSolo[] {
    try {
        const dados: unknown = JSON.parse(localStorage.getItem(CHAVE_PERFIS_CONTA) ?? '[]')
        return Array.isArray(dados) ? dados.filter(perfil => perfil && typeof perfil.id === 'string' && typeof perfil.nome === 'string') : []
    } catch { return [] }
}

export function gravarPerfisContaLocais(perfis: PerfilSolo[]): void {
    const anteriores = lerPerfisContaLocais()
    const removidosAnteriores = lerIdsPerfisExcluidos()
    const removidosNovos = anteriores.map(perfil => perfil.id).filter(id => !perfis.some(item => item.id === id))
    if (removidosNovos.length) localStorage.setItem(CHAVE_PERFIS_EXCLUIDOS,
        JSON.stringify([...new Set([...removidosAnteriores, ...removidosNovos])]))
    const comData = perfis.map(perfil => {
        const anterior = anteriores.find(item => item.id === perfil.id)
        const mudou = !anterior || JSON.stringify(semDataDeAlteracao(anterior)) !== JSON.stringify(semDataDeAlteracao(perfil))
        return mudou ? { ...perfil, atualizadoEm: Math.max(Date.now(), (Number(anterior?.atualizadoEm) || 0) + 1) } : perfil
    })
    localStorage.setItem(CHAVE_PERFIS_CONTA, JSON.stringify(comData))
    window.dispatchEvent(new Event(EVENTO_PERFIS_CONTA_ALTERADOS))
}

function lerIdsPerfisExcluidos(): string[] {
    try {
        const dados: unknown = JSON.parse(localStorage.getItem(CHAVE_PERFIS_EXCLUIDOS) ?? '[]')
        return Array.isArray(dados) ? dados.filter((id): id is string => typeof id === 'string') : []
    } catch { return [] }
}

async function requisitarPerfis(path: string, init?: RequestInit): Promise<Response> {
    const resposta = await fetchApi(path, { credentials: 'same-origin', ...init })
    if (resposta.status === 401) throw new Error('Sua sessão expirou. Entre novamente para carregar seu progresso salvo.')
    if (!resposta.ok) throw new Error('Não foi possível acessar o progresso salvo na conta.')
    return resposta
}

export async function sincronizarPerfisContaApi(perfisLocais: PerfilSolo[]): Promise<PerfilSolo[]> {
    const perfisComCarreiraLocal = perfisLocais.map(perfil => {
        const carreiraLocal = lerCarreiraSoloLocal(perfil.id) as PerfilSolo['carreiraSolo'] | null | undefined
        return anexarCarreiraSoloLocal(perfil, carreiraLocal)
    })
    const resposta = await requisitarPerfis('/api/conta/perfis')
    const dados: unknown = await resposta.json()
    const snapshot = Array.isArray(dados) ? { perfis: dados, idsExcluidos: [] }
        : dados && typeof dados === 'object' ? dados as { perfis?: unknown; idsExcluidos?: unknown } : null
    if (!snapshot || !Array.isArray(snapshot.perfis)) throw new Error('O progresso recebido da conta está em um formato inválido.')
    const idsExcluidos = [...new Set([
        ...lerIdsPerfisExcluidos(),
        ...(Array.isArray(snapshot.idsExcluidos) ? snapshot.idsExcluidos.filter((id): id is string => typeof id === 'string') : []),
    ])]
    const idsExcluidosSet = new Set(idsExcluidos)
    const perfisRemotos = (snapshot.perfis as PerfilSolo[]).filter(perfil => !idsExcluidosSet.has(perfil.id))
    const perfisLocaisAtivos = perfisComCarreiraLocal.filter(perfil => !idsExcluidosSet.has(perfil.id))
    const migrados = perfisRemotos.length === 0
        ? perfisLocaisAtivos.map(perfil => ({ ...perfil, atualizadoEm: Number(perfil.atualizadoEm) || Date.now() }))
        : perfisLocaisAtivos
    const combinados = mesclarPerfisConta(migrados, perfisRemotos) as PerfilSolo[]
    const gravacao = await requisitarPerfis('/api/conta/perfis', {
        method: 'PUT', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ perfis: combinados, idsExcluidos }),
    })
    if (!gravacao.ok) throw new Error('Não foi possível salvar o progresso na conta.')
    if (JSON.stringify(lerPerfisContaLocais()) === JSON.stringify(perfisLocais)) {
        localStorage.setItem(CHAVE_PERFIS_CONTA, JSON.stringify(combinados))
        combinados.forEach(perfil => {
            if (perfil.carreiraSolo) gravarCarreiraSoloLocal(perfil.id, perfil.carreiraSolo)
        })
    }
    return combinados
}

export async function salvarPerfisContaApi(perfis: PerfilSolo[]): Promise<PerfilSolo[]> {
    return sincronizarPerfisContaApi(perfis)
}
