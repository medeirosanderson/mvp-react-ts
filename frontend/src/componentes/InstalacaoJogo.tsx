import { precisaAcaoTelaCheia, solicitarTelaCheia } from '../servicos/telaCheia.mjs'
import { observarAtualizacoes } from '../servicos/observarAtualizacoes.mjs'
import { useEffect, useRef, useState } from 'react'

type ConviteInstalacao = Event & { prompt(): Promise<void>; userChoice: Promise<{ outcome: string }> }
export default function InstalacaoJogo() {
    const [convite, setConvite] = useState<ConviteInstalacao | null>(null)
    const [atualizacao, setAtualizacao] = useState<ServiceWorker | null>(null)
    const [erro, setErro] = useState('')
    const [oferecerTelaCheia, setOferecerTelaCheia] = useState(false)
    const jaEntrouEmTelaCheia = useRef(false)
    useEffect(() => {
        const janelaPropria = window.matchMedia('(display-mode: standalone)')
        const telaCheia = window.matchMedia('(display-mode: fullscreen)')
        const atualizar = () => {
            const fullscreen = telaCheia.matches || Boolean(document.fullscreenElement)
            if (fullscreen) jaEntrouEmTelaCheia.current = true
            setOferecerTelaCheia(!jaEntrouEmTelaCheia.current && precisaAcaoTelaCheia({
                standalone: janelaPropria.matches,
                fullscreen,
                fullscreenElement: document.fullscreenElement,
                fullscreenEnabled: document.fullscreenEnabled
            }))
        }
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
                if (registro.waiting && navigator.serviceWorker.controller) setAtualizacao(registro.waiting)
                pararVerificacao = observarAtualizacoes(registro, document, setAtualizacao)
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
    async function atualizar() {
        if (!atualizacao) return
        try {
            const registro = await navigator.serviceWorker.getRegistration('/')
            const aguardando = registro?.waiting
            if (aguardando) {
                aguardando.postMessage('ATIVAR_ATUALIZACAO')
                return
            }
            // Se a versão nova já assumiu o controle, atualiza a página agora.
            setAtualizacao(null)
            window.location.reload()
        } catch {
            setErro('Não foi possível concluir a atualização. Feche e abra o jogo para tentar novamente.')
        }
    }
    async function entrarEmTelaCheia() {
        const ok = await solicitarTelaCheia(document)
        if (ok) {
            jaEntrouEmTelaCheia.current = true
            setOferecerTelaCheia(false)
        } else {
            setErro('Não foi possível remover a moldura automaticamente. Tente pressionar F11.')
        }
    }
    if (!convite && !atualizacao && !erro && !oferecerTelaCheia) return null
    return <>
        {(convite || (erro && !oferecerTelaCheia)) && <aside aria-label="Instalação do BiOsDeck" style={{ position: 'fixed', bottom: 12, left: 12, zIndex: 10000, maxWidth: '90vw' }}>
            {convite && <button className="botao" type="button" onClick={() => void instalar()}>Instalar BiOsDeck</button>}
            {erro && !oferecerTelaCheia && <p role="status">{erro}</p>}
        </aside>}
        {atualizacao && <aside aria-label="Atualização do BiOsDeck disponível" aria-live="polite" style={{ position: 'fixed', top: 16, left: '50%', transform: 'translateX(-50%)', zIndex: 12000, width: 'min(620px, calc(100vw - 28px))', boxSizing: 'border-box', padding: '16px 18px', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12, border: '2px solid #a95c31', borderRadius: 16, background: '#f6e9ca', color: '#214a34', boxShadow: '0 8px 28px rgba(20, 24, 18, .42)' }}>
            <div>
                <strong style={{ display: 'block', fontSize: '1rem' }}>Atualização do BiOsDeck em andamento</strong>
                <span style={{ display: 'block', marginTop: 4, fontSize: '.9rem' }}>O jogo está aplicando a nova versão automaticamente.</span>
            </div>
            <button className="botao" type="button" onClick={() => void atualizar()} style={{ flex: '0 0 auto' }}>Reiniciar agora</button>
        </aside>}
        {oferecerTelaCheia && <div role="presentation" style={{ position: 'fixed', inset: 0, zIndex: 11000, display: 'grid', placeItems: 'center', padding: 24, background: 'rgba(13, 26, 18, 0.78)' }}>
            <section role="dialog" aria-modal="true" aria-labelledby="titulo-tela-cheia" style={{ width: 'min(100%, 520px)', boxSizing: 'border-box', padding: '28px 32px', border: '2px solid #a95c31', borderRadius: 20, background: '#f6e9ca', color: '#214a34', textAlign: 'center', boxShadow: '0 18px 50px rgba(0,0,0,.35)' }}>
                <h2 id="titulo-tela-cheia" style={{ margin: '0 0 12px' }}>Abrir BiOsDeck em tela cheia</h2>
                <p style={{ margin: '0 0 22px', lineHeight: 1.5 }}>Para remover a moldura da janela, o navegador precisa que você confirme com um clique.</p>
                {erro && <p role="status" style={{ margin: '0 0 16px' }}>{erro}</p>}
                <button className="botao" type="button" onClick={() => void entrarEmTelaCheia()}>Entrar em tela cheia</button>
            </section>
        </div>}
    </>
}
