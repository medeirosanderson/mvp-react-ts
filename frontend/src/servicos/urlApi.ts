export function montarUrlApi(caminho: string, baseUrl: string): string {
    const base = baseUrl.trim().replace(/\/+$/, '')
    const rota = caminho.startsWith('/') ? caminho : `/${caminho}`
    return base ? `${base}${rota}` : rota
}

export function fetchApi(
    caminho: string,
    configuracao?: RequestInit,
    baseUrl: string = import.meta.env?.VITE_API_BASE_URL ?? '',
): Promise<Response> {
    return fetch(montarUrlApi(caminho, baseUrl), configuracao)
}
