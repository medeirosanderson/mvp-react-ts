import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createServer } from 'vite'

export async function carregarModulo(caminho) {
    const cacheDir = await mkdtemp(join(tmpdir(), 'biosdeck-vite-teste-'))
    let servidor
    try {
        servidor = await createServer({
            appType: 'custom',
            cacheDir,
            optimizeDeps: { noDiscovery: true, include: [] },
            server: { middlewareMode: true, watch: null, ws: false },
        })
        return await servidor.ssrLoadModule(caminho)
    } finally {
        try {
            await servidor?.close()
        } finally {
            await rm(cacheDir, { recursive: true, force: true, maxRetries: 3 })
        }
    }
}

export async function carregarComponente(caminho) {
    return (await carregarModulo(caminho)).default
}
