import { useCallback, useEffect, useMemo, useState } from 'react'
import { criarNovaCampanhaHistoria } from '../dados/baralhoInicialHistoria'
import {
    buscarCampanhaApi,
    excluirCampanhaApi,
    listarEspacosCampanhaApi,
    salvarCampanhaApi,
} from '../servicos/campanhasHistoriaApi'
import type { CampanhaHistoria, CampanhaSlotHistoria } from '../tipos/CampanhaHistoria'
import TelaBaralhoHistoria from './TelaBaralhoHistoria'
import CabecalhoJogoHistoria from './CabecalhoJogoHistoria'
import TelaContinuarHistoria from './TelaContinuarHistoria'
import TelaLojaHistoria from './TelaLojaHistoria'
import AlertaCampanhaSalva from './AlertaCampanhaSalva'
import TelaPreparacao from './TelaPreparacao'
import ResultadoCinematicoMissao from './ResultadoCinematicoMissao'
import { cartasLiberadasNaVitoria, imagensMissao } from '../dados/apresentacaoMissoesHistoria'
import { cartasCaatinga } from '../dados/cartasCaatinga'
import { iniciarMissaoHistoriaApi } from '../servicos/campanhasHistoriaApi'
import type { ConfiguracaoPartidaHistoria } from '../tipos/CampanhaHistoria'
import { personagemPadraoPorMissao, personagensHistoria, personagensDisponiveis } from '../dados/regrasMissaoHistoria'
import { normalizarProgressoCampanha } from '../dados/progressoCampanha'
import { falasMissoes, falasAlternativas } from '../dados/falasMissoesHistoria'
import { localDaMissao, missoesDoLocal } from '../dados/locaisHistoria'
import type { LocalHistoria } from '../dados/locaisHistoria'
import TelaHub from './TelaHub'
import { locaisHub } from '../dados/mapaHub'
import type { IdLocalHub } from '../dados/mapaHub'
import './ModoHistoria.css'
import './PranchetaMissao.css'

const iconesPrancheta = {
    clima: 'M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2',
    turnos: 'M4 6h16v15H4zM8 3v5m8-5v5M4 10h16m-12 4h.01m4 0h.01m4 0h.01m-8 3h.01m4 0h.01',
    objetivo: 'M19 10a8 8 0 1 1-5-5m1 7a4 4 0 1 1-3-3m0 3 7-7m0 0V2m0 3h3',
    bonus: 'm13 2-9 12h7l-1 8 10-12h-7z',
}

function IconePrancheta({ tipo }: { tipo: keyof typeof iconesPrancheta }) {
    return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={iconesPrancheta[tipo]} /></svg>
}

type PropriedadesModoHistoria = {
    aoAbrirModoSolo: () => void
    contaNick?: string
    aoSair?: () => void
    ativo?: boolean
}

type Tela = 'inicio' | 'continuar' | 'abertura' | 'hub' | 'pontoHub' | 'loja' | 'centro' | 'serra' | 'mata' | 'aberta' | 'baralho' | 'configuracao' | 'dialogo' | 'partida' | 'resultado'
type AcaoSave = 'novo' | 'atualizar' | 'substituir'
type PartidaHistoriaAtiva = { id: number; configuracao: ConfiguracaoPartidaHistoria }
type ResultadoTela = { venceu: boolean; motivo: string; pontuacao: number; pesquisaRecebida: number; primeiraVitoria: boolean }

const falasAbertura = [
    { personagem: 'Renato', funcao: 'Agente do ICV', texto: 'Bem-vindo ao Centro de Pesquisa da Caatinga. Temos os primeiros estudos preparados para observar diferentes ecossistemas.' },
    { personagem: 'Helena', funcao: 'Cientista', texto: 'Em cada estudo, você vai combinar cartas de animais, vegetação e clima para cumprir os objetivos da missão.' },
    { personagem: 'Potira', funcao: 'Ambientalista', texto: 'Observe como as espécies e o ambiente se relacionam. O primeiro estudo está pronto para começar.' },
]

const missoes = [
    { id: 'missao-1', nome: 'Equilíbrio Ambiental', resumo: 'Preencha os seis campos do ecossistema e alcance 25 pontos.', clima: 'Calor Escaldante', recompensa: '30 Pontos de Pesquisa' },
    { id: 'missao-2', nome: 'Energia Bônus', resumo: 'Armazene energia renovável três vezes e alcance 30 pontos.', clima: 'Temporal', recompensa: '30 Pontos de Pesquisa' },
    { id: 'missao-3', nome: 'Campo Aberto', resumo: 'Reúna três animais de campo aberto e vegetação adequada; alcance 30 pontos.', clima: 'Seca Forte', recompensa: '30 Pontos de Pesquisa' },
    { id: 'missao-4', nome: 'Alimentando o Predador', resumo: 'Alimente a Onça-parda quatro vezes, mantenha um combo de vegetação e alcance pelo menos 40 pontos.', clima: 'Tempo Seco', recompensa: '30 PP + pesquisa da Onça-parda' },
    { id: 'missao-6', nome: 'Vida entre as Rochas', resumo: 'Reúna três cartas de habitat Rocha e alcance 40 pontos.', clima: 'Temporal', recompensa: '30 Pontos de Pesquisa' },
    { id: 'missao-7', nome: 'Mosaico da Serra', resumo: 'Reúna duas cartas de Água e duas de Árvores e alcance 35 pontos.', clima: 'Cheia', recompensa: '30 PP + pesquisa do Pirá-tamanduá' },
    { id: 'missao-8', nome: 'Sinais de Desequilíbrio', resumo: 'Registre as duas observações climáticas e alcance 35 pontos.', clima: 'Primeiras Chuvas', recompensa: '30 Pontos de Pesquisa' },
    { id: 'missao-9', nome: 'Serra em Alerta', resumo: 'Contenha os incêndios e mantenha habitats de Rocha e Arbustos nos campos favorecidos pela seca.', clima: 'Seca Forte', recompensa: '30 PP + pesquisa da Arara-azul-de-lear' },
    { id: 'missao-5', nome: 'Equilíbrio Ambiental 2', resumo: 'Conclua uma das duas rotas de combos aprovadas.', clima: 'Chuva Fora de Época', recompensa: '30 Pontos de Pesquisa' },
    { id: 'missao-10', nome: 'Vida nas Margens', resumo: 'Preencha o ecossistema com vegetação de Arbustos ou Rocha e mantenha um predador.', clima: 'Tempo Seco', recompensa: '30 Pontos de Pesquisa' },
    { id: 'missao-11', nome: 'Pulso das Águas', resumo: 'Mantenha uma vegetação de clima Chuva e um animal de habitat Água; alcance 35 pontos.', clima: 'Primeiras Chuvas', recompensa: '30 Pontos de Pesquisa' },
    { id: 'missao-12', nome: 'Corredor das Margens', resumo: 'Conecte vegetação e animais nos campos favorecidos pela Cheia.', clima: 'Cheia', recompensa: '70 PP + pesquisa da Lontra-neotropical' },
    { id: 'missao-13', nome: 'Cadeia do Rio', resumo: 'Alimente a mesma Traíra ou Lontra três vezes e mantenha o ecossistema com pelo menos 40 pontos.', clima: 'Tempo Seco', recompensa: '40 Pontos de Pesquisa' },
    { id: 'missao-14', nome: 'Caçada nas Margens', resumo: 'Conclua quatro caçadas com o Carcará e alcance pelo menos 30 pontos.', clima: 'Tempo Seco', recompensa: '50 PP + pesquisa do Carcará e da Cobra-coral' },
    { id: 'missao-15', nome: 'Vida que Resiste', resumo: 'Monte um ecossistema completo que resista às condições da Caatinga.', clima: 'Tempo Seco', recompensa: '40 Pontos de Pesquisa' },
    { id: 'missao-16', nome: 'Fogo no Horizonte', resumo: 'Contenha três focos de incêndio e alcance 50 pontos.', clima: 'Seca Forte', recompensa: '40 Pontos de Pesquisa' },
    { id: 'missao-17', nome: 'Sombra no Campo Aberto', resumo: 'Reúna vegetação de árvores ou arbustos, três animais de campo aberto e 50 pontos.', clima: 'Calor Escaldante', recompensa: '70 PP + pesquisa da Faveleira e do Pereiro' },
    { id: 'missao-18', nome: 'Rastros entre os Espinhos', resumo: 'Alimente o mesmo predador três vezes, mantenha um combo e alcance 40 pontos.', clima: 'Seca Forte', recompensa: '40 Pontos de Pesquisa' },
    { id: 'missao-19', nome: 'Pulso da Caatinga', resumo: 'Atravesse a mudança de chuva para seca com o ecossistema completo e 50 pontos.', clima: 'Primeiras Chuvas → Seca Forte', recompensa: '70 PP + pesquisa do Pau-ferro e da Jacucaca' },
].sort((a, b) => Number(a.id.split("-")[1]) - Number(b.id.split("-")[1]))

