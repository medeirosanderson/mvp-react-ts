import { useAnteciparCartas } from '../servicos/useAnteciparCartas'
import { EscolhaObjetivoSolo, ProgressoObjetivoSolo } from './ObjetivosPartidaSolo'
import { useEffect, useRef, useState, type DragEvent, type ReactNode } from 'react'
import { createPortal, flushSync } from 'react-dom'
import {
    alimentarPredadorApi,
    armazenarEnergiaRenovavelApi,
    conterIncendioApi,
    baixarCartaApi,
    comprarCartaApi,
    moverCartaCampoApi,
    trocarCartasApi,
    descartarCartaApi,
    encerrarTurnoApi,
    escolherObjetivoSoloApi,
    removerCartaCampoApi,
    resolverTrocaClimaticaApi,
    escolherCartaHabitatApi,
} from '../servicos/api'
import type { Carta, CartaEmCampo, EstadoJogoSolo } from '../tipos/Carta'
import { regrasPredacao } from '../dados/regrasPredacao'
import { classeSeloHabitat } from '../dados/estiloHabitat'
import { acaoTrocaManual } from '../dados/acaoTrocaManual'
import { visuaisClimaticos } from '../dados/visuaisClimaticos'
import IndicadoresCarta from './IndicadoresCarta'
import { efeitosEventos, resumoCamposAfetados } from '../dados/resumoEventoClimatico'
import { classificarPontuacaoSolo } from '../dados/classificacaoSolo'
import { moedasBaseDaPartidaSolo } from '../dados/progressaoSoloCore.mjs'
import { energiaRodapeCarta } from '../dados/energiaRodapeCarta'
import { detalharPontuacaoCarta, type DetalhamentoPontuacao } from '../dados/detalhamentoPontuacaoCarta'
import { raridadeConservacaoCarta } from '../dados/raridadeConservacao.ts'
import { registrarAnimalRaroColocado } from '../dados/emblemasSolo.ts'
import { cartaHabilitaColocacaoBonus, custoColocacaoCarta } from '../dados/colocacaoBonus'
import { comboEnergiaMarmeleiroJuremaAtivo } from '../dados/comboEnergiaMarmeleiroJurema'
import type { ConfiguracaoPartidaHistoria } from '../tipos/CampanhaHistoria'
import { bonusHabitatPorCarta, pontosHabitatNoBloco, pontuacaoAtual, progressoMissaoHistoria } from '../dados/regrasMissaoHistoria'
import { efeitoHabitatAtivo } from '../dados/efeitoHabitat'
import { DESCRICAO_ACAO_EXTRA, descricaoAlimentacaoFrutos } from '../dados/descricaoBonusCarta'
import ReacaoHabitat, { prepararArtesHabitat } from './ReacaoHabitat'
import { capturarVooDaMao, executarVooDaMao } from '../dados/vooCartaMao'
import ReacaoPredacao, { prepararArtesPredacao } from './ReacaoPredacao'
import { apresentarPredacaoAntesDoBonus } from '../dados/animacaoPredacao'
import { avisoDoEventoAposTurno, marcacaoCampoDeIncendio, missaoTemIncendio } from '../dados/avisosEventosMissao'
import { avisoDoBlocoSoloAposTurno, BLOCOS_MODO_SOLO, limiteDoBlocoSolo } from '../dados/blocosModoSolo'
import { avisosAposJogada, DURACAO_AVISO_PARTIDA, fontesEnergiaPorTurno, ganhoDePontos, type FaixaBonus } from '../dados/avisosBonusCampo'
import AvisoDeTurno, { type DadosAvisoDeTurno } from './AvisoDeTurno'
import './TelaJogoSolo.css'
import './TelaDueloIA.css'
import './RaridadeConservacao.css'
import './IdentidadeCartas.css'
import './TelaResultadoSolo.css'

type PropriedadesTelaJogoSolo = {
    estado: EstadoJogoSolo
    aoVoltar: () => void
    aoVoltarAoCentroPesquisa: () => void
    aoAtualizarEstado: (estado: EstadoJogoSolo) => void
    configuracaoHistoria?: ConfiguracaoPartidaHistoria
    imagemFundoHistoria?: string
    nomeLocalHistoria?: string
}

const cartasQueRevelamCartaAoBaixar = new Set([
    'asa-branca', 'galo-da-campina', 'cagado', 'punare', 'chapeu-de-couro', 'tamandua-bandeira',
])

type PropriedadesCartaVisual = {
    carta: Carta
    pontos: number
    somenteLeitura?: boolean
    pontosBase?: number
    bonusPontos?: number
    detalhamentoPontuacao?: DetalhamentoPontuacao
    custo?: number
    quantidadeDeCopias?: number
    marcadoresAtivos?: MarcadorCarta[]
    climaFavoravel?: boolean
    nomeClimaAtual?: string
    mostrarEspacoMarcadores?: boolean
    selecionada?: boolean
    aoIniciarArraste?: (evento: DragEvent<HTMLButtonElement>) => void
    aoFinalizarArraste?: () => void
    aoSelecionarCampo?: () => void
    aoAdicionarCopiaCampo?: () => void
    adicionarCopiaIndisponivel?: boolean
    aoSelecionar?: () => void
    aoRemoverCampo?: () => void
    remocaoIndisponivel?: boolean
    removendo?: boolean
    acaoIndisponivel?: boolean
}

const nomesEventos: Record<string, string> = {
    SECA_FORTE: 'Seca Forte',
    TEMPO_SECO: 'Tempo Seco',
    TEMPORAL: 'Temporal',
    CHEIA: 'Cheia',
    CALOR_ESCALDANTE: 'Calor Escaldante',
    PRIMEIRAS_CHUVAS: 'Primeiras Chuvas',
    CHUVA_FORA_DE_EPOCA: 'Chuva Fora de Época',
    VENTO_FORTE: 'Vento Forte',
    CALOR: 'Calor',
}

function temaDoEvento(evento: string): 'seco' | 'agua' | 'neutro' {
    const eventoNormalizado = evento.toUpperCase()
    if (/(CHUVA|AGUA|TEMPORAL|CHEIA|FRIO)/.test(eventoNormalizado)) return 'agua'
    if (/(SECA|CALOR)/.test(eventoNormalizado)) return 'seco'
    return 'neutro'
}

type MarcadorCarta = {
    chave: string
    simbolo: string
    texto: string
    tipo: 'positivo' | 'negativo' | 'energia'
    descricao: string
    energiaPorTurno?: number
    energiaCompartilhada?: boolean
}

type RegistroCartaRecebida = { carta: Carta; origem: string }
type FaixaTemporaria = FaixaBonus & { expiraEm: number }
type EfeitoColocacao = { tentativa: string; carta: string; ligadas: string[]; comVoo: boolean }

function IconeEnergia({ className }: { className?: string }) {
    return <img className={className} src="/icones/energia-raio-xilogravura.png" alt="" />
}

export function calcularBonusDoClima(carta: Carta, evento: string, pontosBase = carta.pontosBase): number {
    let bonus = 0
    let penalidade = 0
    switch (evento) {
        case 'SECA_FORTE':
            if (carta.climas.includes('Seca')) bonus = carta.tipo === 'Vegetação' ? 2 : 1
            if (carta.climas.includes('Chuva')) penalidade = 1
            break
        case 'TEMPORAL':
            if (carta.climas.includes('Chuva')) bonus = carta.tipo === 'Vegetação' ? 2 : 1
            if (carta.climas.includes('Seca') || carta.climas.includes('Calor')) penalidade = 1
            break
        case 'CHEIA':
            if (carta.climas.includes('Chuva')) bonus = 1
            if (carta.climas.includes('Seca') || carta.climas.includes('Calor')) penalidade = 1
            break
        case 'VENTO_FORTE':
            if (carta.climas.includes('Seca')) bonus = 2
            break
        case 'PRIMEIRAS_CHUVAS':
            if (carta.climas.includes('Chuva')) bonus = 2
            break
        case 'CALOR_ESCALDANTE':
            if (carta.climas.includes('Calor')) bonus = 1
            if (carta.climas.includes('Chuva')) penalidade = 1
            break
        case 'CALOR':
            if (carta.climas.includes('Calor')) bonus = 2
            if (carta.climas.includes('Chuva')) penalidade = 1
            break
        case 'CHUVA_FORA_DE_EPOCA':
            if (carta.tipo === 'Vegetação' && carta.marcadores.includes('Frutífera')) bonus = 2
            break
    }
    return Math.max(-pontosBase, bonus - penalidade)
}

function campoEstaAfetado(carta: Carta, posicao: number, estado: EstadoJogoSolo): boolean {
    const eventosComCampos = ['SECA_FORTE', 'TEMPO_SECO', 'TEMPORAL', 'CHEIA', 'CALOR_ESCALDANTE', 'PRIMEIRAS_CHUVAS', 'CHUVA_FORA_DE_EPOCA', 'VENTO_FORTE', 'CALOR']
    if (!eventosComCampos.includes(estado.eventoClimaticoAtual)) return false
    return carta.tipo === 'Vegetação'
        ? estado.camposVegetacaoAfetados?.includes(posicao) ?? false
        : estado.camposAnimaisAfetados?.includes(posicao) ?? false
}

function bonusClimaticoDaCarta(campo: CartaEmCampo | undefined, estado: EstadoJogoSolo): number {
    if (!campo || !campoEstaAfetado(campo.carta, campo.posicao, estado)) return 0
    return calcularBonusDoClima(campo.carta, estado.eventoClimaticoAtual, campo.pontosBase)
}

function climaFavoreceCarta(carta: Carta, evento: string): boolean {
    if (calcularBonusDoClima(carta, evento) > 0) return true

    if (evento === 'TEMPORAL' && carta.tipo === 'Vegetação' && carta.climas.includes('Chuva')) return true

    return evento === 'TEMPO_SECO' && Boolean(regrasPredacao[carta.id])
}

function obterMarcadoresAtivos(campo: CartaEmCampo, estado: EstadoJogoSolo): MarcadorCarta[] {
    const { carta } = campo
    const marcadores: MarcadorCarta[] = []
    const bonusClimatico = campoEstaAfetado(carta, campo.posicao, estado)
        ? calcularBonusDoClima(carta, estado.eventoClimaticoAtual) : 0
    const nomeEvento = nomesEventos[estado.eventoClimaticoAtual] ?? estado.eventoClimaticoAtual

    if (bonusClimatico !== 0) {
        const positivo = bonusClimatico > 0
        marcadores.push({
            chave: `clima-${estado.eventoClimaticoAtual}`,
            simbolo: positivo ? '↑' : '↓',
            texto: `${positivo ? '+' : '−'}${Math.abs(bonusClimatico)} pts · ${nomeEvento}`,
            tipo: positivo ? 'positivo' : 'negativo',
            descricao: `${positivo ? 'Ganha' : 'Perde'} ${Math.abs(bonusClimatico)} ${Math.abs(bonusClimatico) === 1 ? 'ponto' : 'pontos'} durante ${nomeEvento}.`,
        })
    }

    const vegetacao = estado.vegetacaoEmCampo
    const animais = estado.animaisEmCampo
    const id = carta.id
    const parceirosFrutiferos = carta.marcadores.includes('Consumidor de frutos')
        ? vegetacao.filter((planta) => planta.carta.marcadores.includes('Frutífera') &&
            planta.carta.habitats.some((habitat) => carta.habitats.includes(habitat)))
        : []
    const paresFrutiferosAfetados = parceirosFrutiferos.filter((planta) =>
        estado.camposVegetacaoAfetados?.includes(planta.posicao) &&
        estado.camposAnimaisAfetados?.includes(campo.posicao)).length
    const consumidoresAfetados = carta.marcadores.includes('Frutífera')
        ? animais.filter((animal) => animal.carta.marcadores.includes('Consumidor de frutos') &&
            animal.carta.habitats.some((habitat) => carta.habitats.includes(habitat)) &&
            estado.camposVegetacaoAfetados?.includes(campo.posicao) &&
            estado.camposAnimaisAfetados?.includes(animal.posicao)).length
        : 0
    const bonusFrutifero = carta.marcadores.includes('Consumidor de frutos')
        ? parceirosFrutiferos.length + paresFrutiferosAfetados
        : consumidoresAfetados
    if (bonusFrutifero > 0) {
        marcadores.push({
            chave: 'frutifera', simbolo: '✦', texto: `+${bonusFrutifero} pts · Frutífera`,
            tipo: 'positivo',
            descricao: carta.marcadores.includes('Consumidor de frutos')
                ? `Recebe +1 ponto por cada planta Frutífera com habitat compartilhado${paresFrutiferosAfetados ? ` e +1 ponto adicional por cada combinação em espaços afetados pelo clima (${paresFrutiferosAfetados})` : ''}.`
                : `Concede +1 ponto a cada consumidor de frutos em habitat compartilhado quando os dois espaços da combinação são afetados pelo clima (${consumidoresAfetados}).`,
        })
    }
    const grupoHabitat = carta.habitatPrincipal ? [...vegetacao, ...animais].filter((item) => item.carta.habitatPrincipal === carta.habitatPrincipal).length : 0
    const efeitoHabitat = efeitoHabitatAtivo(grupoHabitat, carta.habitatPrincipal)
    if (efeitoHabitat) {
        marcadores.push({
            chave: 'sinergia-habitat', simbolo: '⚡',
            texto: efeitoHabitat.texto,
            tipo: 'energia',
            descricao: efeitoHabitat.descricao,
            energiaPorTurno: efeitoHabitat.energiaPorTurno,
            energiaCompartilhada: true,
        })
    }
    let energiaPorRodada = 0
    let origemEnergia = ''

    const comboMarmeleiroJurema = comboEnergiaMarmeleiroJuremaAtivo(vegetacao.map((item) => item.idCarta))
    if (comboMarmeleiroJurema && ['marmeleiro-preto', 'jurema-preta'].includes(id)) {
        energiaPorRodada += 1
        origemEnergia = 'Combo Marmeleiro-preto + Jurema-preta'
    } else if (vegetacao.length === 2 && vegetacao.some((item) => item.idCarta === id)) {
        const [plantaA, plantaB] = vegetacao
        const ids = [plantaA.idCarta, plantaB.idCarta]
        const comboForte = ids.includes('pereiro') && ids.includes('faveleira')
        if (comboForte) {
            energiaPorRodada += 2
            origemEnergia = 'Combo forte de vegetação'
        }
    }

    if (energiaPorRodada > 0) {
        marcadores.push({
            chave: 'energia-por-rodada',
            simbolo: '⚡',
            texto: `+${energiaPorRodada} energia/rodada`,
            tipo: 'energia',
            descricao: `${origemEnergia} concede ${energiaPorRodada} de energia no início de cada rodada enquanto o efeito estiver ativo.`,
            energiaPorTurno: energiaPorRodada,
            energiaCompartilhada: origemEnergia.includes('Combo'),
        })
    }

    if (estado.eventoClimaticoAtual === 'TEMPO_SECO' && regrasPredacao[id] &&
        estado.camposAnimaisAfetados?.includes(campo.posicao)) {
        marcadores.push({
            chave: 'ponto-ao-predar-tempo-seco',
            simbolo: '✦',
            texto: '+2 pontos no fechamento',
            tipo: 'positivo',
            descricao: 'Se este predador permanecer no campo afetado, concede +2 pontos à pontuação geral no fechamento do bloco.',
        })
    }

    if (id === 'cascavel') {
        marcadores.push({
            chave: 'pontos-da-cascavel',
            simbolo: '✦',
            texto: '+1 ponto por predação',
            tipo: 'positivo',
            descricao: 'A Cascavel recebe 1 ponto imediatamente a cada predação.',
        })
    }

    if (id === 'mao-pelada' || id === 'urubu-rei') {
        marcadores.push({
            chave: `energia-aproveitador-${id}`,
            simbolo: '⚡',
            texto: '+1 energia por predação',
            tipo: 'energia',
            descricao: `${carta.nome} concede 1 energia ao jogador quando qualquer predador se alimenta. Os bônus dos dois aproveitadores acumulam.`,
        })
    }

    if (id === 'morcego-beija-flor' && vegetacao.some((planta) => planta.idCarta === 'mandacaru')) {
        marcadores.push({
            chave: 'combo-mandacaru-morcego',
            simbolo: '✦',
            texto: '+1 ponto · Mandacaru',
            tipo: 'positivo',
            descricao: 'Morcego-beija-flor e Mandacaru recebem +1 ponto cada por este combo.',
        })
    }

    return marcadores
}

