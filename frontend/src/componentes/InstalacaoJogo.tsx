import { solicitarTelaCheia } from '../servicos/telaCheia.mjs'
import { observarAtualizacoes } from '../servicos/observarAtualizacoes.mjs'
import { useEffect, useState } from 'react'

type ConviteInstalacao = Event & { prompt(): Promise<void>; userChoice: Promise<{ outcome: string }> }
export default function InstalacaoJogo() {
    const [convite, setConvite] = useState<ConviteInstalacao | null>(null)
    const [atualizacao, setAtualizacao] = useState<ServiceWorker | null>(null)
    const [erro, setErro] = useState('')
    const [oferecerTelaCheia, setOferecerTelaCheia] = useState(false)
    useEffect(() => {
        const janelaPropria = window.matchMedia('(display-mode: standalone)')
        const telaCheia = window.matchMedia('(display-mode: fullscreen)')
        const atualizar = () => setOferecerTelaCheia(janelaPropria.matches && !telaCheia.matches && !document.fullscreenElement && document.fullscreenEnabled)
        atualizar()
        janelaPropria.addEventListener('change', atualizar)
        telaCheia.addEventListener('change', atualizar)
        document.addEventListener('fullscreenchange', atualizar)
        return () => {
            janelaPropria.removeEventListener('change', atualizar)
            telaCheia.removeEventListener('change', atualizar)
            document.removeEventListener('fullscreenchange', atualizar)
        }
    }, [])
    useEffect(() => {
        const instalar = (evento: Event) => { evento.preventDefault(); setConvite(evento as ConviteInstalacao) }
        const instalado = () => setConvite(null)
        window.addEventListener('beforeinstallprompt', instalar)
        window.addEventListener('appinstalled', instalado)
        let ativo = true
        let pararVerificacao: (() => void) | undefined
        if ('serviceWorker' in navigator && import.meta.env.PROD) {
            void navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' }).then(registro => {
                if (!ativo) return
                if (registro.waiting) setAtualizacao(registro.waiting)
                registro.addEventListener('updatefound', () => {
                    const novo = registro.installing
                    novo?.addEventListener('statechange', () => {
                        if (novo.state === 'installed' && navigator.serviceWorker.controller) setAtualizacao(novo)
                    })
                })
                pararVerificacao = observarAtualizacoes(registro, document)
            }).catch(() => setErro('Não foi possível preparar a instalação. Tente novamente com conexão.'))
        }
        return () => {
            ativo = false
            pararVerificacao?.()
            window.removeEventListener('beforeinstallprompt', instalar)
            window.removeEventListener('appinstalled', instalado)
        }
    }, [])
    async function instalar() {
        if (!convite) return
        try { await convite.prompt(); await convite.userChoice; setConvite(null) }
        catch { setErro('Use a opção Instalar aplicativo do seu navegador.') }
    }
    function atualizar() {
        if (!window.confirm('Atualizar e reabrir o jogo? Termine sua jogada antes de continuar.')) return
        navigator.serviceWorker.addEventListener('controllerchange', () => window.location.reload(), { once: true })
        atualizacao?.postMessage('ATIVAR_ATUALIZACAO')
    }
    if (!convite && !atualizacao && !erro && !oferecerTelaCheia) return null
    return <aside aria-label="Instalação do BiOsDeck" style={{ position: 'fixed', bottom: 12, left: 12, zIndex: 10000, maxWidth: '90vw' }}>
        {oferecerTelaCheia && <button className="botao" type="button" onClick={() => { void solicitarTelaCheia(document).then(ok => { if (!ok) setErro('Use F11 para abrir o jogo em tela cheia.') }) }}>Tela cheia</button>}
        {convite && <button className="botao" type="button" onClick={() => void instalar()}>Instalar BiOsDeck</button>}
        {atualizacao && <button className="botao" type="button" onClick={atualizar}>Atualização disponível · Reabrir</button>}
        {erro && <p role="status">{erro}</p>}
    </aside>
}