function limiteTurnosDaMissao(id: string) {
    const limites: Record<string, number> = {
        'missao-1': 20, 'missao-2': 30, 'missao-3': 30, 'missao-4': 40, 'missao-5': 30,
        'missao-10': 30, 'missao-11': 30, 'missao-12': 30, 'missao-13': 40, 'missao-14': 40,
        'missao-15': 25, 'missao-16': 40, 'missao-17': 35, 'missao-18': 35, 'missao-19': 40,
    }
    return limites[id] ?? (Number(id.split('-')[1]) >= 6 ? 30 : 20)
}

const imagensPersonagens: Record<string, string> = {
    potira: '/historia/personagens/potira.webp',
    joana: '/historia/personagens/joana.webp',
    renato: '/historia/personagens/renato.webp',
    helena: '/historia/personagens/helena.webp',
    antonio: '/historia/personagens/antonio.webp',
}

function dataCurta(valor: string | null) {
    if (!valor) return 'Ainda não salvo'
    return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(valor))
}

function nomeMissao(id: string | null) {
    return missoes.find((missao) => missao.id === id)?.nome ?? 'Nenhuma missão concluída'
}

function nomeDoLocal(local: LocalHistoria) {
    return ({ centro: 'Centro de Pesquisa', serra: 'Serra do Sapoti', mata: 'Mata das Serpentes', aberta: 'Caatinga' })[local]
}

function mensagemErro(erro: unknown) {
    return erro instanceof Error ? erro.message : 'Não foi possível concluir a operação.'
}

function falaMissaoAtiva(idMissao: string, indice: number, idPersonagem: string) {
    const falaBase = falasMissoes[idMissao]?.[indice]
    const numeroMissao = Number(idMissao.split('-')[1])
    if (falaBase && numeroMissao >= 6 && numeroMissao <= 9) {
        const pessoa = personagensHistoria.find((item) => item.id === idPersonagem) ?? personagensHistoria[0]
        return { falante: pessoa.nome, texto: falaBase.texto }
    }
    if (!falaBase || indice !== 2) return falaBase
    const pessoa = personagensHistoria.find((item) => item.id === idPersonagem) ?? personagensHistoria[0]
    return { falante: pessoa.nome, texto: falasAlternativas[idMissao]?.[pessoa.id] ?? falaBase.texto }
}

