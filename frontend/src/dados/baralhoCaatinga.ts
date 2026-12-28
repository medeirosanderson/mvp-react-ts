import { cartasCaatinga } from './cartasCaatinga'
import type { CartaDoBaralho } from '../tipos/Carta'

export function criarBaralhoCaatinga(): CartaDoBaralho[] {
    return cartasCaatinga.flatMap((carta) =>
        Array.from(
            { length: carta.copiasNoBaralho },
            (_, indice) => ({
                idDaCopia: `${carta.id}-${indice + 1}`,
                carta
            })
        )
    )
}

export function embaralharBaralhoCaatinga(
    cartas: CartaDoBaralho[]
): CartaDoBaralho[] {
    const baralhoEmbaralhado = [...cartas]

    for (let indice = baralhoEmbaralhado.length - 1; indice > 0; indice--) {
        const indiceAleatorio = Math.floor(Math.random() * (indice + 1))

        ;[baralhoEmbaralhado[indice], baralhoEmbaralhado[indiceAleatorio]] = [
            baralhoEmbaralhado[indiceAleatorio],
            baralhoEmbaralhado[indice]
        ]
    }

    return baralhoEmbaralhado
}