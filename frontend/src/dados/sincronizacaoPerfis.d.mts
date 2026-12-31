export function mesclarPerfisConta(
    perfisLocais: readonly unknown[],
    perfisRemotos: readonly unknown[],
    limite?: number,
): unknown[]

export function anexarCarreiraSoloLocal<T extends { atualizadoEm?: number; carreiraSolo?: { atualizadoEm?: number } }>(
    perfil: T,
    carreiraLocal: { atualizadoEm?: number } | null | undefined,
): T