export default function ModoHistoria({ aoAbrirModoSolo, contaNick, aoSair, ativo = true }: PropriedadesModoHistoria) {
    const [tela, setTela] = useState<Tela>('inicio')
    const [campanha, setCampanha] = useState<CampanhaHistoria | null>(null)
    const [slots, setSlots] = useState<CampanhaSlotHistoria[]>([])
    const [carregandoSlots, setCarregandoSlots] = useState(false)
    const [erro, setErro] = useState('')
    const [mensagem, setMensagem] = useState('')
    const limparMensagem = useCallback(() => setMensagem(''), [])
    const [indiceFala, setIndiceFala] = useState(0)
    const [animacaoFala, setAnimacaoFala] = useState({ indice: -1, texto: '', concluida: false })
    const [missaoSelecionada, setMissaoSelecionada] = useState('missao-1')
    const [personagemSelecionado, setPersonagemSelecionado] = useState(personagemPadraoPorMissao['missao-1'])
    const [partidaHistoria, setPartidaHistoria] = useState<PartidaHistoriaAtiva | null>(null)
    const [resultadoMissao, setResultadoMissao] = useState<ResultadoTela | null>(null)
    const [iniciandoMissao, setIniciandoMissao] = useState(false)
    const [dialogosConcluidos, setDialogosConcluidos] = useState<string[]>([])
    const [abrirSalvar, setAbrirSalvar] = useState(false)
    const [slotDestino, setSlotDestino] = useState<CampanhaSlotHistoria | null>(null)
    const [acaoSave, setAcaoSave] = useState<AcaoSave>('novo')
    const [nomeSave, setNomeSave] = useState('')
    const [salvando, setSalvando] = useState(false)
    const [confirmacaoFinalSave, setConfirmacaoFinalSave] = useState(false)
    const [slotExclusao, setSlotExclusao] = useState<CampanhaSlotHistoria | null>(null)
    const [excluindoSlot, setExcluindoSlot] = useState(false)
    const [telaRetornoSave, setTelaRetornoSave] = useState<Tela>('centro')
    const [localRetornoBaralho, setLocalRetornoBaralho] = useState<'centro' | 'serra' | 'mata' | 'aberta' | 'hub' | 'pontoHub'>('centro')
    const [pontoHub, setPontoHub] = useState<IdLocalHub>('loja')

    const missaoAtual = useMemo(
        () => missoes.find((missao) => missao.id === missaoSelecionada) ?? missoes[0],
        [missaoSelecionada],
    )

    useEffect(() => {
        if (tela !== 'abertura' && tela !== 'dialogo') return
        const texto = tela === 'abertura'
            ? falasAbertura[indiceFala]?.texto
            : falaMissaoAtiva(missaoSelecionada, indiceFala, personagemSelecionado)?.texto
        if (!texto) return

        const indiceAnimacao = indiceFala
        setAnimacaoFala({ indice: indiceAnimacao, texto: '', concluida: false })

        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            setAnimacaoFala({ indice: indiceAnimacao, texto, concluida: true })
            return
        }

        let caracteresExibidos = 0
        const temporizador = window.setInterval(() => {
            caracteresExibidos += 1
            const concluida = caracteresExibidos >= texto.length
            setAnimacaoFala({
                indice: indiceAnimacao,
                texto: texto.slice(0, caracteresExibidos),
                concluida,
            })
            if (concluida) window.clearInterval(temporizador)
        }, 26)

        return () => window.clearInterval(temporizador)
    }, [tela, indiceFala, missaoSelecionada, personagemSelecionado])

    async function atualizarSlots() {
        setCarregandoSlots(true)
        setErro('')
        try {
            setSlots(await listarEspacosCampanhaApi())
        } catch (erroApi) {
            setErro(mensagemErro(erroApi))
            setSlots([])
        } finally {
            setCarregandoSlots(false)
        }
    }

    function iniciarNovaCampanha(numeroEspaco: number | null = null) {
        setCampanha(criarNovaCampanhaHistoria(numeroEspaco))
        setDialogosConcluidos([])
        setIndiceFala(0)
        setAnimacaoFala({ indice: -1, texto: '', concluida: false })
        setMissaoSelecionada('missao-1')
        setMensagem('')
        setErro('')
        setTela('abertura')
    }

    async function abrirListaContinuar() {
        setTela('continuar')
        await atualizarSlots()
    }

    async function continuarCampanha(numeroEspaco: number) {
        setErro('')
        try {
            const salva = await buscarCampanhaApi(numeroEspaco)
            setCampanha(normalizarProgressoCampanha(salva))
            setDialogosConcluidos([])
            setTela('hub')
            const proximaNoCentro = missoesDoLocal(missoes, 'centro').find((m) => salva.missoesLiberadas.includes(m.id) && !salva.missoesConcluidas.includes(m.id))
            setMissaoSelecionada(proximaNoCentro?.id ?? 'missao-5')
        } catch (erroApi) {
            setErro(mensagemErro(erroApi))
        }
    }

    function solicitarExclusaoSlot(slot: CampanhaSlotHistoria) {
        if (!slot.ocupado) return
        setErro('')
        setSlotExclusao(slot)
    }

    async function confirmarExclusaoSlot() {
        const slot = slotExclusao
        if (!slot?.ocupado) return
        setExcluindoSlot(true)
        setErro('')
        try {
            await excluirCampanhaApi(slot.numeroEspaco)
            if (campanha?.numeroEspaco === slot.numeroEspaco) {
                setCampanha({ ...campanha, numeroEspaco: null, nome: '', salvoEm: null })
            }
            await atualizarSlots()
            setSlotExclusao(null)
            setMensagem('Campanha excluída.')
        } catch (erroApi) {
            setErro(mensagemErro(erroApi))
        } finally {
            setExcluindoSlot(false)
        }
    }

    function iniciarSubstituicao(slot: CampanhaSlotHistoria) {
        if (!slot.ocupado || !window.confirm(`Substituir a campanha “${slot.nome}”? O progresso salvo será trocado quando você salvar a nova campanha.`)) return
        iniciarNovaCampanha(slot.numeroEspaco)
    }

    function abrirGerenciadorSave(telaRetorno: Tela) {
        // A tela de retorno fica em estado separado para preservar o baralho ou o centro ao fechar o diálogo.
        setTelaRetornoSave(telaRetorno)
        setErro('')
        setSlotDestino(null)
        setAcaoSave('novo')
        setNomeSave('')
        setAbrirSalvar(true)
        void atualizarSlots()
    }

    function selecionarDestino(slot: CampanhaSlotHistoria, acao: AcaoSave) {
        setSlotDestino(slot)
        setAcaoSave(acao)
        setNomeSave(acao === 'novo' ? '' : acao === 'atualizar' ? campanha?.nome ?? '' : slot.nome ?? campanha?.nome ?? '')
        setConfirmacaoFinalSave(false)
        setErro('')
    }

    async function confirmarSalvamento() {
        if (!campanha || !slotDestino) return
        const nova = acaoSave !== 'atualizar'
        const nome = nova ? nomeSave.trim() : campanha.nome
        if (nova && (!nome || nome.length > 30)) {
            setErro('Informe um nome de 1 a 30 caracteres para a campanha.')
            setConfirmacaoFinalSave(false)
            return
        }

        const campanhaParaSalvar = { ...campanha, numeroEspaco: slotDestino.numeroEspaco, nome }
        setSalvando(true)
        setErro('')
        try {
            const salva = await salvarCampanhaApi(
                slotDestino.numeroEspaco,
                campanhaParaSalvar,
                nova,
                slotDestino.ocupado,
            )
            setCampanha(salva)
            setMensagem('Campanha salva')
            setAbrirSalvar(false)
            setConfirmacaoFinalSave(false)
            setSlotDestino(null)
            setNomeSave('')
            await atualizarSlots()
            setTela(telaRetornoSave)
        } catch (erroApi) {
            setErro(mensagemErro(erroApi))
            setConfirmacaoFinalSave(false)
        } finally {
            setSalvando(false)
        }
    }

    function passarFala() {
        if (indiceFala + 1 >= falasAbertura.length) {
            setTela('hub')
            return
        }
        setIndiceFala((atual) => atual + 1)
    }

    function irParaLocal(local: 'centro' | 'serra' | 'mata' | 'aberta', selecionar?: string) {
        const opcoes = missoesDoLocal(missoes, local)
        const disponivel = opcoes.find((m) => campanha?.missoesLiberadas.includes(m.id) && !campanha.missoesConcluidas.includes(m.id))
        setMissaoSelecionada(selecionar ?? disponivel?.id ?? opcoes[0].id)
        setErro('')
        setMensagem('')
        setTela(local)
    }

    function voltarAoLocal() {
        irParaLocal(localDaMissao(missaoSelecionada), missaoSelecionada)
    }

    function abrirConfiguracaoMissao(id: string) {
        setMissaoSelecionada(id)
        setPersonagemSelecionado(personagemPadraoPorMissao[id])
        setTela('configuracao')
        setErro('')
    }

    async function iniciarPartidaHistoria() {
        if (!campanha) return
        const totalCartas = Object.values(campanha.cartasNoBaralho).reduce((total, quantidade) => total + quantidade, 0)
        if (totalCartas < 7) {
            setErro('O baralho precisa ter ao menos 7 cartas para distribuir a mão inicial e as 5 opções.')
            setTela('configuracao')
            return
        }
        const personagem = personagensHistoria.find((item) => item.id === personagemSelecionado)
        if (!personagem) return
        const missao = missoes.find((item) => item.id === missaoSelecionada)
        if (!missao) return
        const configuracao: ConfiguracaoPartidaHistoria = {
            idMissao: missao.id,
            personagemId: personagem.id,
            personagemNome: personagem.nome,
            personagemFuncao: personagem.funcao,
            clima: missao.clima,
            limiteTurnos: limiteTurnosDaMissao(missao.id),
        }
        setIniciandoMissao(true)
        setErro('')
        try {
            const partida = await iniciarMissaoHistoriaApi(campanha, configuracao, personagem.nome)
            setPartidaHistoria({ id: partida.id, configuracao })
            setTela('partida')
        } catch (erroApi) {
            setErro(mensagemErro(erroApi))
        } finally {
            setIniciandoMissao(false)
        }
    }

    function concluirMissao(resultado: { venceu: boolean; motivo: string; pontuacao: number }) {
        if (!campanha || !partidaHistoria) return
        const idMissao = partidaHistoria.configuracao.idMissao
        const jaConcluida = campanha.missoesConcluidas.includes(idMissao)
        let atualizada = campanha
        let pesquisaRecebida = 0
        if (resultado.venceu && !jaConcluida) {
            const recompensasPp: Record<string, number> = {
                'missao-10': 30, 'missao-11': 30, 'missao-12': 70, 'missao-13': 40, 'missao-14': 50,
                'missao-15': 40, 'missao-16': 40, 'missao-17': 70, 'missao-18': 40, 'missao-19': 70,
            }
            pesquisaRecebida = recompensasPp[idMissao] ?? 30
            const cartasNovas = cartasLiberadasNaVitoria(idMissao, true)
            atualizada = normalizarProgressoCampanha({
                ...campanha,
                pontosPesquisa: campanha.pontosPesquisa + pesquisaRecebida,
                missoesConcluidas: [...campanha.missoesConcluidas, idMissao],
                recompensasConcedidas: [...campanha.recompensasConcedidas, `recompensa-${idMissao}`],
                cartasPesquisaveis: [...new Set([...campanha.cartasPesquisaveis,
                    ...cartasNovas,
                ])],
            })
        }
        setCampanha(atualizada)
        setResultadoMissao({ ...resultado, pesquisaRecebida, primeiraVitoria: resultado.venceu && !jaConcluida })
        setTela('resultado')
    }

    function tentarNovamente() {
        abrirConfiguracaoMissao(missaoSelecionada)
    }

    function renderizarConfirmacaoExclusao() {
        if (!slotExclusao) return null
        return (
            <div className="sobreposicao-save-etapa">
                <section className="dialogo-save-historia dialogo-excluir-save" role="alertdialog" aria-modal="true" aria-labelledby="titulo-confirmar-exclusao">
                    <img className="ornamento-dialogo-save" src="/historia/prancheta-florada.svg" alt="" aria-hidden="true" />
                    <img className="selo-dialogo-save" src="/historia/icone-campanha-excluida.svg" alt="" aria-hidden="true" />
                    <span className="sobretitulo-historia">CONFIRMAÇÃO DE EXCLUSÃO · ESPAÇO {slotExclusao.numeroEspaco}</span>
                    <h2 id="titulo-confirmar-exclusao">Excluir esta campanha?</h2>
                    <p>O registro <strong>“{slotExclusao.nome}”</strong> será removido deste espaço. Esta ação não pode ser desfeita.</p>
                    {erro && <p className="aviso-historia erro-historia" role="alert">{erro}</p>}
                    <div className="acoes-dialogo-save">
                        <button type="button" className="botao-secundario-historia" disabled={excluindoSlot} onClick={() => { setSlotExclusao(null); setErro('') }}>Cancelar</button>
                        <button type="button" className="botao-confirmar-exclusao-save" disabled={excluindoSlot} onClick={() => void confirmarExclusaoSlot()}>{excluindoSlot ? 'Excluindo…' : 'Excluir campanha'}</button>
                    </div>
                </section>
            </div>
        )
    }

    if (tela === 'inicio') {
        return (
            <main className="tela-historia tela-entrada-historia">
                {contaNick && aoSair && <div className="conta-conectada-inicio">
                    <span>Conectado como <strong>{contaNick}</strong></span>
                    <button type="button" onClick={aoSair}>Sair</button>
                </div>}
                <section className="painel-entrada-historia">
                    <span className="sobretitulo-historia">CAATINGA · MODOS DE JOGO</span>
                    <h1 className="titulo-marca-acessivel">BiOsDeck</h1>
                    <img className="logo-biosdeck" src="/branding/biosdeck-logo-xilogravura-verde-cobre-folhas-verdes.png" alt="BiOsDeck" />
                    <p>Construa a vida, carta por carta.</p>
                    {erro && <p className="aviso-historia erro-historia" role="alert">{erro}</p>}
                    <div className="acoes-entrada-historia">
                        <button type="button" className="botao-principal-historia" onClick={() => iniciarNovaCampanha()}>Modo história</button>
                        <button type="button" className="botao-principal-historia" onClick={aoAbrirModoSolo}>Modo solo</button>
                        <button type="button" className="botao-secundario-historia" onClick={abrirListaContinuar}>Continuar jogo</button>
                    </div>
                </section>
            </main>
        )
    }

    if (tela === 'continuar') {
        return (
            <TelaContinuarHistoria
                slots={slots}
                carregando={carregandoSlots}
                erro={erro}
                nomeMissao={nomeMissao}
                formatarData={dataCurta}
                aoVoltar={() => { setTela('inicio'); setErro('') }}
                aoContinuar={(numero) => void continuarCampanha(numero)}
                aoSubstituir={iniciarSubstituicao}
                aoExcluir={solicitarExclusaoSlot}
                aoCriar={iniciarNovaCampanha}
            >
                {renderizarConfirmacaoExclusao()}
                <AlertaCampanhaSalva mensagem={mensagem} aoFechar={limparMensagem} />
            </TelaContinuarHistoria>
        )
    }

    if (!campanha) return null

    function entrarNoHub(local: IdLocalHub) {
        if (local === 'centro' || local === 'serra' || local === 'mata' || local === 'aberta') {
            irParaLocal(local)
            return
        }
        if (local === 'loja') {
            setTela('loja')
            setMensagem('')
            setErro('')
            return
        }
        setPontoHub(local)
        setTela('pontoHub')
    }

    if (tela === 'hub') {
        return <>{ativo && <TelaHub
            pausado={abrirSalvar}
            aoEntrar={entrarNoHub}
            aoSalvar={() => abrirGerenciadorSave('hub')}
            aoBaralho={() => { setLocalRetornoBaralho('hub'); setMensagem(''); setErro(''); setTela('baralho') }}
            aoSolo={aoAbrirModoSolo}
            nomeCampanha={campanha.nome}
            pontosPesquisa={campanha.pontosPesquisa}
        />}{abrirSalvar && renderizarGerenciadorSave()}<AlertaCampanhaSalva mensagem={mensagem} aoFechar={limparMensagem} /></>
    }

    if (tela === 'pontoHub') {
        const local = locaisHub.find(item => item.id === pontoHub)!
        return <main className="hub-painel">
            <article>
                <h1>{local.nome}</h1>
                {pontoHub === 'loja' ? <>
                    <p>Acervo da campanha · {campanha.pontosPesquisa} Pontos de Pesquisa</p>
                    <p>Consulte as cartas disponíveis no seu baralho e na coleção.</p>
                </> : pontoHub === 'rodoviaria' ? <>
                    <p>Destinos de viagem</p>
                    <p>Região inicial · Local atual</p>
                    <p>Os demais destinos serão apresentados quando novas regiões estiverem disponíveis.</p>
                </> : <>
                    <p>Área de pesquisa de campo.</p>
                    <p>Ainda não há missões disponíveis nesta área.</p>
                </>}
                <div className="hub-painel-acoes">
                    {pontoHub === 'loja' && <button className="botao-principal-historia" onClick={() => {
                        setLocalRetornoBaralho('pontoHub'); setMensagem(''); setErro(''); setTela('baralho')
                    }}>Consultar coleção</button>}
                    <button className="botao-retorno botao-secundario-historia" onClick={() => setTela('hub')}>Voltar ao mapa</button>
                </div>
            </article>
        </main>
    }

    if (tela === 'loja') {
        return <>
            <TelaLojaHistoria
                campanha={campanha}
                salvando={salvando}
                mensagem={mensagem}
                erro={erro}
                aoLimparMensagem={limparMensagem}
                aoVoltar={() => { setTela('hub'); setMensagem(''); setErro('') }}
                aoSalvar={() => abrirGerenciadorSave('loja')}
                aoBaralho={() => { setLocalRetornoBaralho('pontoHub'); setMensagem(''); setErro(''); setTela('baralho') }}
                aoSolo={aoAbrirModoSolo}
                aoAlterarCampanha={(atualizada) => { setCampanha(atualizada); setMensagem('Carta pesquisada e adicionada à coleção. Salve a campanha para manter a alteração.'); setErro('') }}
            />
            {abrirSalvar && renderizarGerenciadorSave()}
        </>
    }

    if (tela === 'configuracao') {
        const personagem = personagensHistoria.find((item) => item.id === personagemSelecionado) ?? personagensHistoria[0]
        const dialogoJaVisto = campanha.missoesConcluidas.includes(missaoSelecionada) || dialogosConcluidos.includes(missaoSelecionada)
        function verDialogo() {
            setIndiceFala(0)
            setAnimacaoFala({ indice: -1, texto: '', concluida: false })
            setTela('dialogo')
        }
        const criteriosDetalhados: Record<string, string> = {
            'missao-1': 'Ocupar os 6 campos do ecossistema e alcançar pelo menos 25 pontos ao mesmo tempo.',
        'missao-2': 'Use o armazenamento renovável três vezes. Cada ativação custa 4 energias. Alcance pelo menos 30 pontos.',
            'missao-3': 'Alcançar 30 pontos enquanto coexistem no ecossistema 3 animais de Campo aberto e uma vegetação de Arbustos ou Rocha.',
            'missao-4': 'Para vencer, mantenha a Onça-parda no ecossistema, alimente-a 4 vezes, mantenha um combo de vegetação ativo e alcance pelo menos 40 pontos. Todos os critérios precisam estar cumpridos ao mesmo tempo. Se a Onça-parda sair, a missão termina.',
            'missao-6': 'Mantenha três cartas de habitat principal Rocha e alcance 40 pontos. O Temporal muda para Calor Escaldante no turno 16.',
            'missao-7': 'Mantenha duas cartas de Água e duas de Árvores ao mesmo tempo e alcance 35 pontos.',
            'missao-8': 'Registre duas observações: mantenha duas cartas beneficiadas pelo clima por três turnos consecutivos em Primeiras Chuvas e repita em Seca Forte. Conclua a primeira antes do turno 16 e alcance pelo menos 35 pontos até o fim da missão.',
            'missao-9': 'Para vencer, contenha as duas rodadas de incêndio antes que um campo seja consumido e mantenha dois animais com habitat Rocha nos dois campos animais favorecidos pela Seca Forte. No campo de vegetação favorecido, mantenha uma planta com habitat Rocha ou Arbustos. Proteger custa 5 energias; conter custa 5 ou 7.',
            'missao-5': 'Rota A: manter 2 combos distintos; ou Rota B: manter 1 combo e o mesmo predador que se alimentou 4 vezes. Os elementos precisam permanecer no ecossistema.',
            'missao-10': 'Preencher os seis campos, usar Arbustos ou Rocha nas duas vegetações e manter ao menos um predador no ecossistema.',
            'missao-11': 'Manter uma vegetação com clima Chuva e um animal com habitat Água no ecossistema; alcançar 35 pontos.',
            'missao-12': 'Preencher os campos favorecidos pela Cheia com vegetação e animais de habitats compatíveis; alcance 45 pontos.',
            'missao-13': 'Manter Traíra ou Lontra, alimentar a mesma três vezes, manter um combo de vegetação e alcançar pelo menos 40 pontos.',
            'missao-14': 'Com o Carcará no ecossistema, conclua quatro caçadas e alcance pelo menos 30 pontos. Cada nova serpente aparece cinco turnos após a última captura. A missão falha quando já não há tempo para completar as caçadas restantes ou se o limite de turnos terminar antes dos dois objetivos.',
            'missao-15': 'Preencher os seis campos, usar Arbustos ou Rocha nas duas vegetações, manter um predador e alcançar 30 pontos.',
            'missao-16': 'Conter três rodadas de incêndio e alcançar 50 pontos.',
            'missao-17': 'Manter duas vegetações de Árvores/Arbustos, três animais de Campo aberto e alcançar 50 pontos.',
            'missao-18': 'Alimentar um predador três vezes, manter um combo de vegetação e alcançar 40 pontos.',
            'missao-19': 'Manter duas cartas beneficiadas pelo clima por três turnos em cada fase, preencher os seis campos e alcançar 50 pontos.',
        }
        return (
            <main className="tela-historia tela-prancheta-missao">
                <button type="button" className="botao-voltar-historia botao-voltar-dialogo-campo" onClick={voltarAoLocal} aria-label={`Voltar a ${nomeDoLocal(localDaMissao(missaoSelecionada))}`}>
                    <span aria-hidden="true">←</span>
                    <span>Voltar</span>
                </button>
                <div className="cena-prancheta" style={{ backgroundImage: `linear-gradient(90deg, #17231515, #17231575), url('${imagensMissao[missaoSelecionada]}')` }}>
                    <div className="retrato-prancheta" aria-hidden="true">
                        <img src={imagensPersonagens[personagem.id]} alt="" />
                    </div>
                    <section className="prancheta-missao" aria-labelledby="titulo-prancheta">
                        <div className="presilha-prancheta" aria-hidden="true" />
                        <div className="papel-prancheta">
                            <h1 id="titulo-prancheta">{missaoAtual.nome}</h1>
                            <dl className="dados-prancheta">
                                <div><dt><IconePrancheta tipo="clima" />Clima da missão</dt><dd>{missaoAtual.clima}</dd></div>
                                <div><dt><IconePrancheta tipo="turnos" />Limite</dt><dd>{limiteTurnosDaMissao(missaoAtual.id)} turnos</dd></div>
                                <div className="criterio-prancheta"><dt><IconePrancheta tipo="objetivo" />Critérios de vitória</dt><dd>{criteriosDetalhados[missaoSelecionada]}</dd></div>
                            </dl>
                            <div className="perfil-prancheta" aria-live="polite" aria-atomic="true">
                                <div><h2>{personagem.nome}</h2><p>{personagem.funcao}</p></div>
                                <p className="bonus-prancheta"><IconePrancheta tipo="bonus" />{personagem.bonus}</p>
                                <div className="preparacao-prancheta">
                                    <h3>Preparação inicial</h3>
                                    <p>{missaoSelecionada === 'missao-9' || personagem.funcao === 'Ambientalista' ? '5 energias' : '3 energias'} · 2 cartas iniciais · escolha de {personagem.funcao === 'Agente do ICV' ? 3 : 2} entre 5</p>
                                    {missaoSelecionada === 'missao-4' && <p>Uma das cartas iniciais será substituída pela Onça-parda.</p>}
                                    {missaoSelecionada === 'missao-5' && <p>Ao entrar na partida, a Chuva Fora de Época acrescenta 2 cartas à mão.</p>}
                                    {missaoSelecionada === 'missao-13' && <p>A Traíra começa no ecossistema para você alimentá-la durante a missão.</p>}
                                    {missaoSelecionada === 'missao-13' && <p>O baralho desta missão inclui peixes extras para apoiar as alimentações.</p>}
                                    {missaoSelecionada === 'missao-14' && <p>O Carcará estará garantido na sua mão inicial.</p>}
                                </div>
                            </div>
                            <fieldset className="equipe-prancheta">
                                <legend>Escolha o personagem</legend>
                                <div className="opcoes-prancheta">
                                    {personagensDisponiveis(missaoSelecionada).map((opcao) => (
                                        <label key={opcao.id} className="opcao-prancheta">
                                            <input type="radio" name="personagem-missao" value={opcao.id} checked={personagem.id === opcao.id} onChange={() => setPersonagemSelecionado(opcao.id)} />
                                            <span className="ficha-personagem-prancheta">
                                                <span className="miniatura-prancheta"><img src={imagensPersonagens[opcao.id]} alt="" /></span>
                                                <span className="nome-personagem-prancheta">{opcao.nome}</span>
                                                <span className="marca-selecao-prancheta" aria-hidden="true">✓</span>
                                            </span>
                                        </label>
                                    ))}
                                </div>
                            </fieldset>
                            {erro && <p className="aviso-historia erro-historia" role="alert">{erro}</p>}
                            <footer className="acoes-prancheta">
                                {dialogoJaVisto ? <>
                                    <button type="button" className="botao-secundario-historia" onClick={verDialogo}>Rever diálogo</button>
                                    <button type="button" className="botao-principal-historia" disabled={iniciandoMissao} onClick={() => void iniciarPartidaHistoria()}>{iniciandoMissao ? 'Preparando…' : 'Iniciar jogo'}</button>
                                </> : <button type="button" className="botao-principal-historia" onClick={verDialogo}>Ver diálogo <span aria-hidden="true">→</span></button>}
                            </footer>
                        </div>
                    </section>
                </div>
            </main>
        )
    }

    if (tela === 'dialogo') {
        const falas = falasMissoes[missaoSelecionada] ?? []
        const fala = falaMissaoAtiva(missaoSelecionada, indiceFala, personagemSelecionado)
        const pessoa = personagensHistoria.find((item) => item.id === personagemSelecionado) ?? personagensHistoria[0]
        const animacaoAtual = animacaoFala.indice === indiceFala
        const textoVisivel = animacaoAtual ? animacaoFala.texto : ''
        const falaConcluida = animacaoAtual && animacaoFala.concluida
        return (
            <main className="tela-historia tela-dialogo-campo">
                <div className="fundo-dialogo-campo" style={{ backgroundImage: `linear-gradient(180deg, rgba(25, 39, 28, .12) 0%, rgba(25, 39, 28, .08) 55%, rgba(25, 39, 28, .32) 100%), url('${imagensMissao[missaoSelecionada]}')` }} aria-hidden="true" />
                <button type="button" className="botao-voltar-historia botao-voltar-dialogo-campo" onClick={() => setTela('configuracao')} aria-label="Voltar à configuração da missão">
                    <span aria-hidden="true">←</span>
                    <span>Voltar</span>
                </button>
                <div className="palco-dialogo-campo">
                    <div className="personagem-dialogo-campo"><img src={imagensPersonagens[personagensHistoria.find((item) => item.nome === fala?.falante)?.id ?? pessoa.id]} alt={fala?.falante ?? pessoa.nome} /></div>
                </div>
                <footer className="faixa-dialogo-campo">
                    <img className="ornamento-faixa-dialogo" src="/historia/ramo-faixa-dialogo.svg" alt="" width="104" height="164" />
                    <div className="texto-faixa-dialogo-campo">
                        <small>{fala?.falante} · {personagensHistoria.find((item) => item.nome === fala?.falante)?.funcao ?? pessoa.funcao}</small>
                        <p aria-hidden="true">{textoVisivel}{!falaConcluida && <span className="cursor-fala-historia" />}</p>
                        <span className="texto-leitor-tela-historia" aria-live="polite" aria-atomic="true">{falaConcluida ? fala?.texto : ''}</span>
                    </div>
                    <div className="acoes-faixa-dialogo-campo">
                        <span>Diálogo {indiceFala + 1}/{falas.length}</span>
                        {falaConcluida && <button type="button" className="botao-principal-historia botao-proximo-dialogo-historia" disabled={iniciandoMissao} onClick={() => {
                            if (indiceFala + 1 < falas.length) setIndiceFala((indice) => indice + 1)
                            else {
                                setDialogosConcluidos((anteriores) => anteriores.includes(missaoSelecionada) ? anteriores : [...anteriores, missaoSelecionada])
                                void iniciarPartidaHistoria()
                            }
                        }}>{indiceFala + 1 < falas.length ? 'Próximo' : iniciandoMissao ? 'Iniciando…' : 'Iniciar jogo'} <span aria-hidden="true">→</span></button>}
                    </div>
                </footer>
            </main>
        )
    }

    if (tela === 'partida' && partidaHistoria) {
        return <TelaPreparacao
            aoNovaPartida={() => setTela('configuracao')}
            idPartida={partidaHistoria.id}
            configuracaoHistoria={partidaHistoria.configuracao}
            imagemFundoHistoria={imagensMissao[partidaHistoria.configuracao.idMissao]}
            aoVoltar={() => setTela('configuracao')}
            nomeLocalHistoria={nomeDoLocal(localDaMissao(missaoSelecionada))}
            aoVoltarAoCentroPesquisa={() => irParaLocal(localDaMissao(missaoSelecionada), missaoSelecionada)}
            aoConcluirMissao={concluirMissao}
        />
    }

    if (tela === 'resultado' && resultadoMissao) {
        const personagem = personagensHistoria.find((item) => item.id === personagemSelecionado) ?? personagensHistoria[0]
        const idsCartas = cartasLiberadasNaVitoria(missaoSelecionada, resultadoMissao.venceu && resultadoMissao.primeiraVitoria)
        const cartasDesbloqueadas = idsCartas.map((id) => cartasCaatinga.find((carta) => carta.id === id)).filter((carta): carta is (typeof cartasCaatinga)[number] => Boolean(carta))
        const localMissao = localDaMissao(missaoSelecionada)
        const nomeLocal = ({ centro: 'Centro de Pesquisa da Caatinga', serra: 'Serra do Sapoti', mata: 'Mata das Serpentes', aberta: 'Caatinga' })[localMissao]
        const rotuloLocal = ({ centro: 'Voltar ao Centro de Pesquisa', serra: 'Voltar à Serra do Sapoti', mata: 'Voltar à Mata das Serpentes', aberta: 'Voltar à Caatinga' })[localMissao]
        const voltarLocal = { rotulo: rotuloLocal, executar: () => { setTela('hub'); irParaLocal(localMissao) } }
        const avancar = () => {
            const campanhaAtualizada = campanha ? normalizarProgressoCampanha(campanha) : null
            if (campanhaAtualizada) setCampanha(campanhaAtualizada)
            const proximaDisponivel = campanhaAtualizada && missoes.find((missao) =>
                campanhaAtualizada.missoesLiberadas.includes(missao.id)
                && !campanhaAtualizada.missoesConcluidas.includes(missao.id)
                && localDaMissao(missao.id) === localMissao,
            )
            if (proximaDisponivel) abrirConfiguracaoMissao(proximaDisponivel.id)
            else setTela('hub')
        }
        const proximaNoLocal = campanha?.missoesLiberadas.some((id) => localDaMissao(id) === localMissao && !campanha.missoesConcluidas.includes(id))
        const falasDeTransicao: Record<string, string[]> = {
            'missao-5': ['As primeiras etapas no Centro de Pesquisa foram concluídas. Uma nova região está pronta para receber a equipe.', 'Novas missões foram liberadas na Serra do Sapoti.'],
            'missao-9': ['A Serra do Sapoti ainda precisa de atenção, mas uma nova frente de trabalho foi aberta na Mata das Serpentes.', 'As primeiras missões da Mata das Serpentes estão disponíveis.'],
            'missao-12': ['As margens estão mais estáveis. Agora a equipe seguirá para a Caatinga, onde outras áreas precisam de atenção.', 'Duas missões da Caatinga foram liberadas.'],
            'missao-16': ['Os focos foram contidos. A equipe pode voltar à Mata das Serpentes para seguir os sinais deixados pelo incêndio.', 'As missões restantes da Mata das Serpentes foram liberadas.'],
            'missao-14': ['A Mata das Serpentes está protegida. As últimas missões da Caatinga agora estão disponíveis.', 'Novos desafios aguardam no campo aberto.'],
        }
        const falasEncerramento = missaoSelecionada === 'missao-9'
            ? ['Contivemos os focos. Agora precisamos avaliar os impactos na serra. Algumas áreas podem precisar de ajuda para se recuperar.', 'Nossa missão na Serra do Sapoti ainda não terminou. Voltaremos quando for preciso.']
            : resultadoMissao.venceu ? falasDeTransicao[missaoSelecionada] : undefined
        const localDaProximaEtapa: Record<string, LocalHistoria> = { 'missao-5': 'serra', 'missao-9': 'mata', 'missao-12': 'aberta', 'missao-16': 'mata', 'missao-14': 'aberta' }
        const seguirEtapa = () => {
            const localDestino = localDaProximaEtapa[missaoSelecionada]
            if (localDestino) { setTela('hub'); irParaLocal(localDestino); return }
            avancar()
        }
        return (
            <ResultadoCinematicoMissao
                titulo={missaoAtual.nome} local={nomeLocal}
                imagemFundo={imagensMissao[missaoSelecionada]}
                personagem={personagem.nome} imagemPersonagem={imagensPersonagens[personagem.id]}
                venceu={resultadoMissao.venceu} motivo={resultadoMissao.motivo}
                pontuacao={resultadoMissao.pontuacao} pesquisaRecebida={resultadoMissao.pesquisaRecebida}
                cartasDesbloqueadas={cartasDesbloqueadas}
                falas={falasEncerramento}
                acoes={resultadoMissao.venceu ? proximaNoLocal ? [
                    voltarLocal, { rotulo: 'Repetir missão', executar: tentarNovamente },
                    { rotulo: 'Próxima missão', executar: avancar, principal: true },
                ] : [
                    { rotulo: 'Repetir missão', executar: tentarNovamente },
                    { rotulo: localDaProximaEtapa[missaoSelecionada] === 'aberta' ? 'Ir para Caatinga' : localDaProximaEtapa[missaoSelecionada] === 'mata' ? 'Ir para Mata das Serpentes' : 'Voltar ao mapa', executar: seguirEtapa, principal: true },
                ] : [
                    { rotulo: 'Tentar novamente', executar: tentarNovamente, principal: true }, voltarLocal,
                ]}
            />
        )
    }

    if (tela === 'abertura') {
        const fala = falasAbertura[indiceFala]
        const animacaoAtual = animacaoFala.indice === indiceFala
        const textoVisivel = animacaoAtual ? animacaoFala.texto : ''
        const falaConcluida = animacaoAtual && animacaoFala.concluida
        const personagemDaFala = personagensHistoria.find((personagem) => personagem.nome === fala.personagem)
        const idPersonagemDaFala = personagemDaFala?.id ?? 'helena'
        return (
            <main className="tela-historia tela-abertura-historia">
                <div className="ambiente-centro-pesquisa" aria-hidden="true" />
                <button type="button" className="botao-voltar-historia botao-voltar-abertura" onClick={() => setTela('inicio')} aria-label="Voltar ao menu inicial">←</button>
                <section className="cena-abertura-historia">
                    <div className="personagem-abertura-historia">
                        <img src={imagensPersonagens[idPersonagemDaFala]} alt={`${fala.personagem}, ${fala.funcao}`} />
                    </div>
                    <div className="caixa-dialogo-historia">
                        <small>{fala.personagem} · {fala.funcao}</small>
                        <p aria-hidden="true">{textoVisivel}{!falaConcluida && <span className="cursor-fala-historia" />}</p>
                        <span className="texto-leitor-tela-historia" aria-live="polite" aria-atomic="true">{falaConcluida ? fala.texto : ''}</span>
                        {falaConcluida && <button type="button" className="botao-principal-historia botao-proximo-dialogo-historia" onClick={passarFala}>{indiceFala + 1 === falasAbertura.length ? 'Explorar região' : 'Próximo diálogo'} <span aria-hidden="true">→</span></button>}
                    </div>
                </section>
            </main>
        )
    }

    if (tela === 'baralho') {
        return (
            <>
                <TelaBaralhoHistoria
                    campanha={campanha}
                    salvando={salvando}
                    mensagem={mensagem}
                    erro={erro}
                    aoLimparMensagem={limparMensagem}
                    aoVoltar={() => { setTela(localRetornoBaralho); setMensagem(''); setErro('') }}
                    aoSalvar={() => abrirGerenciadorSave('baralho')}
                    aoSolo={aoAbrirModoSolo}
                    aoAlterarCampanha={(atualizada) => { setCampanha(atualizada); setMensagem(''); setErro('') }}
                />
                {abrirSalvar && renderizarGerenciadorSave()}
            </>
        )
    }

    return (
        <>
            <main className={`tela-historia tela-centro-pesquisa ${tela !== 'centro' ? 'tela-serra-sapoti' : ''} ${tela === 'mata' ? 'tela-mata-ciliar' : ''} ${tela === 'aberta' ? 'tela-caatinga-aberta' : ''}`}>
                <CabecalhoJogoHistoria
                    titulo={nomeDoLocal(tela as LocalHistoria)}
                    voltar={{ rotulo: 'Voltar', executar: () => setTela('hub') }}
                    aoBaralho={() => { setLocalRetornoBaralho(tela as LocalHistoria); setMensagem(''); setErro(''); setTela('baralho') }}
                    aoSalvar={() => abrirGerenciadorSave(tela)}
                    aoSolo={aoAbrirModoSolo}
                    pontosPesquisa={campanha.pontosPesquisa}
                />
                {erro && <p className="aviso-historia erro-historia" role="alert">{erro}</p>}
                <AlertaCampanhaSalva mensagem={mensagem} aoFechar={limparMensagem} />
                <div className="conteudo-centro-historia">
                    <section className="painel-detalhe-missao-historia" aria-labelledby="titulo-estudo-atual">
                        <div className="ficha-estudo-historia" aria-live="polite">
                            <h2 id="titulo-estudo-atual">{missaoAtual.nome}</h2>
                            <p>{missaoAtual.resumo}</p>
                            <dl>
                                <div><dt>Clima</dt><dd>{missaoAtual.clima}</dd></div>
                                <div><dt>Limite</dt><dd>{limiteTurnosDaMissao(missaoAtual.id)} turnos</dd></div>
                                <div><dt>Recompensa</dt><dd>{missaoAtual.recompensa}</dd></div>
                            </dl>
                        </div>
                        <button type="button" className="botao-principal-historia botao-abrir-missao" disabled={!campanha.missoesLiberadas.includes(missaoSelecionada)} onClick={() => abrirConfiguracaoMissao(missaoSelecionada)}>Abrir missão <span aria-hidden="true">→</span></button>
                    </section>
                    <section className="painel-missoes-historia" aria-label={`Missões · ${nomeDoLocal(tela as LocalHistoria)}`}>
                        <div className="lista-missoes-historia">
                            {missoesDoLocal(missoes, tela as LocalHistoria).map((missao) => {
                                const liberada = campanha.missoesLiberadas.includes(missao.id)
                                const concluida = campanha.missoesConcluidas.includes(missao.id)
                                const estado = concluida ? 'Concluída' : liberada ? 'Disponível' : 'Bloqueada'
                                return (
                                    <button
                                        key={missao.id}
                                        type="button"
                                        className={`cartao-missao-historia ${liberada ? 'missao-liberada' : 'missao-bloqueada'} ${missaoSelecionada === missao.id ? 'missao-selecionada' : ''}`}
                                        disabled={!liberada}
                                        aria-pressed={missaoSelecionada === missao.id}
                                        aria-label={`${missao.nome} (${estado})`}
                                        onClick={() => setMissaoSelecionada(missao.id)}
                                    >
                                        <span className="miniatura-missao-historia" aria-hidden="true"><img src={imagensMissao[missao.id]} alt="" /></span>
                                        <span className="texto-missao-historia">
                                            <strong>{missao.nome}</strong>
                                            {(!liberada || concluida) && <span className="estado-missao-historia" title={estado} aria-hidden="true">{concluida ? '✓' : '🔒︎'}</span>}
                                        </span>
                                        <span className="resumo-cartao-missao-historia">{missao.resumo}</span>
                                    </button>
                                )
                            })}
                        </div>
                    </section>
                </div>
            </main>
            {abrirSalvar && renderizarGerenciadorSave()}
        </>
    )

    function renderizarGerenciadorSave() {
        return (
            <div className="sobreposicao-historia sobreposicao-save-historia" role="presentation">
                <div className="moldura-save-historia">
                    <img className="presilha-save-historia" src="/historia/prancheta-presilha.svg" alt="" aria-hidden="true" />
                    <section className="modal-historia modal-saves-historia" role="dialog" aria-modal={!slotDestino} aria-hidden={Boolean(slotDestino)} inert={Boolean(slotDestino)} aria-labelledby="titulo-gerenciador-save">
                    <img className="ramo-save-historia" src="/historia/prancheta-florada.svg" alt="" aria-hidden="true" />
                    <button type="button" className="fechar-modal-historia botao-fechar-padronizado" aria-label="Fechar" onClick={() => { setAbrirSalvar(false); setSlotDestino(null); setConfirmacaoFinalSave(false); setSlotExclusao(null); setErro('') }}>×</button>
                    <div className="marca-save-historia"><img src="/branding/selo-biosdeck.svg" alt="" aria-hidden="true" /><span>BiOsDeck <i>·</i> Diário de campo</span></div>
                    <span className="sobretitulo-historia">SALVAMENTO MANUAL</span>
                    <div className="titulo-save-historia"><h2 id="titulo-gerenciador-save">Suas campanhas</h2><span>{slots.length} espaços</span></div>
                    <p>Retome uma expedição ou escolha onde registrar seu progresso.</p>
                    {erro && <p className="aviso-historia erro-historia" role="alert">{erro}</p>}
                    <div className="lista-opcoes-save">
                        {slots.map((slot) => {
                            const eSaveAtual = slot.ocupado && slot.numeroEspaco === campanha?.numeroEspaco && campanha?.salvoEm != null
                            return (
                                <article className={`opcao-save ${slot.ocupado ? 'opcao-save-ocupado' : 'opcao-save-vazio'} ${eSaveAtual ? 'opcao-save-atual' : ''}`} key={slot.numeroEspaco}>
                                    <div className="identidade-opcao-save"><small>ESPAÇO {slot.numeroEspaco}{eSaveAtual ? ' · CAMPANHA ATUAL' : ''}</small><strong>{slot.ocupado ? slot.nome : 'Espaço livre'}</strong>{slot.ocupado && <><span>{slot.ultimaMissaoConcluida ? `Última missão · ${nomeMissao(slot.ultimaMissaoConcluida)}` : 'Ainda sem missão concluída'}</span><span>Salva em {dataCurta(slot.salvoEm)}</span></>}</div>
                                    <div className="acoes-opcao-save">
                                        {slot.ocupado ? <>
                                            <button type="button" onClick={() => selecionarDestino(slot, eSaveAtual ? 'atualizar' : 'substituir')}>
                                                {eSaveAtual ? 'Atualizar' : 'Substituir'}
                                            </button>
                                            <button type="button" className="botao-texto-perigo" onClick={() => solicitarExclusaoSlot(slot)}>Excluir</button>
                                        </> : <button type="button" className="botao-novo-save" onClick={() => selecionarDestino(slot, 'novo')}><img src="/historia/icone-nova-campanha.svg" alt="" aria-hidden="true" />Nova campanha</button>}
                                    </div>
                                </article>
                            )
                        })}
                    </div>
                    </section>
                </div>
                {slotDestino && (
                    <div className="sobreposicao-save-etapa">
                        {!confirmacaoFinalSave ? (
                            <form className="dialogo-save-historia" role="dialog" aria-modal="true" aria-labelledby="titulo-etapa-save" onSubmit={(evento) => { evento.preventDefault(); setErro(''); setConfirmacaoFinalSave(true) }}>
                                <img className="ornamento-dialogo-save" src="/historia/prancheta-florada.svg" alt="" aria-hidden="true" />
                                <img className="selo-dialogo-save" src="/branding/selo-biosdeck.svg" alt="" aria-hidden="true" />
                                <span className="sobretitulo-historia">ESPAÇO {slotDestino.numeroEspaco} · {acaoSave === 'novo' ? 'NOVA CAMPANHA' : acaoSave === 'atualizar' ? 'CAMPANHA ATUAL' : 'SUBSTITUIR SAVE'}</span>
                                <h2 id="titulo-etapa-save">{acaoSave === 'novo' ? 'Dê um nome à campanha' : acaoSave === 'atualizar' ? 'Atualizar campanha' : 'Substituir campanha?'}</h2>
                                <p>{acaoSave === 'novo' ? 'O nome identifica este registro no seu diário de campo.' : acaoSave === 'atualizar' ? 'Confira o registro que receberá o progresso atual.' : 'O progresso atual será salvo neste espaço usando o nome do registro existente.'}</p>
                                <label htmlFor="nome-campanha-save">{acaoSave === 'novo' ? 'Nome da campanha' : 'Nome neste espaço'}</label>
                                <input
                                    id="nome-campanha-save"
                                    value={acaoSave === 'novo' ? nomeSave : acaoSave === 'atualizar' ? campanha?.nome ?? '' : slotDestino.nome ?? ''}
                                    onChange={(evento) => setNomeSave(evento.target.value.slice(0, 30))}
                                    maxLength={30}
                                    required
                                    readOnly={acaoSave !== 'novo'}
                                    autoFocus={acaoSave === 'novo'}
                                />
                                <small>{acaoSave === 'novo' ? `${nomeSave.trim().length}/30 caracteres` : acaoSave === 'atualizar' ? 'O nome atual será mantido.' : `O save atual do espaço ${slotDestino.numeroEspaco} será substituído.`}</small>
                                {erro && <p className="aviso-historia erro-historia" role="alert">{erro}</p>}
                                <div className="acoes-dialogo-save">
                                    <button type="button" className="botao-secundario-historia" onClick={() => { setSlotDestino(null); setErro('') }}>Cancelar</button>
                                    <button type="submit" className="botao-principal-historia">Continuar</button>
                                </div>
                            </form>
                        ) : (
                            <section className="dialogo-save-historia dialogo-confirmar-save-historia" role="alertdialog" aria-modal="true" aria-labelledby="titulo-confirmar-save">
                                <img className="ornamento-dialogo-save" src="/historia/prancheta-florada.svg" alt="" aria-hidden="true" />
                                <img className="selo-dialogo-save" src="/branding/selo-biosdeck.svg" alt="" aria-hidden="true" />
                                <span className="sobretitulo-historia">CONFIRMAÇÃO DE SALVAMENTO</span>
                                <h2 id="titulo-confirmar-save">Salvar no espaço {slotDestino.numeroEspaco}?</h2>
                                <p>{acaoSave === 'atualizar' ? 'O progresso atualizado substituirá os dados salvos desta campanha.' : acaoSave === 'substituir' ? `O save “${slotDestino.nome}” será substituído pelo progresso atual.` : 'Uma nova campanha será criada neste espaço.'}</p>
                                <div className="resumo-save-confirmacao"><span>Nome da campanha</span><strong>{nomeSave.trim()}</strong></div>
                                <div className="acoes-dialogo-save">
                                    <button type="button" className="botao-retorno botao-secundario-historia" disabled={salvando} onClick={() => setConfirmacaoFinalSave(false)}>Voltar</button>
                                    <button type="button" className="botao-principal-historia" disabled={salvando} onClick={() => void confirmarSalvamento()}>{salvando ? 'Salvando…' : 'Confirmar e salvar'}</button>
                                </div>
                            </section>
                        )}
                    </div>
                )}
                {renderizarConfirmacaoExclusao()}
            </div>
        )
    }
}

