/** Destaca as três conquistas mais evoluídas; empates preservam a ordem do catálogo. */
export function emblemasPrincipaisPerfil<T extends { etapa: number }>(emblemas: readonly T[]): T[] {
    return emblemas.filter(emblema => emblema.etapa > 0)
        .sort((a, b) => b.etapa - a.etapa)
        .slice(0, 3)
}