function posicionarDetalhesCarta(elemento: HTMLElement) {
    const carta = elemento.getBoundingClientRect()
    const detalhes = elemento.querySelector<HTMLElement>('.detalhes-carta')
    const largura = detalhes?.getBoundingClientRect().width ?? 280
    const margem = 12
    const distancia = 10
    const espacoDireita = window.innerWidth - carta.right - distancia - margem
    const espacoEsquerda = carta.left - distancia - margem
    const abreEsquerda = espacoDireita < largura && (espacoEsquerda >= largura || espacoEsquerda > espacoDireita)
    const desejado = abreEsquerda ? carta.left - distancia - largura : carta.right + distancia
    const esquerda = Math.max(margem, Math.min(desejado, window.innerWidth - largura - margem))

    elemento.classList.toggle('detalhes-lado-esquerdo', abreEsquerda)
    elemento.style.setProperty('--detalhes-x', `${esquerda - carta.left}px`)
}

export function CartaVisual({
    carta,
    pontos,
    somenteLeitura = false,
    pontosBase,
    bonusPontos = 0,
    detalhamentoPontuacao,
    custo,
    quantidadeDeCopias,
    marcadoresAtivos = [],
    climaFavoravel = false,
    nomeClimaAtual,
    mostrarEspacoMarcadores = false,
    selecionada = false,
    aoIniciarArraste,
    aoFinalizarArraste,
    aoSelecionarCampo,
    aoAdicionarCopiaCampo,
    adicionarCopiaIndisponivel = false,
    aoSelecionar,
    aoRemoverCampo,
    remocaoIndisponivel,
    removendo = false,
    acaoIndisponivel = false,
}: PropriedadesCartaVisual) {
    const [imagemIndisponivel, setImagemIndisponivel] = useState(false)
    const [usarImagemNova, setUsarImagemNova] = useState(false)
    const [usarImagemGuache, setUsarImagemGuache] = useState(true)
    const raridadeConservacao = raridadeConservacaoCarta(carta.id)
    const alimentacaoFrutos = descricaoAlimentacaoFrutos(carta)
    const bonusDaCarta = cartasQueRevelamCartaAoBaixar.has(carta.id)
        ? { tipo: 'compra', titulo: 'Carta grátis' }
        : cartaHabilitaColocacaoBonus(carta.id)
            ? { tipo: 'colocacao', titulo: '+1 ação no turno' }
            : null
    const temMarcadoresAtivos = climaFavoravel || marcadoresAtivos.length > 0
    const energiaPropriaPorTurno = marcadoresAtivos.reduce((total, marcador) => total + (marcador.energiaCompartilhada ? 0 : marcador.energiaPorTurno ?? 0), 0)
    const energiaCompartilhadaPorTurno = marcadoresAtivos.reduce((total, marcador) => total + (marcador.energiaCompartilhada ? marcador.energiaPorTurno ?? 0 : 0), 0)
    const resumoEnergia = energiaRodapeCarta(energiaPropriaPorTurno, energiaCompartilhadaPorTurno)
    const conteudo = (
        <>
            <span className="moldura-botanica" aria-hidden="true" />
            <span className={`carta-marcadores ${mostrarEspacoMarcadores || !temMarcadoresAtivos ? 'carta-marcadores-vazio' : ''}`} aria-label="Efeitos ativos desta carta">
                {!mostrarEspacoMarcadores && climaFavoravel && (
                    <span
                        className="indicador-clima-favoravel"
                        title={`Favorecida pelo clima atual: ${nomeClimaAtual ?? 'clima ativo'}`}
                        aria-label={`Favorecida pelo clima atual: ${nomeClimaAtual ?? 'clima ativo'}`}
                    >
                        ✦
                    </span>
                )}
                {!mostrarEspacoMarcadores && marcadoresAtivos.map((marcador) => (
                    <span
                        className={`marcador-ativo marcador-${marcador.tipo}`}
                        key={marcador.chave}
                        title={marcador.descricao}
                    >
                        <b aria-hidden="true">{marcador.simbolo}</b> {marcador.texto}
                    </span>
                ))}
            </span>
            <span className={`carta-ilustracao ${carta.tipo === 'Vegetação' ? 'ilustracao-vegetacao' : 'ilustracao-animal'}`} aria-hidden="true">
                {!imagemIndisponivel ? (
                    <img
                        src={usarImagemGuache ? `/cartas/guache-otimizada/${carta.id}.webp` : usarImagemNova ? `/cartas/novas/${carta.id}.webp` : `/cartas/${carta.id}.jpg`}
                        alt=""
                        decoding="async"
                        onError={() => {
                            if (usarImagemGuache) setUsarImagemGuache(false)
                            else if (!usarImagemNova) setUsarImagemNova(true)
                            else setImagemIndisponivel(true)
                        }}
                    />
                ) : (
                    <span className="ilustracao-legenda">Arte indisponível</span>
                )}
            </span>
            <span className="carta-rodape-nome"><span className="nome-destaque-carta">{carta.nome}</span></span>
            <IndicadoresCarta
                habitat={carta.habitatPrincipal}
                energia={mostrarEspacoMarcadores ? resumoEnergia.texto : custo ?? carta.custo}
                pontos={pontos}
                descricaoPontos={pontosBase !== undefined
                    ? `${pontosBase} pontos base ${bonusPontos >= 0 ? '+' : '−'} ${Math.abs(bonusPontos)} de bônus; total atual: ${pontos}`
                    : `${pontos} pontos`}
            />
            {quantidadeDeCopias !== undefined && quantidadeDeCopias > 1 && (
                <span className="etiqueta-copias">{quantidadeDeCopias} cópias fundidas</span>
            )}
        </>
    )

    return (
        <div
            className={`carta-com-detalhes ${somenteLeitura ? 'carta-exibicao' : aoSelecionar ? 'carta-na-mao' : 'carta-no-campo'}`}
            tabIndex={somenteLeitura ? 0 : undefined}
            aria-label={somenteLeitura ? `Detalhes de ${carta.nome}` : undefined}
            onPointerEnter={(evento) => {
                posicionarDetalhesCarta(evento.currentTarget)
            }}
            onFocus={(evento) => {
                posicionarDetalhesCarta(evento.currentTarget)
            }}
        >
            {aoSelecionar ? (
                <button
                    type="button"
                    className={`carta-visual ${carta.tipo === 'Vegetação' ? 'carta-vegetacao' : 'carta-animal'} ${classeSeloHabitat(carta.habitatPrincipal)} ${raridadeConservacao ? 'carta-rara-conservacao' : ''} ${regrasPredacao[carta.id] ? 'carta-predadora' : ''} ${selecionada ? 'carta-selecionada' : ''} ${climaFavoravel ? 'carta-clima-favoravel' : ''} ${temMarcadoresAtivos ? 'com-marcadores-ativos' : ''}`}
                    aria-pressed={selecionada}
                    aria-label={`${carta.nome}, ${custo} de energia, ${pontos} pontos. Passe o mouse sobre a carta para ver detalhes.`}
                    disabled={acaoIndisponivel}
                    draggable={!!aoIniciarArraste}
                    onDragStart={aoIniciarArraste}
                    onDragEnd={aoFinalizarArraste}
                    onClick={aoSelecionar}
                >
                    {conteudo}
                </button>
            ) : aoSelecionarCampo ? (
                <button
                    type="button"
                    className={`carta-visual ${carta.tipo === 'Vegetação' ? 'carta-vegetacao' : 'carta-animal'} ${classeSeloHabitat(carta.habitatPrincipal)} ${raridadeConservacao ? 'carta-rara-conservacao' : ''} ${regrasPredacao[carta.id] ? 'carta-predadora' : ''} ${selecionada ? 'carta-selecionada' : ''} ${temMarcadoresAtivos ? 'com-marcadores-ativos' : ''}`}
                    aria-pressed={selecionada}
                    aria-label={`${carta.nome}. Clique para selecionar e mudar de posição.`}
                    disabled={acaoIndisponivel}
                    draggable={!!aoIniciarArraste}
                    onDragStart={aoIniciarArraste}
                    onDragEnd={aoFinalizarArraste}
                    onClick={aoSelecionarCampo}
                >
                    {conteudo}
                </button>
            ) : (
                <article className={`carta-visual ${carta.tipo === 'Vegetação' ? 'carta-vegetacao' : 'carta-animal'} ${classeSeloHabitat(carta.habitatPrincipal)} ${raridadeConservacao ? 'carta-rara-conservacao' : ''} ${regrasPredacao[carta.id] ? 'carta-predadora' : ''} ${temMarcadoresAtivos ? 'com-marcadores-ativos' : ''}`}>
                    {conteudo}
                </article>
            )}
            {aoRemoverCampo && (
                <button
                    className="botao-remover-campo"
                    type="button"
                    onClick={aoRemoverCampo}
                    disabled={removendo || (remocaoIndisponivel ?? acaoIndisponivel)}
                    title="Remover carta do ecossistema"
                    aria-label="Remover carta do ecossistema"
                >
                    {removendo ? '…' : <svg className="icone-remover-carta" viewBox="0 0 20 20" aria-hidden="true"><path d="M5 5l10 10M15 5 5 15" /></svg>}
                </button>
            )}
            {aoAdicionarCopiaCampo && (
                <button className="botao-adicionar-copia-campo" type="button" onClick={aoAdicionarCopiaCampo} disabled={adicionarCopiaIndisponivel ?? acaoIndisponivel} aria-label="Adicionar uma cópia desta carta ao ecossistema" title="Adicionar uma cópia desta carta">
                    +
                </button>
            )}

            <div className="detalhes-carta" role="tooltip">
                <strong>{carta.nome}</strong>
                <span className="detalhes-tipo">{carta.tipo} • {carta.biomaNatural}</span>
                {carta.marcadores.length > 0 && <span><b>Marcadores:</b> {carta.marcadores.join(' · ')}</span>}
                {regrasPredacao[carta.id] && <span className="detalhes-predador"><b>Predador</b> · {regrasPredacao[carta.id].resumo}</span>}
                {custo !== undefined && <span><b>Custo:</b> {custo} energia</span>}
                <span><b>Pontuação:</b> {pontos} {pontos === 1 ? 'ponto' : 'pontos'}</span>
                {detalhamentoPontuacao ? <div className="detalhes-conta-pontos">
                    <b>Como esta carta chegou a {detalhamentoPontuacao.total} {detalhamentoPontuacao.total === 1 ? 'ponto' : 'pontos'}</b>
                    {detalhamentoPontuacao.parcelas.map((parcela, indice) => <span className="detalhes-conta-linha" key={`${parcela.descricao}-${indice}`}>
                        <span>{parcela.descricao}</span>
                        <b>{indice === 0 ? parcela.pontos : parcela.pontos > 0 ? `+${parcela.pontos}` : parcela.pontos}</b>
                    </span>)}
                    {detalhamentoPontuacao.bonusHabitat > 0 && <small>O bônus do grupo entra no placar ao fechar o bloco.</small>}
                </div> : pontosBase !== undefined && <span><b>Base:</b> {pontosBase} · <b>Bônus acumulado:</b> {bonusPontos > 0 ? '+' : ''}{bonusPontos}</span>}
                {marcadoresAtivos.filter(marcador => !detalhamentoPontuacao ||
                    (marcador.chave !== 'frutifera' && !marcador.chave.startsWith('clima-')))
                    .map((marcador) => <span key={`detalhe-${marcador.chave}`}><b>Efeito ativo:</b> {marcador.descricao}</span>)}
                {carta.tamanhoMedioCm > 0 && <span><b>Tamanho médio:</b> {carta.tamanhoMedioCm} cm</span>}
                <span><b>Habitat principal:</b> {carta.habitatPrincipal || 'Não informado'}{carta.habitats.length > 1 ? ` · Outros: ${carta.habitats.slice(1).join(' • ')}` : ''}</span>
                <span><b>Clima:</b> {carta.climas.join(' • ') || 'Não informado'}</span>
                {bonusDaCarta && <span className={`detalhes-bonus-carta detalhes-bonus-${bonusDaCarta.tipo}`}>
                    <b>{bonusDaCarta.titulo}</b> · {bonusDaCarta.tipo === 'colocacao' ? DESCRICAO_ACAO_EXTRA : carta.efeito}
                </span>}
                {alimentacaoFrutos && <span className="detalhes-bonus-carta detalhes-bonus-frutos"><b>Alimentação por frutos</b> · {alimentacaoFrutos}</span>}
                {!bonusDaCarta && !regrasPredacao[carta.id] && (!alimentacaoFrutos || carta.efeito) && <span className="detalhes-efeito"><b>Efeito:</b> {carta.efeito || 'Sem efeito especial registrado.'}</span>}
            </div>
        </div>
    )
}

