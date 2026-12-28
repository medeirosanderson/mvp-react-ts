type GoogleCredentialResponse = { credential: string }
type GoogleIdentity = {
    initialize: (options: {
        client_id: string
        callback: (response: GoogleCredentialResponse) => void
        auto_select?: boolean
        cancel_on_tap_outside?: boolean
    }) => void
    renderButton: (element: HTMLElement, options: {
        type: 'standard'
        theme: 'outline'
        size: 'large'
        text: 'continue_with'
        shape: 'rectangular'
        width: number
        logo_alignment: 'left'
    }) => void
}

declare global {
    interface Window {
        google?: { accounts?: { id?: GoogleIdentity } }
    }
}

export async function carregarGoogleIdentity(): Promise<GoogleIdentity> {
    if (window.google?.accounts?.id) return window.google.accounts.id
    await new Promise<void>((resolve, reject) => {
        const existente = document.querySelector<HTMLScriptElement>('script[data-biosdeck-google-identity]')
        const script = existente ?? document.createElement('script')
        const carregado = () => resolve()
        const falhou = () => reject(new Error('Não foi possível carregar o login do Google.'))
        script.addEventListener('load', carregado, { once: true })
        script.addEventListener('error', falhou, { once: true })
        if (!existente) {
            script.src = 'https://accounts.google.com/gsi/client'
            script.async = true
            script.defer = true
            script.dataset.biosdeckGoogleIdentity = 'true'
            document.head.append(script)
        }
        if (window.google?.accounts?.id) resolve()
    })
    const identidade = window.google?.accounts?.id
    if (!identidade) throw new Error('O login do Google não ficou disponível. Tente novamente.')
    return identidade
}
