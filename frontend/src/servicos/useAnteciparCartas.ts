import { useEffect } from 'react'
import { anteciparCartas } from './anteciparCartas.mjs'
export function useAnteciparCartas(ids: string[]) {
    const chave = [...new Set(ids)].join('|')
    useEffect(() => { if (chave) anteciparCartas(chave.split('|')) }, [chave])
}