function CartaEmJogo({ cartaEmCampo, posicaoCampo, estado, aoRemover, removendo, acaoIndisponivel, remocaoIndisponivel, aoSelecionar, aoIniciarArraste, aoFinalizarArraste, selecionada, aoAdicionarCopia, adicionarCopiaIndisponivel, faixasBonus, efeitoColocacao, aguardandoAvisos, predacaoAtiva, aoTerminarPredacao }: {
    cartaEmCampo: CartaEmCampo
    posicaoCampo: number
    estado: EstadoJogoSolo
    aoRemover: () => void
    removendo: boolean
    acaoIndisponivel: boolean
    remocaoIndisponivel: boolean
    aoSelecionar: () => void
    aoIniciarArraste: (evento: DragEvent<HTMLButtonElement>) => void
    aoFinalizarArraste: () => void
    selecionada: boolean
    aoAdicionarCopia?: () => void
    adicionarCopiaIndisponivel?: boolean
    faixasBonus?: FaixaTemporaria[]
    efeitoColocacao?: EfeitoColocacao | null
    aguardandoAvisos: boolean
    predacaoAtiva?: boolean
    aoTerminarPredacao?: () => void
}) {
    const encaixando = efeitoColocacao?.carta === cartaEmCampo.idCarta
    const emCombo = efeitoColocacao?.ligadas.includes(cartaEmCampo.idCarta)
    return (
        <div data-posicao-campo={posicaoCampo} data-tipo-campo={cartaEmCampo.carta.tipo} data-ocupado="true" data-id-carta-campo={cartaEmCampo.idCarta} className={`slot-carta-com-bonus ${selecionada ? 'slot-carta-selecionada' : ''} ${campoEstaAfetado(cartaEmCampo.carta, cartaEmCampo.posicao, estado) ? 'slot-clima-afetado' : 'slot-clima-normal'} ${predacaoAtiva ? 'slot-em-predacao' : ''} ${encaixando ? 'slot-encaixando' : ''} ${efeitoColocacao?.comVoo ? 'slot-apos-voo' : ''}`} aria-label={campoEstaAfetado(cartaEmCampo.carta, cartaEmCampo.posicao, estado) ? 'Campo afetado pelo evento climático atual' : undefined}>
        <CartaVisual
            carta={cartaEmCampo.carta}
            pontos={cartaEmCampo.pontosBase + cartaEmCampo.bonusPontos + bonusHabitatPorCarta(estado, cartaEmCampo.carta.habitatPrincipal)}
            pontosBase={cartaEmCampo.pontosBase}
            bonusPontos={cartaEmCampo.bonusPontos + bonusHabitatPorCarta(estado, cartaEmCampo.carta.habitatPrincipal)}
            detalhamentoPontuacao={detalharPontuacaoCarta(cartaEmCampo, estado,
                bonusClimaticoDaCarta(cartaEmCampo, estado),
                nomesEventos[estado.eventoClimaticoAtual] ?? estado.eventoClimaticoAtual)}
            quantidadeDeCopias={cartaEmCampo.idsDasCopias.length}
            marcadoresAtivos={obterMarcadoresAtivos(cartaEmCampo, estado)}
            mostrarEspacoMarcadores
            aoSelecionarCampo={aoSelecionar}
            aoIniciarArraste={aoIniciarArraste}
            aoFinalizarArraste={aoFinalizarArraste}
            aoAdicionarCopiaCampo={aoAdicionarCopia}
            adicionarCopiaIndisponivel={adicionarCopiaIndisponivel}
            selecionada={selecionada}
            aoRemoverCampo={aoRemover}
            remocaoIndisponivel={remocaoIndisponivel}
            removendo={removendo}
            acaoIndisponivel={acaoIndisponivel}
        />
        {predacaoAtiva && <ReacaoPredacao idPredador={cartaEmCampo.idCarta} aoTerminar={aoTerminarPredacao} />}
        {encaixando && !aguardandoAvisos && <ReacaoHabitat key={`habitat-${efeitoColocacao?.tentativa}`} habitat={cartaEmCampo.carta.habitatPrincipal} />}
        {emCombo && !aguardandoAvisos && <span key={`combo-${efeitoColocacao?.tentativa}`} className="pulso-combo-colocacao" aria-hidden="true" />}
        {!predacaoAtiva && !!faixasBonus?.length && <div className="faixas-bonus-carta" role="status">
            {faixasBonus.map((faixa) => (
                <div className={`faixa-bonus-carta faixa-bonus-${faixa.tipo}`} key={faixa.chave}>
                    {faixa.tipo === 'energia' && <IconeEnergia />}
                    <span><strong>{faixa.ganho}</strong><small>{faixa.origem}</small></span>
                </div>
            ))}
        </div>}
        </div>
    )
}

