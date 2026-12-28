import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import {
    cadastrarContaApi,
    entrarComGoogleApi,
    entrarContaApi,
    ErroContaApi,
    type ContaSessao,
} from '../servicos/contasApi'
import { carregarGoogleIdentity } from '../servicos/googleIdentity'
import './TelaAcessoConta.css'

type ModoAcesso = 'entrar' | 'cadastro'

export default function TelaAcessoConta({ aoAutenticar }: { aoAutenticar: (conta: ContaSessao) => void }) {
    const [modo, setModo] = useState<ModoAcesso>('entrar')
    const [nick, setNick] = useState('')
    const [senha, setSenha] = useState('')
    const [confirmarSenha, setConfirmarSenha] = useState('')
    const [idTokenGoogle, setIdTokenGoogle] = useState<string | null>(null)
    const [mensagem, setMensagem] = useState('')
    const [erro, setErro] = useState('')
    const [ocupado, setOcupado] = useState(false)
    const botaoGoogle = useRef<HTMLDivElement>(null)

    const processarGoogle = useCallback(async (credential: string) => {
        setErro('')
        if (modo === 'cadastro') {
            setIdTokenGoogle(credential)
            setMensagem('Google conectado. Complete o nick e a senha para criar sua conta.')
            return
        }
        setOcupado(true)
        try {
            aoAutenticar(await entrarComGoogleApi(credential))
        } catch (falha) {
            if (falha instanceof ErroContaApi && falha.codigo === 'GOOGLE_NAO_VINCULADO') {
                setModo('cadastro')
                setIdTokenGoogle(credential)
                setMensagem('Primeiro acesso detectado. Escolha seu nick e senha para criar a conta BiOsDeck.')
            } else {
                setErro(falha instanceof Error ? falha.message : 'Não foi possível entrar com o Google.')
            }
        } finally {
            setOcupado(false)
        }
    }, [aoAutenticar, modo])

    useEffect(() => {
        const destino = botaoGoogle.current
        if (!destino) return
        let cancelado = false
        destino.replaceChildren()
        const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined
        if (!clientId) {
            setErro('O login do Google ainda não está configurado neste ambiente.')
            return
        }
        carregarGoogleIdentity().then(identidade => {
            if (cancelado || !destino.isConnected) return
            identidade.initialize({
                client_id: clientId,
                callback: resposta => { void processarGoogle(resposta.credential) },
                auto_select: false,
                cancel_on_tap_outside: true,
            })
            identidade.renderButton(destino, {
                type: 'standard', theme: 'outline', size: 'large', text: 'continue_with',
                shape: 'rectangular', width: Math.min(400, Math.floor(destino.clientWidth || 400)), logo_alignment: 'left',
            })
        }).catch(falha => {
            if (!cancelado) setErro(falha instanceof Error ? falha.message : 'Login Google indisponível.')
        })
        return () => { cancelado = true; destino.replaceChildren() }
    }, [modo, idTokenGoogle, processarGoogle])

    async function enviarFormulario(evento: FormEvent<HTMLFormElement>) {
        evento.preventDefault()
        setErro('')
        setMensagem('')
        setOcupado(true)
        try {
            if (modo === 'entrar') {
                aoAutenticar(await entrarContaApi(nick, senha))
                return
            }
            if (!idTokenGoogle) throw new Error('Continue com o Google para vincular sua conta antes de finalizar o cadastro.')
            if (senha !== confirmarSenha) throw new Error('As senhas não conferem.')
            aoAutenticar(await cadastrarContaApi(nick, senha, idTokenGoogle))
        } catch (falha) {
            setErro(falha instanceof Error ? falha.message : 'Não foi possível concluir o acesso.')
        } finally {
            setOcupado(false)
        }
    }

    function trocarModo(proximo: ModoAcesso) {
        setModo(proximo)
        setIdTokenGoogle(null)
        setSenha('')
        setConfirmarSenha('')
        setMensagem('')
        setErro('')
    }

    return <main className="tela-acesso-conta">
        <section className={`painel-acesso-conta ${modo === 'cadastro' ? 'painel-acesso-cadastro' : 'painel-acesso-login'}`} aria-labelledby="titulo-acesso-conta">
            <img className="logo-acesso-conta" src="/branding/biosdeck-logo-menu-inicial.png" alt="BiOsDeck" />
            <h1 id="titulo-acesso-conta">{modo === 'entrar' ? 'Entrar na sua conta' : 'Criar sua conta'}</h1>
            <p className="descricao-acesso-conta">{modo === 'entrar'
                ? 'Entre para jogar e continuar seu progresso.'
                : 'Vincule seu Google e escolha seus dados de acesso.'}</p>

            {modo === 'entrar' ? <form className="formulario-acesso-conta" onSubmit={enviarFormulario}>
                <label htmlFor="acesso-nick">Nick do BiOsDeck</label>
                <input id="acesso-nick" name="nick" value={nick} onChange={evento => setNick(evento.target.value)}
                    autoComplete="username" minLength={3} maxLength={24} required />
                <label htmlFor="acesso-senha">Senha</label>
                <input id="acesso-senha" name="senha" type="password" value={senha} onChange={evento => setSenha(evento.target.value)}
                    autoComplete="current-password" required />
                <button className="botao-entrar-conta" type="submit" disabled={ocupado}>{ocupado ? 'Entrando…' : 'Entrar'}</button>
            </form> : <form className="formulario-acesso-conta formulario-cadastro-conta" onSubmit={enviarFormulario}>
                <label htmlFor="cadastro-nick">Nick do BiOsDeck</label>
                <input id="cadastro-nick" name="nick" value={nick} onChange={evento => setNick(evento.target.value)}
                    autoComplete="username" minLength={3} maxLength={24} required />
                <label htmlFor="cadastro-senha">Criar senha</label>
                <input id="cadastro-senha" name="senha" type="password" value={senha} onChange={evento => setSenha(evento.target.value)}
                    autoComplete="new-password" minLength={12} maxLength={128} required />
                <label htmlFor="cadastro-confirmar-senha">Confirmar senha</label>
                <input id="cadastro-confirmar-senha" name="confirmarSenha" type="password" value={confirmarSenha}
                    onChange={evento => setConfirmarSenha(evento.target.value)} autoComplete="new-password" minLength={12} maxLength={128} required />
                <button className="botao-entrar-conta" type="submit" disabled={ocupado || !idTokenGoogle}>
                    {ocupado ? 'Criando conta…' : 'Criar conta'}
                </button>
            </form>}

            <p className="divisor-acesso-conta">ou</p>
            <div className="botao-google-conta" ref={botaoGoogle} aria-label="Continuar com o Google" />
            {modo === 'cadastro' && idTokenGoogle && <p className="google-vinculado-conta" role="status">✓ Google conectado a este cadastro</p>}
            {mensagem && <p className="mensagem-acesso-conta" role="status">{mensagem}</p>}
            {erro && <p className="erro-acesso-conta" role="alert">{erro}</p>}
            <p className="nota-acesso-conta">Acesso obrigatório para jogar. No primeiro cadastro, o Google fica vinculado ao seu nick e à senha BiOsDeck.</p>
            <button className="alternar-modo-acesso" type="button" disabled={ocupado} onClick={() => trocarModo(modo === 'entrar' ? 'cadastro' : 'entrar')}>
                {modo === 'entrar' ? 'Criar conta' : 'Já tenho conta · Entrar'}
            </button>
        </section>
    </main>
}