export default function TelaJogoSolo({
    nomeLocalHistoria = 'Centro de Pesquisa',
    estado,
    aoVoltar,
    aoVoltarAoCentroPesquisa,
    aoAtualizarEstado,
    configuracaoHistoria,
    imagemFundoHistoria,
}: PropriedadesTelaJogoSolo) {
    useAnteciparCartas([...(estado.cartasOfertaHabitat ?? []), ...estado.baralhoRestante.slice(0, 4)].map(c => c.carta.id))
    const [idCartaSelecionada, setIdCartaSelecionada] = useState<string | null>(null)
    const [idCartaCampoSelecionada, setIdCartaCampoSelecionada] = useState<string | null>(null)
    const [cartasParaTroca, setCartasParaTroca] = useState<string[]>([])
    const [modoTrocaManual, setModoTrocaManual] = useState(false)
    const [cartasTrocaManual, setCartasTrocaManual] = useState<string[]>([])
    const [baixandoCarta, setBaixandoCarta] = useState(false)
    const [descartandoCarta, setDescartandoCarta] = useState(false)
    const [comprandoCarta, setComprandoCarta] = useState(false)
    const [alimentando, setAlimentando] = useState(false)
    const [removendoCarta, setRemovendoCarta] = useState(false)
    const [resolvendoTroca, setResolvendoTroca] = useState(false)
    const [resolvendoEscolhaHabitat, setResolvendoEscolhaHabitat] = useState(false)
    const [trocandoCartasManual, setTrocandoCartasManual] = useState(false)
    const [movendoCarta, setMovendoCarta] = useState(false)
    const [encerrandoTurno, setEncerrandoTurno] = useState(false)
    const [erroJogo, setErroJogo] = useState('')
    const [avisoEnergiaCampo, setAvisoEnergiaCampo] = useState<{ tipo: 'Vegetação' | 'Animal'; posicao: number; custo: number } | null>(null)
    const [escolhendoObjetivo, setEscolhendoObjetivo] = useState(false)
    const [erroObjetivo, setErroObjetivo] = useState('')
    const [contendoIncendio, setContendoIncendio] = useState(false)
    const [avisoDeTurno, setAvisoDeTurno] = useState<DadosAvisoDeTurno | null>(null)
    const [registroCarta, setRegistroCarta] = useState<RegistroCartaRecebida | null>(null)
    const [avisoColocacaoBonus, setAvisoColocacaoBonus] = useState<string[] | null>(() =>
        estado.habitatsColocacaoBonus?.length ? [...estado.habitatsColocacaoBonus] : null
    )
    const [faixasPorCarta, setFaixasPorCarta] = useState<Record<string, FaixaTemporaria[]>>({})
    const [faixasAguardando, setFaixasAguardando] = useState<Record<string, FaixaBonus[]>>({})
    const [efeitoColocacao, setEfeitoColocacao] = useState<EfeitoColocacao | null>(null)
    const fimPredacaoRef = useRef<(() => void) | null>(null)
    const [predadorEmEfeito, setPredadorEmEfeito] = useState<string | null>(null)
    useEffect(() => { prepararArtesHabitat() }, [])
    useEffect(() => {
        prepararArtesPredacao([
            ...estado.mao.map(copia => copia.carta.id),
            ...estado.animaisEmCampo.map(copia => copia.idCarta),
        ])
    }, [estado.mao, estado.animaisEmCampo])
    const fecharNovoClimaAutomaticamente = useRef(false)
    const [trocaManualUsadaNesteTurno, setTrocaManualUsadaNesteTurno] = useState<string | null>(null)
    const chaveTurno = `${estado.blocoAtual}:${estado.turnoNoBloco}`
    const cartasDisponiveisCompra = estado.baralhoRestante.length + estado.descarte.length
    const trocaManualJaUsada = estado.trocaManualUsadaNoTurno === true || trocaManualUsadaNesteTurno === chaveTurno
    const [avisoNovoClima, setAvisoNovoClima] = useState<string | null>(() =>
        estado.blocoAtual === 1 && estado.turnoNoBloco === 1 && !estado.acaoPrincipalRealizada
            ? estado.eventoClimaticoAtual
            : null
    )
    const janelaObjetivos = useRef<HTMLDialogElement>(null)
    const janelaClima = useRef<HTMLDialogElement>(null)
    const avisoDeTurnoVisivel = !contendoIncendio && !avisoNovoClima && !estado.jogoConcluido
        ? avisoDeTurno
        : null
    const origemArrasteRef = useRef<HTMLElement | null>(null)
    const retanguloOrigemArrasteRef = useRef<DOMRect | null>(null)
    const escolhaDeHabitatAberta = Boolean(estado.habitatEscolhaPendente) && (estado.cartasOfertaHabitat?.length ?? 0) > 0
    const aguardandoAvisosDaColocacao = Boolean(registroCarta || avisoColocacaoBonus || escolhaDeHabitatAberta)

    useEffect(() => {
        if (!efeitoColocacao || aguardandoAvisosDaColocacao) return
        // Mantém os efeitos montados até terminar a última ondulação, incluindo o voo.
        const temporizador = window.setTimeout(() => setEfeitoColocacao(null), 3800)
        return () => window.clearTimeout(temporizador)
    }, [efeitoColocacao, aguardandoAvisosDaColocacao])

    useEffect(() => {
        if (!avisoEnergiaCampo) return
        const temporizador = window.setTimeout(() => setAvisoEnergiaCampo(null), 3200)
        return () => window.clearTimeout(temporizador)
    }, [avisoEnergiaCampo])

    useEffect(() => {
        if (!registroCarta || estado.habitatEscolhaPendente) return
        const fecharComEscape = (evento: KeyboardEvent) => {
            if (evento.key === 'Escape') setRegistroCarta(null)
        }
        window.addEventListener('keydown', fecharComEscape)
        return () => window.removeEventListener('keydown', fecharComEscape)
    }, [registroCarta, estado.habitatEscolhaPendente])

    useEffect(() => {
        if (!avisoColocacaoBonus || estado.habitatEscolhaPendente) return
        const fecharComEscape = (evento: KeyboardEvent) => {
            if (evento.key === 'Escape') setAvisoColocacaoBonus(null)
        }
        window.addEventListener('keydown', fecharComEscape)
        return () => window.removeEventListener('keydown', fecharComEscape)
    }, [avisoColocacaoBonus, estado.habitatEscolhaPendente])

    useEffect(() => {
        const proximaExpiracao = Math.min(...Object.values(faixasPorCarta).flat().map((faixa) => faixa.expiraEm))
        if (!Number.isFinite(proximaExpiracao)) return
        const temporizador = window.setTimeout(() => {
            const agora = Date.now()
            setFaixasPorCarta((atuais) => Object.fromEntries(Object.entries(atuais)
                .map(([id, faixas]) => [id, faixas.filter((faixa) => faixa.expiraEm > agora)])
                .filter(([, faixas]) => faixas.length)))
        }, Math.max(0, proximaExpiracao - Date.now()))
        return () => window.clearTimeout(temporizador)
    }, [faixasPorCarta])

    useEffect(() => {
        if (registroCarta || avisoNovoClima || estado.habitatEscolhaPendente || !Object.keys(faixasAguardando).length) return
        const expiraEm = Date.now() + DURACAO_AVISO_PARTIDA
        setFaixasPorCarta((atuais) => {
            const proximas = { ...atuais }
            for (const [id, ganhos] of Object.entries(faixasAguardando)) {
                const outras = (atuais[id] ?? []).filter((faixa) => !ganhos.some((ganho) => ganho.chave === faixa.chave))
                proximas[id] = [...outras, ...ganhos.map((ganho) => ({ ...ganho, expiraEm }))]
            }
            return proximas
        })
        setFaixasAguardando({})
    }, [avisoNovoClima, estado.habitatEscolhaPendente, faixasAguardando, registroCarta])

    useEffect(() => {
        if (!avisoNovoClima || !fecharNovoClimaAutomaticamente.current) return
        const temporizador = window.setTimeout(() => setAvisoNovoClima(null), DURACAO_AVISO_PARTIDA)
        return () => window.clearTimeout(temporizador)
    }, [avisoNovoClima])

    useEffect(() => {
        if (!avisoDeTurnoVisivel) return
        const temporizador = window.setTimeout(() => setAvisoDeTurno(null), DURACAO_AVISO_PARTIDA)
        return () => window.clearTimeout(temporizador)
    }, [avisoDeTurnoVisivel])

    const trocaPendente = estado.cartasTrocaClimaticaPendente > 0
    const desafiosSolo = configuracaoHistoria ? null : estado.desafiosSolo
    const ofertaObjetivos = desafiosSolo?.oferta ?? []
    const limiteTurnosBlocoSolo = limiteDoBlocoSolo(estado)
    const servidorSoloDesatualizado = !configuracaoHistoria && limiteTurnosBlocoSolo === null
    const acoesDoTurnoBloqueadas = estado.acaoPrincipalRealizada
    const podeMoverCarta = !acoesDoTurnoBloqueadas
    const energiaExtraPorRodada = fontesEnergiaPorTurno(estado).reduce((total, fonte) => total + fonte.valor, 0)
    const progressoObjetivos = configuracaoHistoria ? progressoMissaoHistoria(configuracaoHistoria, estado) : null
    const turnoAtual = progressoObjetivos?.turnos ?? estado.turnoNoBloco
    const limiteTurnosVisivel = configuracaoHistoria?.limiteTurnos ?? limiteTurnosBlocoSolo
    const pontuacaoFinalVisivel = configuracaoHistoria ? pontuacaoAtual(estado) : estado.pontuacaoGeral
    const nivelSolo = classificarPontuacaoSolo(pontuacaoFinalVisivel)
    const cartasFinaisSolo = [...estado.vegetacaoEmCampo, ...estado.animaisEmCampo]
    const contagemHabitatsSolo = cartasFinaisSolo.reduce<Record<string, number>>((contagens, entrada) => {
        const habitat = entrada.carta.habitatPrincipal ?? 'Sem habitat'
        contagens[habitat] = (contagens[habitat] ?? 0) + 1
        return contagens
    }, {})
    const habitatMaisUsadoSolo = Object.entries(contagemHabitatsSolo).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'pt-BR'))[0]
    const cartaMaisValiosaSolo = [...cartasFinaisSolo].sort((a, b) => (b.pontosBase + b.bonusPontos) - (a.pontosBase + a.bonusPontos) || a.carta.nome.localeCompare(b.carta.nome, 'pt-BR'))[0]
    const predacoesSolo = estado.animaisEmCampo.reduce((total, entrada) => total + entrada.alimentacoes, 0)
    const desafiosConcluidosSolo = desafiosSolo?.resultados.filter(resultado => resultado.cumprido).length ?? 0
    const saldoDesafiosSolo = desafiosSolo?.resultados.reduce((total, resultado) => total + resultado.ajuste, 0) ?? 0
    const nivelEcossistema = pontuacaoFinalVisivel >= 80
        ? 'Difícil'
        : pontuacaoFinalVisivel >= 50
            ? 'Médio'
            : pontuacaoFinalVisivel >= 30
                ? 'Fácil'
                : 'Abaixo do objetivo fácil'
    const cartaSelecionada = estado.mao.find(
        (copia) => copia.idDaCopia === idCartaSelecionada
    )
    const habitatsColocacaoBonus = estado.habitatsColocacaoBonus ?? []
    const colocacaoBonusPendente = habitatsColocacaoBonus.length > 0
    const predadoresValidos = cartaSelecionada?.carta.tipo === 'Animal'
        ? estado.animaisEmCampo.filter((predador) => regrasPredacao[predador.idCarta]?.presas.includes(cartaSelecionada.carta.id))
        : []

    function selecionarCarta(idDaCopia: string) {
        setAvisoEnergiaCampo(null)
        if (trocaPendente) {
            flushSync(() => {
                setCartasParaTroca((selecionadas) => {
                    if (selecionadas.includes(idDaCopia)) {
                        return selecionadas.filter((id) => id !== idDaCopia)
                    }
                    return selecionadas.length < 2
                        ? [...selecionadas, idDaCopia]
                        : selecionadas
                })
            })
            return
        }
        if (modoTrocaManual) {
            setIdCartaCampoSelecionada(null)
            flushSync(() => {
                setCartasTrocaManual((selecionadas) => selecionadas.includes(idDaCopia)
                    ? selecionadas.filter((id) => id !== idDaCopia)
                    : selecionadas.length < 2 ? [...selecionadas, idDaCopia] : selecionadas)
            })
            return
        }
        setIdCartaCampoSelecionada(null)
        setIdCartaSelecionada((atual) => atual === idDaCopia ? null : idDaCopia)
    }

    function selecionarCartaCampo(idCarta: string) {
        if (trocaPendente || modoTrocaManual || !podeMoverCarta || estado.jogoConcluido) return
        setIdCartaSelecionada(null)
        setIdCartaCampoSelecionada((atual) => atual === idCarta ? null : idCarta)
    }

    function iniciarArrasteCarta(evento: DragEvent<HTMLButtonElement>, origem: 'mao' | 'campo', id: string, tipo: string) {
        if ((acoesDoTurnoBloqueadas && (origem === 'campo' || !colocacaoBonusPendente)) || estado.jogoConcluido || trocaPendente || modoTrocaManual) {
            evento.preventDefault()
            return
        }
        const conteudo = JSON.stringify({ origem, id, tipo })
        evento.dataTransfer.setData('application/x-biosdeck-carta', conteudo)
        evento.dataTransfer.setData('text/plain', conteudo)
        evento.dataTransfer.effectAllowed = 'move'
        const elementoCarta = evento.currentTarget.closest<HTMLElement>('.carta-com-detalhes')
        if (elementoCarta) {
            origemArrasteRef.current = elementoCarta
            retanguloOrigemArrasteRef.current = elementoCarta.getBoundingClientRect()
            elementoCarta.classList.add('carta-em-arraste')
            const previa = elementoCarta.cloneNode(true) as HTMLElement
            const retangulo = retanguloOrigemArrasteRef.current
            previa.style.position = 'fixed'
            previa.style.left = '-10000px'
            previa.style.top = '0'
            previa.style.width = `${retangulo.width}px`
            previa.style.height = `${retangulo.height}px`
            previa.style.pointerEvents = 'none'
            previa.style.opacity = '1'
            previa.classList.remove('carta-em-arraste')
            document.body.appendChild(previa)
            evento.dataTransfer.setDragImage(previa, Math.min(retangulo.width / 2, 90), Math.min(retangulo.height / 3, 90))
            window.setTimeout(() => previa.remove(), 1200)
        }
    }

    function finalizarArrasteCarta() {
        origemArrasteRef.current?.classList.remove('carta-em-arraste')
    }

    function animarCartaAteDestino(destino: HTMLElement) {
        const origem = origemArrasteRef.current
        const retanguloOrigem = retanguloOrigemArrasteRef.current
        origem?.classList.remove('carta-em-arraste')
        origemArrasteRef.current = null
        retanguloOrigemArrasteRef.current = null
        if (!origem || !retanguloOrigem || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false

        const retanguloDestino = destino.getBoundingClientRect()
        const clone = origem.cloneNode(true) as HTMLElement
        clone.classList.remove('carta-em-arraste')
        Object.assign(clone.style, {
            position: 'fixed', left: `${retanguloOrigem.left}px`, top: `${retanguloOrigem.top}px`,
            width: `${retanguloOrigem.width}px`, height: `${retanguloOrigem.height}px`, margin: '0',
            zIndex: '10000', pointerEvents: 'none', transformOrigin: 'top left', opacity: '1',
        })
        document.body.appendChild(clone)
        const deslocamentoX = retanguloDestino.left - retanguloOrigem.left
        const deslocamentoY = retanguloDestino.top - retanguloOrigem.top
        const escala = Math.min(retanguloDestino.width / retanguloOrigem.width, retanguloDestino.height / retanguloOrigem.height, 1)
        if (typeof clone.animate === 'function') {
            const animacao = clone.animate([
                { transform: 'translate(0, 0) scale(1)', opacity: 1, filter: 'drop-shadow(0 10px 16px rgba(25, 38, 27, .28))' },
                { transform: `translate(${deslocamentoX}px, ${deslocamentoY}px) scale(${escala})`, opacity: .96, filter: 'drop-shadow(0 2px 5px rgba(25, 38, 27, .14))' },
            ], { duration: 420, easing: 'cubic-bezier(.2,.75,.2,1)', fill: 'forwards' })
            animacao.onfinish = () => clone.remove()
            animacao.oncancel = () => clone.remove()
            return true
        } else {
            clone.remove()
            return false
        }
    }

    async function soltarCartaNoCampo(tipoCampo: 'Vegetação' | 'Animal', evento: DragEvent<HTMLDivElement>) {
        evento.preventDefault()
        const alvo = (evento.target as HTMLElement).closest<HTMLElement>('[data-posicao-campo]')
        const posicao = Number(alvo?.dataset.posicaoCampo)
        if (!alvo || !Number.isInteger(posicao) || !alvo.dataset.tipoCampo || estado.jogoConcluido || trocaPendente) return

        try {
            const conteudo = evento.dataTransfer.getData('application/x-biosdeck-carta') || evento.dataTransfer.getData('text/plain')
            const arraste = JSON.parse(conteudo) as { origem?: string; id?: string; tipo?: string }
            if (!arraste.id || arraste.tipo !== tipoCampo || alvo.dataset.tipoCampo !== tipoCampo) {
                setErroJogo('Solte a carta em um espaço da mesma categoria.')
                return
            }
            if (arraste.origem === 'mao') {
                if (estado.acaoPrincipalRealizada && !colocacaoBonusPendente) return
                if (alvo.dataset.ocupado === 'true') {
                    setErroJogo('Para baixar uma carta da mão, solte-a em um espaço vazio.')
                    return
                }
                await baixarCarta(posicao, arraste.id)
            } else if (arraste.origem === 'campo') {
                if (!podeMoverCarta) return
                if (alvo.dataset.idCartaCampo === arraste.id) return
                await moverCarta(posicao, arraste.id, alvo)
            }
        } catch {
            setErroJogo('Não foi possível concluir esse movimento. Confira a energia e as posições disponíveis.')
        }
    }

    async function baixarCarta(posicao: number, idCartaArrastada = idCartaSelecionada) {
        if (!idCartaArrastada || estado.jogoConcluido || trocaPendente) return
        const selecionada = estado.mao.find((copia) => copia.idDaCopia === idCartaArrastada)
        if (!selecionada) return
        const habBonus = estado.habitatsColocacaoBonus ?? []
        const bonusAtivo = habBonus.length > 0
        if (estado.acaoPrincipalRealizada && !bonusAtivo) return
        const custo = custoColocacaoCarta(selecionada.carta.custo, bonusAtivo)
        if (estado.energia < custo) {
            setErroJogo('')
            setAvisoEnergiaCampo({ tipo: selecionada.carta.tipo, posicao, custo })
            return
        }
        setAvisoEnergiaCampo(null)
        setErroJogo('')
        setBaixandoCarta(true)
        const vooDaMao = capturarVooDaMao(document, idCartaArrastada, selecionada.carta.tipo, posicao)
        try {
            const novoEstado = await baixarCartaApi(estado.idPartida, idCartaArrastada, posicao)
            if (!configuracaoHistoria && selecionada.carta.tipo === 'Animal' && raridadeConservacaoCarta(selecionada.carta.id)) {
                registrarAnimalRaroColocado(estado.idPartida)
            }
            origemArrasteRef.current?.classList.remove('carta-em-arraste')
            origemArrasteRef.current = null
            retanguloOrigemArrasteRef.current = null
            if (vooDaMao) await executarVooDaMao(vooDaMao)
            // O voo já terminou: o encaixe e o habitat começam após a chegada.
            const comVoo = false
            aoAtualizarEstado(novoEstado)
            const cartaRecebida = cartasQueRevelamCartaAoBaixar.has(selecionada.carta.id)
                ? novoEstado.mao.find((copia) => !estado.mao.some((anterior) => anterior.idDaCopia === copia.idDaCopia))?.carta
                : undefined
            if (cartaRecebida) setRegistroCarta({ carta: cartaRecebida, origem: selecionada.carta.nome })

            const avisos = avisosAposJogada(estado, novoEstado,
                nomesEventos[estado.eventoClimaticoAtual] ?? 'Clima atual', bonusClimaticoDaCarta)
            const campoAtual = [...novoEstado.vegetacaoEmCampo, ...novoEstado.animaisEmCampo]
            const cartaColocada = campoAtual.find((carta) => carta.idsDasCopias.includes(idCartaArrastada))
            if (cartaColocada) {
                const habitat = cartaColocada.carta.habitatPrincipal
                const ganhouPontosDeHabitat = bonusHabitatPorCarta(novoEstado, habitat) > bonusHabitatPorCarta(estado, habitat)
                const beneficiadas = campoAtual.filter((carta) =>
                    (ganhouPontosDeHabitat && carta.carta.habitatPrincipal === habitat)
                    || avisos[carta.idCarta]?.some((faixa) => faixa.chave !== 'clima'))
                setEfeitoColocacao({
                    tentativa: idCartaArrastada,
                    carta: cartaColocada.idCarta,
                    ligadas: beneficiadas.length ? [...new Set([cartaColocada.idCarta, ...beneficiadas.map((carta) => carta.idCarta)])] : [],
                    comVoo,
                })
            }
            if (cartaHabilitaColocacaoBonus(selecionada.carta.id)) {
                setAvisoColocacaoBonus([selecionada.carta.nome])
                setTrocaManualUsadaNesteTurno(null)
                ;(avisos[selecionada.carta.id] ??= []).push({
                    chave: 'colocacao', tipo: 'colocacao', ganho: '+1 ação', origem: selecionada.carta.nome,
                })
            }
            setFaixasAguardando(avisos)
            setIdCartaSelecionada(null)
            setIdCartaCampoSelecionada(null)
        } catch {
            setErroJogo('Não foi possível baixar a carta. Confira a energia e os espaços disponíveis.')
        } finally {
            setBaixandoCarta(false)
        }
    }

    async function moverCarta(posicao: number, idCartaMover = idCartaCampoSelecionada, elementoDestino?: HTMLElement) {
        if (!podeMoverCarta || !idCartaMover || estado.jogoConcluido || trocaPendente || movendoCarta) return
        setErroJogo('')
        setMovendoCarta(true)
        try {
            const novoEstado = await moverCartaCampoApi(estado.idPartida, idCartaMover, posicao)
            if (elementoDestino) animarCartaAteDestino(elementoDestino)
            aoAtualizarEstado(novoEstado)
            setFaixasAguardando(avisosAposJogada(estado, novoEstado,
                nomesEventos[estado.eventoClimaticoAtual] ?? 'Clima atual', bonusClimaticoDaCarta))
            setIdCartaCampoSelecionada(null)
        } catch {
            setErroJogo('Não foi possível mudar a posição da carta.')
        } finally {
            setMovendoCarta(false)
        }
    }

    async function executarTrocaManual() {
        if (acoesDoTurnoBloqueadas) return
        const acao = acaoTrocaManual(modoTrocaManual, cartasTrocaManual.length)
        if (acao === 'iniciar') {
            if (estado.jogoConcluido || trocaPendente || trocaManualJaUsada || estado.mao.length < 2) return
            setIdCartaSelecionada(null)
            setIdCartaCampoSelecionada(null)
            setCartasTrocaManual([])
            setModoTrocaManual(true)
            return
        }
        if (acao === 'cancelar') {
            setModoTrocaManual(false)
            setCartasTrocaManual([])
            return
        }
        setErroJogo('')
        setTrocandoCartasManual(true)
        try {
            aoAtualizarEstado(await trocarCartasApi(estado.idPartida, cartasTrocaManual))
            setTrocaManualUsadaNesteTurno(chaveTurno)
            setModoTrocaManual(false)
            setCartasTrocaManual([])
            setIdCartaSelecionada(null)
        } catch {
            setErroJogo('Não foi possível trocar as cartas. Confira a mão e a pilha de compra.')
        } finally {
            setTrocandoCartasManual(false)
        }
    }

    async function descartarCarta() {
        if (!idCartaSelecionada || estado.acaoPrincipalRealizada || estado.jogoConcluido || trocaPendente) return
        setErroJogo('')
        setDescartandoCarta(true)
        try {
            const novoEstado = await descartarCartaApi(estado.idPartida, idCartaSelecionada)
            aoAtualizarEstado(novoEstado)
            setIdCartaSelecionada(null)
        } catch {
            setErroJogo('Não foi possível descartar essa carta.')
        } finally {
            setDescartandoCarta(false)
        }
    }

    async function comprarCarta() {
        if (acoesDoTurnoBloqueadas || estado.jogoConcluido || trocaPendente) return
        setErroJogo('')
        setComprandoCarta(true)
        try {
            const novoEstado = await comprarCartaApi(estado.idPartida)
            aoAtualizarEstado(novoEstado)
        } catch {
            setErroJogo('Não foi possível comprar. Confira energia, limite da mão e pilha de compra.')
        } finally {
            setComprandoCarta(false)
        }
    }

    async function escolherCartaDoHabitat(idDaCopia: string) {
        if (resolvendoEscolhaHabitat) return
        setErroJogo('')
        setResolvendoEscolhaHabitat(true)
        try {
            aoAtualizarEstado(await escolherCartaHabitatApi(estado.idPartida, idDaCopia))
        } catch {
            setErroJogo('Não foi possível concluir a escolha. Selecione uma das cartas reveladas.')
        } finally {
            setResolvendoEscolhaHabitat(false)
        }
    }

    async function removerCartaDoCampo(idCarta: string) {
        if (acoesDoTurnoBloqueadas || estado.jogoConcluido || trocaPendente || removendoCarta) return
        setErroJogo('')
        setRemovendoCarta(true)
        try {
            const novoEstado = await removerCartaCampoApi(estado.idPartida, idCarta)
            aoAtualizarEstado(novoEstado)
            setIdCartaSelecionada(null)
            setIdCartaCampoSelecionada(null)
        } catch {
            setErroJogo('Não foi possível remover essa carta do ecossistema.')
        } finally {
            setRemovendoCarta(false)
        }
    }

    async function alimentarPredador(idPredador: string) {
        if (!idCartaSelecionada || estado.acaoPrincipalRealizada || estado.jogoConcluido || trocaPendente) return
        setErroJogo('')
        setAlimentando(true)
        try {
            const novoEstado = await alimentarPredadorApi(
                estado.idPartida, idPredador, idCartaSelecionada
            )
            aoAtualizarEstado(novoEstado)
            const antes = estado.animaisEmCampo.find((carta) => carta.idCarta === idPredador)
            const depois = novoEstado.animaisEmCampo.find((carta) => carta.idCarta === idPredador)
            const pontos = (depois?.bonusPontos ?? 0) - (antes?.bonusPontos ?? 0)
            const energia = novoEstado.energia - estado.energia
            const ganhos: FaixaBonus[] = []
            if (pontos > 0) ganhos.push({ chave: 'predacao-pontos', tipo: 'pontos', ganho: ganhoDePontos(pontos), origem: 'Predação' })
            if (energia > 0) ganhos.push({ chave: 'predacao-energia', tipo: 'energia', ganho: `+${energia} energia`, origem: 'Predação' })
            setIdCartaSelecionada(null)
            await apresentarPredacaoAntesDoBonus(idPredador, setPredadorEmEfeito, () => {
                if (ganhos.length) setFaixasAguardando({ [idPredador]: ganhos })
            }, ms => new Promise<void>(resolve => {
                const terminar = () => {
                    window.clearTimeout(limite)
                    fimPredacaoRef.current = null
                    resolve()
                }
                const limite = window.setTimeout(terminar, ms + 750)
                fimPredacaoRef.current = terminar
            }),
            window.matchMedia('(prefers-reduced-motion: reduce)').matches)
        } catch {
            setErroJogo('Não foi possível realizar essa alimentação.')
        } finally {
            setAlimentando(false)
        }
    }

    async function resolverTroca(idsDasCopias: string[]) {
        setErroJogo('')
        setResolvendoTroca(true)
        try {
            const novoEstado = await resolverTrocaClimaticaApi(estado.idPartida, idsDasCopias)
            aoAtualizarEstado(novoEstado)
            setCartasParaTroca([])
            setIdCartaSelecionada(null)
        } catch {
            setErroJogo('Não foi possível concluir a troca climática.')
        } finally {
            setResolvendoTroca(false)
        }
    }

    const incendio = estado.progressoSerra
    const idMissaoAtiva = configuracaoHistoria?.idMissao
    const eMissaoDeIncendio = missaoTemIncendio(idMissaoAtiva)
    const incendioAtivo = eMissaoDeIncendio && !!incendio && incendio.faseIncendio !== 'INATIVO'
    const cacadaAtiva = idMissaoAtiva === 'missao-14' && incendio?.faseIncendio === 'AVISO'
    const carcaraNoEcossistema = estado.animaisEmCampo.find(carta => carta.idCarta === 'carcara')
    const custoIncendio = idMissaoAtiva === 'missao-14'
        ? Math.max(1, 5 - (carcaraNoEcossistema?.alimentacoes ?? 0))
        : incendio?.faseIncendio === 'FOGO' ? 5 + 2 * (incendio.focos.length - 1) : 5

    function campoComIncendio(conteudo: ReactNode, campo: number) {
        if (!eMissaoDeIncendio) return conteudo
        const marcacao = marcacaoCampoDeIncendio(incendio, campo, contendoIncendio)
        if (!marcacao) return conteudo
        const emChamas = marcacao === 'chamas'
        return <div className={`campo-incendio ${emChamas ? 'campo-em-chamas' : 'campo-em-alerta'}`}>
            {conteudo}
            <span className={`selo-campo-incendio ${emChamas ? 'selo-incendio-ativo' : 'selo-incendio-alerta'}`}>
                <img src={emChamas ? '/icones/incendio-icone-chama.svg' : '/icones/incendio-icone-aviso.svg'} alt="" />
                {emChamas ? 'Em chamas' : 'Risco de fogo'}
            </span>
            {emChamas && <>
                <img className="moldura-incandescente" src="/icones/incendio-moldura-incandescente.svg" alt="" />
                <img className="labaredas-do-campo" src="/icones/incendio-chamas-animadas.svg" alt="" />
            </>}
        </div>
    }

    async function conterIncendio() {
        if (acoesDoTurnoBloqueadas || (!incendioAtivo && !cacadaAtiva) || contendoIncendio || encerrandoTurno || estado.energia < custoIncendio || (cacadaAtiva && !carcaraNoEcossistema)) return
        setContendoIncendio(true)
        setErroJogo('')
        try {
            aoAtualizarEstado(await conterIncendioApi(estado.idPartida))
            setAvisoDeTurno(null)
        } catch {
            setErroJogo('Não foi possível concluir a ação do evento.')
        } finally {
            setContendoIncendio(false)
        }
    }

    async function escolherObjetivo(id: string) {
        if (escolhendoObjetivo) return
        setErroObjetivo('')
        setEscolhendoObjetivo(true)
        try {
            aoAtualizarEstado(await escolherObjetivoSoloApi(estado.idPartida, id))
        } catch {
            setErroObjetivo('Não foi possível escolher o objetivo. Tente novamente.')
        } finally {
            setEscolhendoObjetivo(false)
        }
    }

    async function passarTurno() {
        if (estado.jogoConcluido || servidorSoloDesatualizado || ofertaObjetivos.length || trocaPendente || modoTrocaManual || contendoIncendio || encerrandoTurno) return
        setErroJogo('')
        setEncerrandoTurno(true)
        try {
            const novoEstado = await encerrarTurnoApi(estado.idPartida)
            if (((!configuracaoHistoria && novoEstado.blocoAtual > estado.blocoAtual) || (configuracaoHistoria && novoEstado.eventoClimaticoAtual !== estado.eventoClimaticoAtual)) && !novoEstado.jogoConcluido && !novoEstado.progressoSerra?.falhou) {
                fecharNovoClimaAutomaticamente.current = true
                setAvisoNovoClima(novoEstado.eventoClimaticoAtual)
            }
            setAvisoDeTurno(configuracaoHistoria
                ? avisoDoEventoAposTurno(idMissaoAtiva, estado, novoEstado, configuracaoHistoria.limiteTurnos)
                : avisoDoBlocoSoloAposTurno(estado, novoEstado))
            aoAtualizarEstado(novoEstado)
            setIdCartaSelecionada(null)
            setIdCartaCampoSelecionada(null)
        } catch {
            setErroJogo('Não foi possível encerrar o turno.')
        } finally {
            setEncerrandoTurno(false)
        }
    }

    return (
        <main className="mesa-jogo" inert={(!!registroCarta || !!avisoColocacaoBonus) && !estado.habitatEscolhaPendente} onClick={(evento) => {
            if (trocaPendente || modoTrocaManual) return
            const alvo = evento.target
            if (alvo instanceof Element && alvo.closest('.carta-com-detalhes')) return
            setIdCartaSelecionada(null)
            setIdCartaCampoSelecionada(null)
        }}>
            <div key={estado.eventoClimaticoAtual} className={`paisagem-fundo clima-fundo-transicao evento-climatico-${temaDoEvento(estado.eventoClimaticoAtual)}`} aria-hidden="true">
                <img
                    src={visuaisClimaticos[estado.eventoClimaticoAtual]?.imagem ?? imagemFundoHistoria ?? '/caatinga-entardecer-otimizado.webp'}
                    style={{ objectPosition: visuaisClimaticos[estado.eventoClimaticoAtual]?.posicao ?? 'center' }}
                    alt=""
                />
            </div>
            <div className="caderno-jogo">
                {servidorSoloDesatualizado && <p className="mensagem-erro" role="alert">
                    O servidor do modo solo está desatualizado. Reinicie o backend e abra uma nova partida para jogar os blocos de 10 turnos.
                </p>}
                {erroJogo && <p className="mensagem-erro" role="alert">{erroJogo}</p>}
                {trocaPendente && (
                    <section className="aviso-troca" aria-live="polite">
                        <div>
                            <strong>Chuva Fora de Época</strong>
                            <p>Escolha duas cartas da mão para trocar por duas novas grátis, ou continue sem trocar.</p>
                            <span>{cartasParaTroca.length} de 2 cartas selecionadas</span>
                        </div>
                        <div className="acoes-troca">
                            <button
                                className="botao botao-ambar"
                                type="button"
                                onClick={() => resolverTroca(cartasParaTroca)}
                                disabled={cartasParaTroca.length !== 2 || resolvendoTroca}
                            >
                                {resolvendoTroca ? 'Trocando…' : 'Trocar por duas cartas'}
                            </button>
                            <button className="botao botao-papel" type="button" onClick={() => resolverTroca([])} disabled={resolvendoTroca}>
                                Seguir sem troca
                            </button>
                        </div>
                    </section>
                )}
                {colocacaoBonusPendente && !trocaPendente && <p className="aviso-colocacao-bonus" role="status" aria-live="polite">
                    +1 ação disponível: baixe uma carta de qualquer habitat pelo custo normal ou faça outra ação. A troca 2 por 1 também está liberada novamente.
                </p>}

                <div className="area-principal">
                    <div className="acoes-superiores-solo">
                        <button className="botao botao-voltar botao-voltar-mao" type="button" onClick={aoVoltar}>Voltar à preparação</button>
                    </div>
                    <section className="tabuleiro-ecossistema" aria-label="Ecossistema em construção">
                        <div className="zonas-ecossistema">
                            <section className="zona-cartas zona-vegetacao" aria-label={`Vegetação: ${estado.vegetacaoEmCampo.length} de 2 campos ocupados`}>
                                <div className="rotulo-zona rotulo-vegetacao" aria-hidden="true">
                                    <img className="simbolo-titulo-zona" src="/icones/nicho-vegetacao.svg" alt="" />
                                    <span>Vegetação</span>
                                    <small>{estado.vegetacaoEmCampo.length}/2</small>
                                </div>
                                <div className="fileira-campo" onDragOver={(evento) => evento.preventDefault()} onDrop={(evento) => void soltarCartaNoCampo('Vegetação', evento)}>
                                    {Array.from({ length: 2 }, (_, posicao) => {
                                        const renderizar = () => {
                                        const cartas = estado.vegetacaoEmCampo
                                        const carta = cartas.find((item, indice) => item.posicao >= 0 ? item.posicao === posicao : indice === posicao)
                                        if (carta) return <CartaEmJogo key={carta.idCarta} faixasBonus={faixasPorCarta[carta.idCarta]} efeitoColocacao={efeitoColocacao} predacaoAtiva={predadorEmEfeito === carta.idCarta} aoTerminarPredacao={() => fimPredacaoRef.current?.()} aguardandoAvisos={aguardandoAvisosDaColocacao} cartaEmCampo={carta} posicaoCampo={posicao} estado={estado} aoRemover={() => removerCartaDoCampo(carta.idCarta)} removendo={removendoCarta} acaoIndisponivel={!podeMoverCarta || estado.jogoConcluido || trocaPendente || modoTrocaManual || movendoCarta || baixandoCarta || comprandoCarta || trocandoCartasManual} remocaoIndisponivel={acoesDoTurnoBloqueadas || incendioAtivo || estado.jogoConcluido || trocaPendente || modoTrocaManual || movendoCarta || baixandoCarta || comprandoCarta || trocandoCartasManual} aoSelecionar={() => idCartaCampoSelecionada && idCartaCampoSelecionada !== carta.idCarta ? void moverCarta(posicao, idCartaCampoSelecionada) : selecionarCartaCampo(carta.idCarta)} aoIniciarArraste={(evento) => iniciarArrasteCarta(evento, 'campo', carta.idCarta, 'Vegetação')} aoFinalizarArraste={finalizarArrasteCarta} selecionada={idCartaCampoSelecionada === carta.idCarta} aoAdicionarCopia={cartaSelecionada?.carta.tipo === 'Vegetação' && cartaSelecionada.carta.id === carta.idCarta ? () => void baixarCarta(posicao) : undefined} adicionarCopiaIndisponivel={estado.jogoConcluido || trocaPendente || modoTrocaManual || movendoCarta || trocandoCartasManual || (estado.acaoPrincipalRealizada && !colocacaoBonusPendente) || baixandoCarta || comprandoCarta || removendoCarta || alimentando || encerrandoTurno} />
                                        const baixando = cartaSelecionada?.carta.tipo === 'Vegetação'
                                        const movendo = !!idCartaCampoSelecionada && cartas.some((item) => item.idCarta === idCartaCampoSelecionada)
                                        if (baixando || movendo) {
                                            return <button key={`vegetacao-vazio-${posicao}`} data-posicao-campo={posicao} data-tipo-campo="Vegetação" data-ocupado="false" type="button" aria-label={estado.camposVegetacaoAfetados?.includes(posicao) ? 'Campo de vegetação livre, afetado pelo clima' : 'Campo de vegetação livre'} className={`espaco-vazio espaco-vazio-acao ${estado.camposVegetacaoAfetados?.includes(posicao) ? 'slot-clima-afetado' : ''}`} disabled={(!baixando && !podeMoverCarta) || (baixando && estado.acaoPrincipalRealizada && !colocacaoBonusPendente) || estado.jogoConcluido || trocaPendente || movendoCarta || (baixando && (baixandoCarta || comprandoCarta || removendoCarta || alimentando || encerrandoTurno))} onClick={() => baixando ? void baixarCarta(posicao) : void moverCarta(posicao)}>
                                                {movendoCarta || baixandoCarta ? <span aria-hidden="true">…</span> : <img className="simbolo-vazio-campo" src="/icones/nicho-vegetacao.svg" alt="" aria-hidden="true" />}
                                            </button>
                                        }
                                        const climaAfetaCampo = estado.camposVegetacaoAfetados?.includes(posicao)
                                        return <div data-posicao-campo={posicao} data-tipo-campo="Vegetação" data-ocupado="false" className={`espaco-vazio ${climaAfetaCampo ? 'slot-clima-afetado' : ''}`} aria-label={climaAfetaCampo ? 'Campo de vegetação livre, afetado pelo clima' : 'Campo de vegetação livre'} key={`vegetacao-vazio-${posicao}`}><img className="simbolo-vazio-campo" src="/icones/nicho-vegetacao.svg" alt="" aria-hidden="true" /></div>
                                        }
                                        return <div className="campo-slot-conteudo" key={`slot-Vegetação-${posicao}`}>{campoComIncendio(renderizar(), posicao + 0)}{avisoEnergiaCampo?.tipo === 'Vegetação' && avisoEnergiaCampo.posicao === posicao && <span className="aviso-energia-slot" role="alert">Energia insuficiente · precisa de {avisoEnergiaCampo.custo}</span>}</div>
                                    })}
                                </div>
                            </section>

                            <section className="zona-cartas zona-animais" aria-label={`Animais: ${estado.animaisEmCampo.length} de 4 campos ocupados`}>
                                <div className="rotulo-zona rotulo-animais" aria-hidden="true">
                                    <img className="simbolo-titulo-zona" src="/icones/nicho-fauna.svg" alt="" />
                                    <span>Animais</span>
                                    <small>{estado.animaisEmCampo.length}/4</small>
                                </div>
                                <div className="fileira-campo" onDragOver={(evento) => evento.preventDefault()} onDrop={(evento) => void soltarCartaNoCampo('Animal', evento)}>
                                    {Array.from({ length: 4 }, (_, posicao) => {
                                        const renderizar = () => {
                                        const cartas = estado.animaisEmCampo
                                        const carta = cartas.find((item, indice) => item.posicao >= 0 ? item.posicao === posicao : indice === posicao)
                                        if (carta) return <CartaEmJogo key={carta.idCarta} faixasBonus={faixasPorCarta[carta.idCarta]} efeitoColocacao={efeitoColocacao} predacaoAtiva={predadorEmEfeito === carta.idCarta} aoTerminarPredacao={() => fimPredacaoRef.current?.()} aguardandoAvisos={aguardandoAvisosDaColocacao} cartaEmCampo={carta} posicaoCampo={posicao} estado={estado} aoRemover={() => removerCartaDoCampo(carta.idCarta)} removendo={removendoCarta} acaoIndisponivel={!podeMoverCarta || estado.jogoConcluido || trocaPendente || modoTrocaManual || movendoCarta || baixandoCarta || comprandoCarta || trocandoCartasManual} remocaoIndisponivel={acoesDoTurnoBloqueadas || incendioAtivo || estado.jogoConcluido || trocaPendente || modoTrocaManual || movendoCarta || baixandoCarta || comprandoCarta || trocandoCartasManual} aoSelecionar={() => idCartaCampoSelecionada && idCartaCampoSelecionada !== carta.idCarta ? void moverCarta(posicao, idCartaCampoSelecionada) : selecionarCartaCampo(carta.idCarta)} aoIniciarArraste={(evento) => iniciarArrasteCarta(evento, 'campo', carta.idCarta, 'Animal')} aoFinalizarArraste={finalizarArrasteCarta} selecionada={idCartaCampoSelecionada === carta.idCarta} aoAdicionarCopia={cartaSelecionada?.carta.tipo === 'Animal' && cartaSelecionada.carta.id === carta.idCarta ? () => void baixarCarta(posicao) : undefined} adicionarCopiaIndisponivel={estado.jogoConcluido || trocaPendente || modoTrocaManual || movendoCarta || trocandoCartasManual || (estado.acaoPrincipalRealizada && !colocacaoBonusPendente) || baixandoCarta || comprandoCarta || removendoCarta || alimentando || encerrandoTurno} />
                                        const baixando = cartaSelecionada?.carta.tipo === 'Animal'
                                        const movendo = !!idCartaCampoSelecionada && cartas.some((item) => item.idCarta === idCartaCampoSelecionada)
                                        if (baixando || movendo) {
                                            return <button key={`animal-vazio-${posicao}`} data-posicao-campo={posicao} data-tipo-campo="Animal" data-ocupado="false" type="button" aria-label={estado.camposAnimaisAfetados?.includes(posicao) ? 'Campo de animal livre, afetado pelo clima' : 'Campo de animal livre'} className={`espaco-vazio espaco-vazio-acao ${estado.camposAnimaisAfetados?.includes(posicao) ? 'slot-clima-afetado' : ''}`} disabled={(!baixando && !podeMoverCarta) || (baixando && estado.acaoPrincipalRealizada && !colocacaoBonusPendente) || estado.jogoConcluido || trocaPendente || movendoCarta || (baixando && (baixandoCarta || comprandoCarta || removendoCarta || alimentando || encerrandoTurno))} onClick={() => baixando ? void baixarCarta(posicao) : void moverCarta(posicao)}>
                                                {movendoCarta || baixandoCarta ? <span aria-hidden="true">…</span> : <img className="simbolo-vazio-campo" src="/icones/nicho-fauna.svg" alt="" aria-hidden="true" />}
                                            </button>
                                        }
                                        const climaAfetaCampo = estado.camposAnimaisAfetados?.includes(posicao)
                                        return <div data-posicao-campo={posicao} data-tipo-campo="Animal" data-ocupado="false" className={`espaco-vazio ${climaAfetaCampo ? 'slot-clima-afetado' : ''}`} aria-label={climaAfetaCampo ? 'Campo de animal livre, afetado pelo clima' : 'Campo de animal livre'} key={`animal-vazio-${posicao}`}><img className="simbolo-vazio-campo" src="/icones/nicho-fauna.svg" alt="" aria-hidden="true" /></div>
                                        }
                                        return <div className="campo-slot-conteudo" key={`slot-Animal-${posicao}`}>{campoComIncendio(renderizar(), posicao + 2)}{avisoEnergiaCampo?.tipo === 'Animal' && avisoEnergiaCampo.posicao === posicao && <span className="aviso-energia-slot" role="alert">Energia insuficiente · precisa de {avisoEnergiaCampo.custo}</span>}</div>
                                    })}
                                </div>
                            </section>
                        </div>
                    </section>
                </div>

                <section className="area-mao" aria-label="Sua mão de cartas">
                    <div className="cabecalho-mao">
                        <div className="acoes-cabecalho-mao">
                            <div className="indicadores-mao">
                            <div className="resumo-partida-mao">
                                <div className="resumo-turno-mao" aria-label={configuracaoHistoria
                                    ? `Turno ${progressoObjetivos?.turnos} de ${configuracaoHistoria.limiteTurnos}`
                                    : `Bloco ${estado.blocoAtual} de ${BLOCOS_MODO_SOLO}, turno ${estado.turnoNoBloco}${limiteTurnosBlocoSolo === null ? '' : ` de ${limiteTurnosBlocoSolo}`}`}>
                                    {!configuracaoHistoria && <span><small>BLOCO</small><b>{estado.blocoAtual}<i>/{BLOCOS_MODO_SOLO}</i></b></span>}
                                    <span className="indicador-turno-com-progresso">
                                        <small>TURNO</small><b>{turnoAtual}{limiteTurnosVisivel !== null && <i>/{limiteTurnosVisivel}</i>}</b>
                                        {limiteTurnosVisivel !== null && <progress className="barra-progresso-turno-mao" aria-label="Progresso do turno" value={turnoAtual} max={limiteTurnosVisivel} />}
                                    </span>
                                </div>
                            </div>
                            <div className={`evento-climatico clima-na-mao evento-climatico-${temaDoEvento(estado.eventoClimaticoAtual)}`}>
                                <button type="button" className="clima-na-mao-trigger" aria-haspopup="dialog" aria-controls="janela-detalhes-clima" onClick={() => janelaClima.current?.showModal()}>
                                    <span className="clima-na-mao-arte" aria-hidden="true"><img src={visuaisClimaticos[estado.eventoClimaticoAtual]?.imagem} style={{ objectPosition: visuaisClimaticos[estado.eventoClimaticoAtual]?.posicao }} alt="" /></span>
                                    <span className="clima-na-mao-texto"><small>Clima atual</small><b>{nomesEventos[estado.eventoClimaticoAtual] ?? estado.eventoClimaticoAtual}</b></span>
                                    <span className="clima-na-mao-seta" aria-hidden="true">ⓘ</span>
                                </button>
                            </div>
                            <dialog ref={janelaClima} id="janela-detalhes-clima" className={`dialogo-alerta-efeito-campo dialogo-clima-partida evento-climatico-${temaDoEvento(estado.eventoClimaticoAtual)}`} aria-labelledby="titulo-detalhes-clima">
                                <button type="button" className="fechar-alerta-efeito-campo botao-fechar-padronizado" aria-label="Fechar detalhes do clima" onClick={() => janelaClima.current?.close()}>×</button>
                                <span className="sobretitulo-alerta-efeito-campo">CLIMA ATUAL · BLOCO {estado.blocoAtual}</span>
                                <div className="cartaz-climatico">
                                    <figure className="cartaz-climatico-arte">
                                        <img
                                            src={visuaisClimaticos[estado.eventoClimaticoAtual]?.imagem ?? '/caatinga-entardecer-otimizado.webp'}
                                            style={{ objectPosition: visuaisClimaticos[estado.eventoClimaticoAtual]?.posicao ?? 'center' }}
                                            alt={`Paisagem da Caatinga durante ${nomesEventos[estado.eventoClimaticoAtual] ?? estado.eventoClimaticoAtual}`}
                                        />
                                        <figcaption>{nomesEventos[estado.eventoClimaticoAtual] ?? estado.eventoClimaticoAtual}</figcaption>
                                    </figure>
                                    <section className="cartaz-climatico-regra">
                                        <span className="cartaz-climatico-selo">Efeito do clima</span>
                                        <h2 id="titulo-detalhes-clima">O que acontece</h2>
                                        <p>{efeitosEventos[estado.eventoClimaticoAtual] ?? 'Evento climático ativo neste período.'}</p>
                                    </section>
                                </div>
                            </dialog>
                            <div className="resumo-energia-mao" aria-label={`Energia disponível: ${estado.energia} de 12. Bônus de ${energiaExtraPorRodada} por turno${estado.energiaPendente > 0 ? ` e ${estado.energiaPendente} pendente para o próximo turno` : ''}`}>
                                <IconeEnergia className="icone-energia-mao" />
                                <span className="valores-energia-mao"><small>Energia</small><b>{estado.energia}<i>/12</i></b>
                                    <small className="bonus-energia-turno">+{energiaExtraPorRodada} por turno</small>
                                    {estado.energiaPendente > 0 && <small className="energia-pendente-mao">+{estado.energiaPendente} no próximo</small>}
                                </span>
                            </div>
                            <div className="resumo-pontuacao-mao" aria-label={configuracaoHistoria ? `Pontuação geral da missão ${pontuacaoFinalVisivel}` : `Pontuação geral ${estado.pontuacaoGeral}; parcial ${estado.pontuacaoParcial + (estado.jogoConcluido ? 0 : pontosHabitatNoBloco(estado))}`}>
                                {configuracaoHistoria ? <span>✦ Geral <b>{pontuacaoFinalVisivel}</b></span> : <>
                                    <span>✦ Geral <b>{estado.pontuacaoGeral}</b></span>
                                    <span>❧ Parcial <b>{estado.pontuacaoParcial + (estado.jogoConcluido ? 0 : pontosHabitatNoBloco(estado))}</b></span>
                                </>}
                            </div>
                            </div>
                            <div className="botoes-mao" aria-label="Ações da mão">
                            {desafiosSolo && (desafiosSolo.escolhido || desafiosSolo.resultados.length > 0) && (
                                <ProgressoObjetivoSolo desafio={desafiosSolo} limite={limiteTurnosBlocoSolo} />
                            )}
                            {progressoObjetivos && (
                                <div className="objetivos-flutuantes-historia">
                                    <button type="button" aria-haspopup="dialog" aria-controls="janela-objetivos-historia" onClick={() => janelaObjetivos.current?.showModal()}>
                                        Objetivos
                                    </button>
                                </div>
                            )}
                            <button
                                className="botao botao-comprar"
                                type="button"
                                onClick={comprarCarta}
                                disabled={acoesDoTurnoBloqueadas || estado.jogoConcluido || trocaPendente || modoTrocaManual || estado.energia < 1 || estado.mao.length >= 8 || cartasDisponiveisCompra === 0 || comprandoCarta || baixandoCarta || descartandoCarta || removendoCarta || alimentando || encerrandoTurno}
                            >
                                <span className="icone-comprar-carta" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none"><path d="M8 4h10a2 2 0 0 1 2 2v12" /><rect x="4" y="7" width="13" height="14" rx="2" /><path d="M10.5 11v6m-3-3h6" /></svg></span>
                                <span className="texto-comprar-carta"><b>{comprandoCarta ? 'Comprando…' : 'Comprar carta'}</b><small>1 energia</small></span>
                            </button>
                            <button
                                className={`botao botao-trocar-cartas ${modoTrocaManual ? 'troca-manual-ativa' : ''}`}
                                type="button"
                                onClick={() => void executarTrocaManual()}
                                disabled={acoesDoTurnoBloqueadas || trocandoCartasManual || estado.jogoConcluido || trocaPendente || comprandoCarta || baixandoCarta || descartandoCarta || removendoCarta || alimentando || encerrandoTurno || (!modoTrocaManual && (trocaManualJaUsada || estado.mao.length < 2))}
                                aria-label={modoTrocaManual ? cartasTrocaManual.length === 2 ? 'Confirmar troca de duas cartas por uma' : 'Cancelar seleção da troca de cartas' : 'Selecionar duas cartas para trocar por uma nova'}
                                title={modoTrocaManual ? cartasTrocaManual.length === 2 ? 'Trocar as duas cartas selecionadas por uma carta' : 'Cancelar troca' : trocaManualJaUsada ? 'Você já usou a troca 2 por 1 neste turno' : 'Trocar duas cartas da mão por uma nova sem gastar energia; uma vez por turno, renovada por cartas de +1 ação'}
                            >
                                <span aria-hidden="true">⇄</span>
                                <span className="texto-troca-manual"><b>{trocandoCartasManual ? 'Trocando…' : modoTrocaManual ? cartasTrocaManual.length === 2 ? 'Confirmar troca' : 'Cancelar troca' : 'Trocar 2 por 1'}</b></span>
                            </button>
                            {configuracaoHistoria?.idMissao === 'missao-2' && <button type="button" className="botao botao-armazenar-energia" disabled={acoesDoTurnoBloqueadas || contendoIncendio || estado.energia < 4 || (estado.progressoSerra?.armazenamentosEnergia ?? 0) >= 3} onClick={async () => { if (acoesDoTurnoBloqueadas) return; setContendoIncendio(true); setErroJogo(''); try { aoAtualizarEstado(await armazenarEnergiaRenovavelApi(estado.idPartida)) } catch { setErroJogo('Não foi possível armazenar energia. Confira se há 4 energias disponíveis.') } finally { setContendoIncendio(false) }}}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13.2 2.8 5.7 13h5.1l-.5 8.2L18.3 11h-5.2l.1-8.2Z" /></svg><span>Armazenar energia <small>4 energia</small></span></button>}
                            {(incendioAtivo || cacadaAtiva) && <button type="button" className={`botao botao-conter-incendio ${cacadaAtiva ? 'botao-cacada-cobra' : ''}`}
                                onClick={() => void conterIncendio()}
                                disabled={acoesDoTurnoBloqueadas || contendoIncendio || encerrandoTurno || estado.energia < custoIncendio || (cacadaAtiva && !carcaraNoEcossistema)}>
                                {cacadaAtiva ? 'Carcará · caçar serpente' : incendio?.faseIncendio === 'AVISO' ? 'Proteger campo' : 'Conter incêndio'} · {custoIncendio} energia
                            </button>}
                            <button className={`botao botao-passar ${acoesDoTurnoBloqueadas ? 'botao-encerrar-em-destaque' : ''}`} type="button" onClick={passarTurno} disabled={estado.jogoConcluido || servidorSoloDesatualizado || ofertaObjetivos.length > 0 || encerrandoTurno || contendoIncendio || trocaPendente || modoTrocaManual || baixandoCarta || descartandoCarta || comprandoCarta || removendoCarta || alimentando || movendoCarta || trocandoCartasManual || !!estado.habitatEscolhaPendente}>
                                <span className="icone-passar-turno" aria-hidden="true"><span>{encerrandoTurno ? '…' : '➜'}</span></span>
                                <span>{encerrandoTurno ? 'Encerrando…' : estado.acaoPrincipalRealizada ? 'Encerrar turno' : 'Passar turno'}</span>
                            </button>
                            </div>
                        </div>
                    </div>

                    {estado.mao.length === 0 ? (
                        <p className="mao-vazia">Sua mão está vazia. Compre cartas ou passe o turno.</p>
                    ) : (
                        <div className={`navegacao-mao ${modoTrocaManual || trocaPendente ? 'modo-troca-mao' : ''}`}>
                            <div className="fileira-mao">
                            {estado.mao.map((copia) => {
                                const estaSelecionada = trocaPendente
                                    ? cartasParaTroca.includes(copia.idDaCopia)
                                    : modoTrocaManual
                                        ? cartasTrocaManual.includes(copia.idDaCopia)
                                        : idCartaSelecionada === copia.idDaCopia

                                const selecionandoTroca = trocaPendente || modoTrocaManual
                                const ordemTroca = (trocaPendente ? cartasParaTroca : cartasTrocaManual).indexOf(copia.idDaCopia) + 1
                                const quantidadeTroca = trocaPendente ? cartasParaTroca.length : cartasTrocaManual.length
                                return (
                                    <div data-id-copia-mao={copia.idDaCopia} className={`carta-mao-com-acoes ${selecionandoTroca ? estaSelecionada ? 'carta-troca-escolhida' : 'carta-troca-disponivel' : ''}`} key={copia.idDaCopia}>
                                        <CartaVisual
                                            carta={copia.carta}
                                            custo={copia.carta.custo}
                                            pontos={copia.carta.pontosBase}
                                            climaFavoravel={climaFavoreceCarta(copia.carta, estado.eventoClimaticoAtual)}
                                            nomeClimaAtual={nomesEventos[estado.eventoClimaticoAtual] ?? estado.eventoClimaticoAtual}
                                            selecionada={estaSelecionada}
                                            aoIniciarArraste={(evento) => iniciarArrasteCarta(evento, 'mao', copia.idDaCopia, copia.carta.tipo)}
                                            aoFinalizarArraste={finalizarArrasteCarta}
                                            aoSelecionar={() => selecionarCarta(copia.idDaCopia)}
                                        />
                                        {selecionandoTroca && estaSelecionada && <span className="marca-carta-troca" title={`Carta ${ordemTroca} da troca · ${quantidadeTroca} de 2 selecionadas`}>
                                            <span aria-hidden="true">✓</span> Troca · {quantidadeTroca}/2
                                        </span>}
                                        {estaSelecionada && !trocaPendente && !modoTrocaManual && (
                                            <div className="acoes-carta-mao" aria-label={`Ações para ${copia.carta.nome}`}>
                                                <button className="botao botao-descartar" type="button" onClick={descartarCarta} disabled={estado.acaoPrincipalRealizada || estado.jogoConcluido || baixandoCarta || descartandoCarta || comprandoCarta || removendoCarta || alimentando || encerrandoTurno}>
                                                    {descartandoCarta ? 'Descartando…' : '⌫ Descartar · +1 energia no fim do turno'}
                                                </button>
                                                {predadoresValidos.map((predador) => (
                                                    <button className="botao botao-predacao" key={predador.idCarta} type="button" disabled={alimentando || estado.acaoPrincipalRealizada || estado.jogoConcluido} onClick={() => alimentarPredador(predador.idCarta)}>
                                                        {alimentando ? 'Alimentando…' : `Alimentar ${predador.carta.nome}`}
                                                    </button>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                )
                            })}
                            </div>
                        </div>
                    )}

                </section>

                {escolhaDeHabitatAberta && createPortal(
                    <div className="modal-escolha-habitat" role="presentation">
                        <section className="dialogo-escolha-habitat" role="dialog" aria-modal="true" aria-labelledby="titulo-escolha-habitat" aria-describedby="descricao-escolha-habitat">
                            <span className="sobretitulo-escolha-habitat">SINERGIA DE HABITAT</span>
                            <h2 id="titulo-escolha-habitat">Uma nova descoberta</h2>
                            <p id="descricao-escolha-habitat">
                                Você reuniu três cartas de habitat principal <strong>{estado.habitatEscolhaPendente}</strong>.
                                Escolha uma das cartas reveladas para acrescentar à sua mão. As outras voltarão ao monte, que será embaralhado.
                            </p>
                            <div className="opcoes-escolha-habitat" aria-label="Escolha uma carta">
                                {estado.cartasOfertaHabitat!.map((copia) => (
                                    <div className="opcao-escolha-habitat" key={copia.idDaCopia}>
                                        <CartaVisual
                                            carta={copia.carta}
                                            custo={copia.carta.custo}
                                            pontos={copia.carta.pontosBase}
                                            aoSelecionar={() => void escolherCartaDoHabitat(copia.idDaCopia)}
                                            acaoIndisponivel={resolvendoEscolhaHabitat}
                                        />
                                    </div>
                                ))}
                            </div>
                            <p className="nota-escolha-habitat" aria-live="polite">
                                {resolvendoEscolhaHabitat ? 'Adicionando a carta à mão…' : 'Esta escolha acontece uma vez por habitat durante a partida.'}
                            </p>
                        </section>
                    </div>,
                    document.body,
                )}

                {progressoObjetivos && configuracaoHistoria && (
                    <dialog ref={janelaObjetivos} id="janela-objetivos-historia" className="dialogo-alerta-efeito-campo dialogo-objetivos-historia" aria-labelledby="titulo-objetivos-historia">
                        <button className="fechar-alerta-efeito-campo botao-fechar-padronizado" type="button" aria-label="Fechar objetivos" onClick={() => janelaObjetivos.current?.close()}>×</button>
                        <span className="sobretitulo-alerta-efeito-campo">Registro de campo</span>
                        <h2 id="titulo-objetivos-historia">Objetivos da missão</h2>
                        <p className="turno-objetivos-historia">Turno {progressoObjetivos.turnos} de {configuracaoHistoria.limiteTurnos}</p>
                        {configuracaoHistoria.idMissao === 'missao-5' && <p>Complete a rota A ou a rota B.</p>}
                        <ul className="lista-objetivos-historia">
                            {progressoObjetivos.objetivos.map((objetivo) => objetivo.tipo === 'nota' ? (
                                <li className="nota-objetivos-historia" key={objetivo.texto}>{objetivo.texto}</li>
                            ) : objetivo.tipo === 'condicao' ? (
                                <li className="item-objetivo-historia" key={objetivo.rotulo}>
                                    <strong>{objetivo.rotulo}</strong>
                                    <span className={`status-objetivo-historia ${objetivo.concluida ? 'objetivo-concluido' : ''}`}>
                                        <span aria-hidden="true">{objetivo.concluida ? '✓' : '○'}</span> {objetivo.concluida ? 'Concluído' : 'Pendente'}
                                    </span>
                                </li>
                            ) : (
                                <li className="item-objetivo-historia objetivo-com-barra" key={objetivo.rotulo}>
                                    <strong>{objetivo.rotulo}</strong>
                                    <span>{objetivo.atual}/{objetivo.total}{objetivo.unidade && ` ${objetivo.unidade}`}</span>
                                    <progress className="barra-objetivo-historia" aria-label={objetivo.rotulo} aria-valuetext={`${objetivo.atual} de ${objetivo.total}`} value={Math.min(objetivo.total, Math.max(0, objetivo.atual))} max={objetivo.total} />
                                </li>
                            ))}
                        </ul>
                        <button className="botao-continuar-alerta-efeito" type="button" onClick={() => janelaObjetivos.current?.close()}>Continuar partida</button>
                    </dialog>
                )}

                {avisoColocacaoBonus && !estado.habitatEscolhaPendente && createPortal(
                    <div className="modal-alerta-efeito-campo">
                        <section className="dialogo-alerta-efeito-campo aviso-colocacao-bonus-dialogo"
                            role="dialog" aria-modal="true" aria-labelledby="titulo-colocacao-bonus">
                            <button className="fechar-alerta-efeito-campo botao-fechar-padronizado" type="button" aria-label="Fechar aviso de colocação bônus"
                                onClick={() => setAvisoColocacaoBonus(null)}>×</button>
                            <span className="sobretitulo-alerta-efeito-campo">Bônus de carta</span>
                            <h2 id="titulo-colocacao-bonus">Você ganhou +1 ação neste turno</h2>
                            <p><strong>{avisoColocacaoBonus.join(', ')}</strong> devolveu sua ação principal. Você pode baixar uma carta de qualquer habitat ou realizar outra ação neste turno.</p>
                            <p>As cartas pagam apenas o custo normal de energia. Você também ganhou mais uma <strong>troca 2 por 1</strong>, mesmo que já tenha trocado neste turno. O bônus expira ao encerrar o turno.</p>
                            <button className="botao-continuar-alerta-efeito" type="button" autoFocus
                                onClick={() => setAvisoColocacaoBonus(null)}>Entendi</button>
                        </section>
                    </div>,
                    document.body,
                )}
                {registroCarta && !avisoColocacaoBonus && !estado.habitatEscolhaPendente && createPortal(
                    <div className="modal-alerta-efeito-campo">
                        <section className="dialogo-alerta-efeito-campo registro-carta-gratis" role="dialog" aria-modal="true" aria-labelledby="titulo-alerta-efeito-campo">
                            <button className="fechar-alerta-efeito-campo botao-fechar-padronizado" type="button" aria-label="Fechar aviso" onClick={() => setRegistroCarta(null)}>×</button>
                            <span className="sobretitulo-alerta-efeito-campo">Registro de campo</span>
                            <div className="corpo-registro-carta">
                                <div className="carta-recebida-alerta">
                                    <img className="arte-carta-recebida" src={`/cartas/guache-otimizada/${registroCarta.carta.id}.webp`} alt={`Ilustração de ${registroCarta.carta.nome}`} />
                                </div>
                                <div>
                                    <h2 id="titulo-alerta-efeito-campo">Nova carta recebida</h2>
                                    <p><strong>{registroCarta.origem}</strong> liberou <strong>{registroCarta.carta.nome}</strong>, uma carta grátis do topo do baralho.</p>
                                </div>
                            </div>
                            <button className="botao-continuar-alerta-efeito" type="button" autoFocus onClick={() => setRegistroCarta(null)}>Continuar</button>
                        </section>
                    </div>,
                    document.body,
                )}

                {avisoDeTurnoVisivel && createPortal(
                    <AvisoDeTurno
                        aviso={avisoDeTurnoVisivel}
                        imagem={configuracaoHistoria ? imagemFundoHistoria : visuaisClimaticos[estado.eventoClimaticoAtual]?.imagem}
                    />,
                    document.body,
                )}
                {estado.jogoConcluido && (configuracaoHistoria ? (
                    <section className="fim-de-jogo">
                        <span className="sobretitulo">FIM DA PARTIDA</span>
                        <h2>Ecossistema concluído</h2>
                        <p>Pontuação final: <strong>{pontuacaoFinalVisivel}</strong></p>
                        <p className="nivel-ecossistema-final">Nível alcançado: <strong>{nivelEcossistema}</strong></p>
                        <p className="faixas-objetivo-final">Fácil: 30 · Médio: 50 · Difícil: 80 pontos</p>
                        <button type="button" className="botao-retorno-fim-jogo" onClick={aoVoltarAoCentroPesquisa}>{nomeLocalHistoria === 'Centro de Pesquisa' || nomeLocalHistoria === 'Centro de Pesquisa da Caatinga' ? 'Voltar ao Centro de Pesquisa' : `Voltar a ${nomeLocalHistoria}`}</button>
                    </section>
                ) : (
                    <section className="fim-de-jogo fim-de-jogo-solo diario-campo diario-campo-solo" role="dialog" aria-modal="true" aria-labelledby="titulo-resultado-solo">
                        <header className="diario-placa-titulo"><b>Diário de Campo</b><span><i aria-hidden="true" /> EXPEDIÇÃO NA CAATINGA <i aria-hidden="true" /></span></header>
                        <div className="diario-paginas">
                            <section className="diario-pagina diario-pagina-esquerda" aria-label="Resultado e pontuação solo">
                                <header className="diario-vitoria-cabecalho">
                                    <span>REGISTRO DE CAMPO · MODO SOLO</span>
                                    <h2 id="titulo-resultado-solo">Ecossistema concluído</h2>
                                    <img className="diario-sublinhado" src="/duelo/diario-sublinhado-vitoria.png" alt="" />
                                    <p>Confira o resultado e os destaques da sua expedição pela Caatinga.</p>
                                    <img className="diario-esboco-arvore" src="/duelo/diario-esboco-arvore.png" alt="" />
                                </header>
                                <div className="diario-placar diario-placar-solo">
                                    <h3><img src="/duelo/diario-faixa-pontuacao.png" alt="" /><img className="diario-placar-icone" src="/duelo/icone-ramo-composicao.png" alt="" /><span>Pontuação final</span></h3>
                                    <div className="diario-pontuacao-solo">
                                        <div><span>Pontuação final</span><strong>{pontuacaoFinalVisivel}</strong><small>pontos</small></div>
                                        <div><span>Nível alcançado</span><strong>{nivelSolo?.nome ?? 'Aprendiz de Campo'}</strong></div>
                                    </div>
                                    <div className="diario-progresso-solo" aria-hidden="true"><i style={{ width: `${Math.min(100, pontuacaoFinalVisivel)}%` }} /></div>
                                    <dl className="diario-desafios-solo">
                                        <div><dt>Blocos concluídos</dt><dd>{estado.blocoAtual} de 3</dd></div>
                                        {desafiosSolo?.resultados.map(resultado => <div key={`resultado-desafio-${resultado.bloco}`}><dt>Bloco {resultado.bloco} · {resultado.carta.titulo}</dt><dd>{resultado.ajuste > 0 ? '+' : ''}{resultado.ajuste} pontos</dd></div>)}
                                    </dl>
                                </div>
                                <div className="diario-moedas-solo"><img src="/icones/moeda-biosdeck-amarela.png" alt="" /><span>Moedas conquistadas</span><strong>{moedasBaseDaPartidaSolo(pontuacaoFinalVisivel)}</strong></div>
                            </section>
                            <section className="diario-pagina diario-pagina-direita" aria-label="Resumo do ecossistema solo">
                                <header className="diario-resumo-cabecalho"><div><span>ANOTAÇÕES DA EXPEDIÇÃO</span><h3><img src="/duelo/diario-faixa-ecossistema.png" alt="" /><strong>Seu ecossistema</strong></h3></div><b>{cartasFinaisSolo.length} cartas<br />em campo</b></header>
                                <dl className="diario-lista-estatisticas diario-lista-solo">
                                    <div className="diario-detalhe diario-habitat"><span className="diario-icone" aria-hidden="true"><img src="/duelo/icone-habitat-campo.png" alt="" /></span><div><dt>Habitat mais usado</dt><dd>{habitatMaisUsadoSolo?.[0] ?? 'Nenhum'}</dd><small>{habitatMaisUsadoSolo?.[1] ?? 0} {habitatMaisUsadoSolo?.[1] === 1 ? 'carta no grupo' : 'cartas no grupo'}</small></div></div>
                                    <div className="diario-detalhe diario-carta-destaque"><span className="diario-icone" aria-hidden="true"><img src="/duelo/icone-cartas-anotacao.png" alt="" /></span><div><dt>Carta que mais pontuou</dt><dd>{cartaMaisValiosaSolo?.carta.nome ?? 'Nenhuma'}</dd><small>{cartaMaisValiosaSolo ? `${cartaMaisValiosaSolo.pontosBase + cartaMaisValiosaSolo.bonusPontos} pontos no ecossistema final` : 'Nenhuma carta em campo'}</small></div></div>
                                    <div className="diario-detalhe diario-predacoes"><span className="diario-icone diario-icone-pata" aria-hidden="true"><img src="/duelo/icone-pata-predacao.png" alt="" /></span><div><dt>Predações</dt><dd>{predacoesSolo}</dd><small>{predacoesSolo === 1 ? 'caçada realizada' : 'caçadas realizadas'}</small></div></div>
                                    <div className="diario-detalhe diario-composicao"><span className="diario-icone diario-icone-composicao" aria-hidden="true"><img src="/duelo/icone-ramo-composicao.png" alt="" /></span><div><dt>Composição</dt><dd>{estado.vegetacaoEmCampo.length} vegetações · {estado.animaisEmCampo.length} animais</dd><small>Cartas no ecossistema final</small></div></div>
                                    <div className="diario-detalhe diario-desafios"><span className="diario-icone diario-icone-desafio" aria-hidden="true"><img src="/duelo/icone-bandeira-desafio.png" alt="" /></span><div><dt>Desafios concluídos</dt><dd>{desafiosConcluidosSolo} de {desafiosSolo?.resultados.length ?? 0}</dd><small>Saldo: {saldoDesafiosSolo > 0 ? '+' : ''}{saldoDesafiosSolo} pontos</small></div></div>
                                </dl>
                                <aside className="diario-carta-ilustrada" aria-label={`Carta que mais pontuou: ${cartaMaisValiosaSolo?.carta.nome ?? 'Nenhuma'}`}>
                                    {cartaMaisValiosaSolo ? <img className="diario-carta-foto" src={`/cartas/guache-otimizada/${cartaMaisValiosaSolo.carta.id}.webp`} alt="" /> : <span aria-hidden="true">▧</span>}
                                    <img className="diario-carta-moldura" src="/duelo/diario-carta-moldura.png" alt="" />
                                    <b>{cartaMaisValiosaSolo ? cartaMaisValiosaSolo.pontosBase + cartaMaisValiosaSolo.bonusPontos : 0}</b><strong>{cartaMaisValiosaSolo?.carta.nome ?? 'Sem carta'}</strong>
                                </aside>
                            </section>
                        </div>
                        <img className="diario-esboco-base" src="/duelo/diario-esboco-caatinga.png" alt="" />
                        <footer className="diario-rodape diario-rodape-solo"><button className="diario-jogar-novamente" type="button" onClick={aoVoltarAoCentroPesquisa}>Voltar ao perfil Solo</button><button className="diario-voltar-menu" type="button" onClick={aoVoltar}>Modos de jogo</button></footer>
                    </section>
                ))}
                {ofertaObjetivos.length > 0 && !avisoNovoClima && !trocaPendente && (
                    <EscolhaObjetivoSolo bloco={estado.blocoAtual} oferta={ofertaObjetivos}
                        ocupada={escolhendoObjetivo} erro={erroObjetivo} aoEscolher={escolherObjetivo} />
                )}
                {avisoNovoClima && (
                    <section
                        className={`aviso-novo-clima aviso-clima-${temaDoEvento(avisoNovoClima)}`}
                        style={{
                            backgroundImage: `linear-gradient(90deg, rgba(12, 24, 19, .78), rgba(12, 24, 19, .34) 66%, rgba(12, 24, 19, .54)), linear-gradient(0deg, rgba(12, 24, 19, .58), transparent 62%), url('${visuaisClimaticos[avisoNovoClima]?.imagem ?? '/caatinga-entardecer-otimizado.webp'}')`,
                            backgroundPosition: `center, center, ${visuaisClimaticos[avisoNovoClima]?.posicao ?? 'center'}`,
                        }}
                        role="dialog" aria-modal="true" aria-labelledby="titulo-novo-clima"
                    >
                        <div className="aviso-clima-conteudo">
                            <header className="aviso-clima-cabecalho">
                                <span className="sobretitulo">{configuracaoHistoria ? 'MUDANÇA DE CLIMA' : `NOVO BLOCO · BLOCO ${estado.blocoAtual}`}</span>
                                <h2 id="titulo-novo-clima">{nomesEventos[avisoNovoClima] ?? avisoNovoClima}</h2>
                            </header>
                            <div className="aviso-clima-informacoes">
                                <article className="aviso-clima-cartao">
                                    <h3>Efeitos nas cartas</h3>
                                    <p>{efeitosEventos[avisoNovoClima] ?? 'Um novo evento climático está ativo neste bloco.'}</p>
                                </article>
                                <article className="aviso-clima-cartao">
                                    <h3>Espaços afetados</h3>
                                    <p>{resumoCamposAfetados(estado)}</p>
                                </article>
                            </div>
                            <button className="botao botao-ambar aviso-clima-continuar" type="button" onClick={() => setAvisoNovoClima(null)}>Começar novo turno</button>
                        </div>
                    </section>
                )}
            </div>
        </main>
    )
}

