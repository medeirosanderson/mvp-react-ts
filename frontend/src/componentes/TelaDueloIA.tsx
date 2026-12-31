import MesaAberta from './MesaAberta'
import { alternarCartaDaEscolha } from '../dados/selecaoInicial'
import { realceMao, type RealceMao } from './realceMao'
import IndicadoresMesa, { posicaoNoLeque } from './IndicadoresMesa'
import { useAnteciparCartas } from '../servicos/useAnteciparCartas'
import { autorizarDueloIa, EVENTO_RESULTADO_IA_SINCRONIZADO, listarHistoricoDueloIa, registrarResultadoIa, sincronizarResultadosIa, type RegistroDueloIa } from '../servicos/resultadosIa'
import { useEffect, useRef, useState } from 'react'
import { createPortal, flushSync } from 'react-dom'
import type { DragEvent } from 'react'
import { cartasCaatinga } from '../dados/cartasCaatinga'
import type { DetalhamentoPontuacao } from '../dados/detalhamentoPontuacaoCarta'
import { regrasPredacao } from '../dados/regrasPredacao'
import { visuaisClimaticos } from '../dados/visuaisClimaticos'
import { efeitosEventos } from '../dados/resumoEventoClimatico'
import {
    alimentarPredador, comprarCarta, confirmarPreparacao, descartarDaMao, energiaDeGrupos, escolherCartaHabitat, escolherDesafio, escolherDificuldadeIA, iniciarDuelo,
    colocarCarta, jogarTurnoIA, migrarDesafiosNoFinal, moverCarta, passarTurno, pontuacaoAtual, pontosCarta, progressoObjetivo, removerCarta, resolverExpulsaoPredador, resolverTrocaClima, resumoFinalParticipante, trocarCartas, cartasNoBaralho,
    type CartaDueloCampo, type DificuldadeIA, type DueloEstado, type ParticipanteDuelo,
} from '../dados/dueloIaPartida.mjs'
import type { CartaDoBaralho } from '../tipos/Carta'
import { CartaVisual, calcularBonusDoClima } from './TelaJogoSolo'
import { EscolhaObjetivoSolo, ProgressoObjetivoSolo } from './ObjetivosPartidaSolo'
import ReacaoHabitat from './ReacaoHabitat'
import ReacaoPredacao from './ReacaoPredacao'
import { capturarVooDaMao, executarVooDaMao } from '../dados/vooCartaMao'
import { DURACAO_AVISO_PARTIDA } from '../dados/avisosBonusCampo'
import './TelaDueloIA.css'
import AvisoDeTurno from './AvisoDeTurno'
import { avisosDaTransicaoDuelo } from '../dados/avisosDuelo'
import type { AvisoBlocoSolo } from '../dados/blocosModoSolo'

const ROTULOS_CLIMA: Record<string, string> = {
    SECA_FORTE: 'Seca Forte', TEMPO_SECO: 'Tempo Seco', TEMPORAL: 'Temporal', CHEIA: 'Cheia',
    CALOR_ESCALDANTE: 'Calor Escaldante', PRIMEIRAS_CHUVAS: 'Primeiras Chuvas',
    CHUVA_FORA_DE_EPOCA: 'Chuva Fora de Época', VENTO_FORTE: 'Vento Forte', CALOR: 'Calor',
}
const NIVEIS_SABIA: { id: DificuldadeIA; nome: string }[] = [
    { id: 'facil', nome: 'Fácil' },
    { id: 'medio', nome: 'Médio' },
    { id: 'dificil', nome: 'Difícil' },
    { id: 'divindade', nome: 'Divindade' },
]

type FaixaBonusDuelo = { chave: string; tipo: 'energia' | 'pontos' | 'colocacao'; ganho: string; origem: string }
type FaixaBonusDueloTemporaria = FaixaBonusDuelo & { expiraEm: number }
type FonteEnergiaDuelo = { chave: string; origem: string; valor: number; cartas: string[] }

function fontesEnergiaDuelo(participante: ParticipanteDuelo): FonteEnergiaDuelo[] {
    const cartas = [...participante.vegetacao, ...participante.animais].filter((entrada): entrada is CartaDueloCampo => !!entrada)
    const fontes: FonteEnergiaDuelo[] = []
    const combo = (chave: string, origem: string, valor: number, ids: string[]) => {
        if (ids.every(id => cartas.some(entrada => entrada.carta.id === id))) {
            fontes.push({ chave, origem, valor, cartas: ids })
        }
    }
    combo('marmeleiro-jurema', 'Marmeleiro + Jurema', 1, ['marmeleiro-preto', 'jurema-preta'])
    combo('juazeiro-barauna', 'Juazeiro + Baraúna', 1, ['juazeiro', 'barauna'])
    combo('pereiro-faveleira', 'Pereiro + Faveleira', 2, ['pereiro', 'faveleira'])
    const idsPeixes = ['curimata-pacu', 'piau', 'traira', 'pira-tamandua']
    const peixes = cartas.filter(entrada => idsPeixes.includes(entrada.carta.id)).map(entrada => entrada.carta.id)
    if (peixes.length && cartas.some(entrada => entrada.carta.id === 'lontra-neotropical')) {
        fontes.push({ chave: 'lontra-peixes', origem: 'Lontra-neotropical + peixes', valor: 1, cartas: ['lontra-neotropical', ...peixes] })
    }
    const habitats = new Map<string, string[]>()
    for (const entrada of cartas) {
        const habitat = entrada.carta.habitatPrincipal
        if (habitat) habitats.set(habitat, [...(habitats.get(habitat) ?? []), entrada.carta.id])
    }
    for (const [habitat, ids] of habitats) {
        if (ids.length >= 2) fontes.push({ chave: `grupo-${habitat}`, origem: `${habitat} · grupo`, valor: ids.length >= 5 ? 2 : 1, cartas: ids })
    }
    return fontes
}

function avisosBonusAposJogadaDuelo(anterior: ParticipanteDuelo, atual: ParticipanteDuelo, clima: string): Record<string, FaixaBonusDuelo[]> {
    const avisos: Record<string, FaixaBonusDuelo[]> = {}
    const incluir = (id: string, faixa: FaixaBonusDuelo) => (avisos[id] ??= []).push(faixa)
    const antesPorId = new Map([...anterior.vegetacao, ...anterior.animais].filter((entrada): entrada is CartaDueloCampo => !!entrada).map(entrada => [entrada.carta.id, entrada]))
    const cartasAtuais = [...atual.vegetacao, ...atual.animais].filter((entrada): entrada is CartaDueloCampo => !!entrada)
    for (const entrada of cartasAtuais) {
        const antes = antesPorId.get(entrada.carta.id)
        const bonusAtual = pontosCarta(atual, entrada, clima) - entrada.carta.pontosBase * entrada.copias.length
        const bonusAntes = antes ? pontosCarta(anterior, antes, clima) - antes.carta.pontosBase * antes.copias.length : 0
        const ganho = bonusAtual - bonusAntes
        if (ganho > 0) incluir(entrada.carta.id, { chave: 'bonus-pontos', tipo: 'pontos', ganho: `+${ganho} ${ganho === 1 ? 'ponto' : 'pontos'}`, origem: 'Bônus do ecossistema' })
    }
    const fontesAntes = new Map(fontesEnergiaDuelo(anterior).map(fonte => [fonte.chave, fonte]))
    for (const fonte of fontesEnergiaDuelo(atual)) {
        const antes = fontesAntes.get(fonte.chave)
        for (const id of fonte.cartas) {
            const jaParticipava = antes?.cartas.includes(id)
            const ganho = fonte.valor - (jaParticipava ? antes?.valor ?? 0 : 0)
            if (ganho > 0) incluir(id, { chave: fonte.chave, tipo: 'energia', ganho: `+${ganho} energia por turno`, origem: fonte.origem })
        }
    }
    return avisos
}

function detalharPontuacaoDuelo(participante: ParticipanteDuelo, entrada: CartaDueloCampo, clima: string): DetalhamentoPontuacao {
    const cartas = [...participante.vegetacao, ...participante.animais].filter((carta): carta is CartaDueloCampo => !!carta)
    const quantidadeHabitat = entrada.carta.habitatPrincipal
        ? cartas.filter(carta => carta.carta.habitatPrincipal === entrada.carta.habitatPrincipal).length : 0
    const bonusHabitat = quantidadeHabitat >= 6 ? 2 : quantidadeHabitat >= 4 ? 1 : 0
    const pontosBase = entrada.carta.pontosBase * entrada.copias.length
    const campo = entrada.carta.tipo === 'Vegetação' ? participante.vegetacao : participante.animais
    const posicao = campo.indexOf(entrada)
    const afetada = (entrada.carta.tipo === 'Vegetação' ? participante.campos.vegetacao : participante.campos.animais).includes(posicao)
    const bonusClima = afetada ? calcularBonusDoClima(entrada.carta, clima, pontosBase) : 0
    const total = pontosCarta(participante, entrada, clima)
    const parcelas: DetalhamentoPontuacao['parcelas'] = [{
        descricao: entrada.copias.length > 1 ? `Valor base (${entrada.copias.length} cópias)` : 'Valor base',
        pontos: pontosBase,
    }]
    if (bonusClima) parcelas.push({ descricao: `Clima: ${ROTULOS_CLIMA[clima] ?? clima}`, pontos: bonusClima })
    if (entrada.bonus) parcelas.push({
        descricao: entrada.alimentacoes > 0 ? `Predações (${entrada.alimentacoes})` : 'Bônus registrado',
        pontos: entrada.bonus,
    })
    if (bonusHabitat) parcelas.push({ descricao: `Grupo ${entrada.carta.habitatPrincipal} (${quantidadeHabitat} cartas)`, pontos: bonusHabitat })
    const outrosBonus = total - pontosBase - bonusClima - entrada.bonus - bonusHabitat
    if (outrosBonus) parcelas.push({ descricao: 'Combos e outros bônus', pontos: outrosBonus })
    return { parcelas, total, bonusHabitat }
}

function climaFavoravelDuelo(participante: ParticipanteDuelo, entrada: CartaDueloCampo, clima: string): boolean {
    const campo = entrada.carta.tipo === 'Vegetação' ? participante.vegetacao : participante.animais
    const posicao = campo.indexOf(entrada)
    const camposAfetados = entrada.carta.tipo === 'Vegetação' ? participante.campos.vegetacao : participante.campos.animais
    return camposAfetados.includes(posicao) && calcularBonusDoClima(entrada.carta, clima, entrada.carta.pontosBase * entrada.copias.length) > 0
}

export function chaveDuelo(contaId: string, perfilId: string) {
    return 'biosdeck.dueloIa.' + contaId + '.' + perfilId
}
export function lerDuelo(chave: string): DueloEstado | undefined {
    try {
        const salvo = JSON.parse(localStorage.getItem(chave) ?? 'null') as DueloEstado | null
        if (salvo && ['preparacao', 'jogo', 'resultado'].includes(salvo.fase) && salvo.clima && salvo.primeiro) return migrarDesafiosNoFinal(salvo)
    } catch { /* nova partida após armazenamento inválido */ }
    return undefined
}

type EstadoRecompensaDuelo = 'calculando' | 'pendente' | RegistroDueloIa
function textoRecompensaDuelo(recompensa: EstadoRecompensaDuelo) {
    if (recompensa === 'calculando') return 'Calculando e registrando as recompensas…'
    if (recompensa === 'pendente' || !recompensa.sincronizado) return 'Resultado salvo neste dispositivo; será sincronizado ao reconectar.'
    if (recompensa.bonusValidado && (recompensa.bonusVitoriaXp ?? 0) > 0 && (recompensa.bonusVitoriaMoedas ?? 0) > 0) {
        return `Bônus de vitória: +${recompensa.bonusVitoriaXp} XP · +${recompensa.bonusVitoriaMoedas} moedas. Total recebido: +${recompensa.xpGanho} XP · +${recompensa.moedasGanhas} moedas.`
    }
    if (recompensa.bonusValidado) return `Bônus validado · total salvo: +${recompensa.xpGanho} XP · +${recompensa.moedasGanhas} moedas.`
    if (recompensa.xpGanho > 0 || recompensa.moedasGanhas > 0) {
        return `Recompensa por pontuação: +${recompensa.xpGanho} XP · +${recompensa.moedasGanhas} moedas.`
    }
    return 'Partida registrada. Recompensa indisponível sem um passe online válido.'
}

function CartaDoDuelo({ copia, realce, selecionada, aoClicar, pontos, aoArrastar }: {
    copia: CartaDoBaralho; realce?: RealceMao; selecionada?: boolean; aoClicar?: () => void; pontos?: number; aoArrastar?: (evento: DragEvent<HTMLButtonElement>) => void
}) {
    return <div className="duelo-carta"><CartaVisual realce={realce} carta={copia.carta} pontos={pontos ?? copia.carta.pontosBase}
        custo={copia.carta.custo} selecionada={selecionada} somenteLeitura={!aoClicar && !aoArrastar} aoSelecionar={aoClicar} aoIniciarArraste={aoArrastar} /></div>
}

function Ecossistema({ titulo, participante, clima, ativo, editavel = false, selecionada, movimento, efeitoColocacao, efeitoPredacao, faixasBonus, aguardandoAvisos = false, avisoEnergia, aoEspaco, aoRemover, aoMover, aoSoltar }: {
    titulo: string; participante: ParticipanteDuelo; clima: string; ativo: boolean; editavel?: boolean; selecionada: CartaDoBaralho | null
    movimento?: { tipo: 'Vegetação' | 'Animal'; origem: number } | null
    efeitoColocacao?: { id: string; momento: number } | null; efeitoPredacao?: { id: string; momento: number } | null
    faixasBonus?: Record<string, FaixaBonusDueloTemporaria[]>
    aguardandoAvisos?: boolean
    avisoEnergia?: { tipo: 'Vegetação' | 'Animal'; posicao: number; custo: number } | null
    aoEspaco?: (posicao: number) => void; aoRemover?: (entrada: CartaDueloCampo) => void
    aoMover?: (tipo: 'Vegetação' | 'Animal', origem: number, destino?: number) => void
    aoSoltar?: (tipo: 'Vegetação' | 'Animal', posicao: number, idCopia: string) => void
}) {
    const tipoSelecionado = selecionada?.carta.tipo
    const fileira = (tituloFileira: string, campo: (CartaDueloCampo | null)[], tipo: 'Vegetação' | 'Animal') =>
        <section className={`zona-cartas ${tipo === 'Vegetação' ? 'zona-vegetacao' : 'zona-animais'}`}><div className={`rotulo-zona ${tipo === 'Vegetação' ? 'rotulo-vegetacao' : 'rotulo-animais'}`}><img className="simbolo-titulo-zona" src={tipo === 'Vegetação' ? '/icones/nicho-vegetacao.svg' : '/icones/nicho-fauna.svg'} alt="" /><span>{tituloFileira}</span><small>{campo.filter(Boolean).length}/{campo.length}</small></div>
            <div className="fileira-campo">{campo.map((entrada, indice) => <div data-posicao-campo={indice} data-tipo-campo={tipo} className={`campo-slot-conteudo duelo-slot ${(tipo === 'Vegetação' ? participante.campos.vegetacao : participante.campos.animais).includes(indice) ? 'duelo-slot-afetado slot-clima-afetado' : ''}`} key={`${tipo}-${indice}`} onDragOver={evento => { if (ativo) evento.preventDefault() }} onDrop={evento => { evento.preventDefault(); if (ativo) aoSoltar?.(tipo, indice, evento.dataTransfer.getData('text/plain')) }}>
                {entrada ? <>
                    <div className={`slot-carta-com-bonus ${movimento?.tipo === tipo && movimento.origem === indice ? 'slot-carta-selecionada' : ''} ${efeitoColocacao?.id === entrada.carta.id ? 'slot-encaixando' : ''}`}><CartaVisual carta={entrada.carta} pontos={pontosCarta(participante, entrada, clima)} pontosBase={entrada.carta.pontosBase * entrada.copias.length} bonusPontos={pontosCarta(participante, entrada, clima) - entrada.carta.pontosBase * entrada.copias.length} detalhamentoPontuacao={detalharPontuacaoDuelo(participante, entrada, clima)} custo={entrada.carta.custo} climaFavoravel={climaFavoravelDuelo(participante, entrada, clima)} nomeClimaAtual={ROTULOS_CLIMA[clima] ?? clima} quantidadeDeCopias={entrada.copias.length} somenteLeitura={!editavel} selecionada={movimento?.tipo === tipo && movimento.origem === indice}
                        aoSelecionarCampo={editavel ? () => movimento?.tipo === tipo ? movimento.origem === indice ? aoMover?.(tipo, indice) : aoMover?.(tipo, movimento.origem, indice) : aoMover?.(tipo, indice) : undefined} acaoIndisponivel={!editavel} aoRemoverCampo={editavel ? () => aoRemover?.(entrada) : undefined} remocaoIndisponivel={!editavel}
                        aoAdicionarCopiaCampo={editavel && selecionada?.carta.id === entrada.carta.id ? () => aoEspaco?.(indice) : undefined} adicionarCopiaIndisponivel={!ativo} />
                    {efeitoColocacao?.id === entrada.carta.id && !aguardandoAvisos && <ReacaoHabitat key={efeitoColocacao.momento} habitat={entrada.carta.habitatPrincipal} />}
                    {efeitoPredacao?.id === entrada.carta.id && <ReacaoPredacao key={efeitoPredacao.momento} idPredador={entrada.carta.id} aoTerminar={() => {}} />}</div>
                    {!efeitoPredacao?.id && !!faixasBonus?.[entrada.carta.id]?.length && <div className="faixas-bonus-carta" role="status">
                        {faixasBonus[entrada.carta.id].map(faixa => <div className={`faixa-bonus-carta faixa-bonus-${faixa.tipo}`} key={faixa.chave}>
                            {faixa.tipo === 'energia' && <img src="/icones/energia-raio-xilogravura.png" alt="" />}
                            <span><strong>{faixa.ganho}</strong><small>{faixa.origem}</small></span>
                        </div>)}
                    </div>}
                </> : <button className={`espaco-vazio ${(tipo === 'Vegetação' ? participante.campos.vegetacao : participante.campos.animais).includes(indice) ? 'slot-clima-afetado' : ''} ${(ativo && tipoSelecionado === tipo) || movimento?.tipo === tipo ? 'espaco-vazio-acao' : ''}`} type="button" disabled={!(movimento?.tipo === tipo || (ativo && tipoSelecionado === tipo))} onClick={() => movimento?.tipo === tipo ? aoMover?.(tipo, movimento.origem, indice) : aoEspaco?.(indice)}
                    aria-label={`Colocar ${tipo.toLowerCase()} no espaço ${indice + 1}`}><img className="simbolo-vazio-campo" src={tipo === 'Vegetação' ? '/icones/nicho-vegetacao.svg' : '/icones/nicho-fauna.svg'} alt="" /></button>}
                {avisoEnergia?.tipo === tipo && avisoEnergia.posicao === indice && <span className="aviso-energia-slot" role="alert">Energia insuficiente · precisa de {avisoEnergia.custo}</span>}
            </div>)}</div>
        </section>
    return <section className="area-principal" aria-label={titulo}><div className="tabuleiro-ecossistema"><div className="zonas-ecossistema">{fileira('Vegetação', participante.vegetacao, 'Vegetação')}{fileira('Animais', participante.animais, 'Animal')}</div></div>
    </section>
}

export function ResultadoDuelo({ estado, jogador, ia, aoJogarNovamente, aoVoltar }: {
    estado: DueloEstado; jogador: ParticipanteDuelo; ia: ParticipanteDuelo; aoJogarNovamente?: () => void; aoVoltar: () => void
}) {
    const resumo = resumoFinalParticipante(jogador, estado.clima)
    const vencedor = estado.resultado?.vencedor
    const entradaMaisValiosa = [...jogador.vegetacao, ...jogador.animais].find(entrada => entrada && entrada.carta.nome === resumo.cartaMaisValiosa?.nome && pontosCarta(jogador, entrada, estado.clima) === resumo.cartaMaisValiosa?.pontos)
    return <section className="duelo-resultado diario-campo" aria-labelledby="duelo-resultado-titulo">
        <header className="diario-placa-titulo"><b>Diário de Campo</b><span><i aria-hidden="true" /> EXPEDIÇÃO NA CAATINGA <i aria-hidden="true" /></span></header>
        <div className="diario-paginas">
            <section className="diario-pagina diario-pagina-esquerda" aria-label="Resultado e pontuação">
                <header className="diario-vitoria-cabecalho"><span>PARTIDA ENCERRADA</span><h2 id="duelo-resultado-titulo">{vencedor === 'jogador' ? 'Vitória!' : vencedor === 'ia' ? 'Vitória da SábIA' : 'Empate!'}</h2><img className="diario-sublinhado" src="/duelo/diario-sublinhado-vitoria.png" alt="" /><p>{vencedor === 'jogador' ? 'Confira o placar e os destaques da sua expedição pela Caatinga.' : vencedor === 'ia' ? 'Confira os destaques desta expedição pela Caatinga.' : 'Confira o placar e os destaques da expedição.'}</p><img className="diario-esboco-arvore" src="/duelo/diario-esboco-arvore.png" alt="" /></header>
                <div className="diario-placar">
                    <h3><img src="/duelo/diario-faixa-ecossistema.png" alt="" /><img className="diario-placar-icone" src="/duelo/icone-ramo-composicao.png" alt="" /><span>Pontuação final</span></h3>
                    <div className="diario-placar-final">
                        <div className={vencedor === 'jogador' ? 'diario-placar-vencedor' : ''}><span>Você</span><strong>{jogador.pontos}</strong><small>pontos</small></div>
                        <div className={vencedor === 'ia' ? 'diario-placar-vencedor' : ''}><span>SábIA</span><strong>{ia.pontos}</strong><small>pontos</small></div>
                    </div>
                    <p className="diario-criterio"><span>Critério decisivo</span><b>{estado.resultado?.criterio ?? 'Pontuação'}</b></p>
                </div>
            </section>
            <section className="diario-pagina diario-pagina-direita" aria-label="Resumo do ecossistema do jogador">
                <header className="diario-resumo-cabecalho"><div><span>ANOTAÇÕES DA EXPEDIÇÃO</span><h3><img src="/duelo/diario-faixa-ecossistema.png" alt="" /><strong>Seu ecossistema</strong></h3></div><b>{resumo.totalCartas} cartas<br />em campo</b></header>
                <dl className="diario-lista-estatisticas">
                    <div className="diario-detalhe diario-habitat"><span className="diario-icone" aria-hidden="true"><img src="/duelo/icone-habitat-campo.png" alt="" /></span><div><dt>Habitat mais usado</dt><dd>{resumo.habitatPredominante}</dd><small>{resumo.cartasNoHabitat} {resumo.cartasNoHabitat === 1 ? 'carta no grupo' : 'cartas no grupo'}</small></div></div>
                    <div className="diario-detalhe diario-carta-destaque"><span className="diario-icone" aria-hidden="true"><img src="/duelo/icone-cartas-anotacao.png" alt="" /></span><div><dt>Carta que mais pontuou</dt><dd>{resumo.cartaMaisValiosa?.nome ?? 'Nenhuma'}</dd><small>{resumo.cartaMaisValiosa ? `${resumo.cartaMaisValiosa.pontos} pontos no ecossistema final` : 'Nenhuma carta em campo'}</small></div></div>
                    <div className="diario-detalhe diario-predacoes"><span className="diario-icone diario-icone-pata" aria-hidden="true"><img src="/duelo/icone-pata-predacao.png" alt="" /></span><div><dt>Predações</dt><dd>{resumo.predacoes}</dd><small>{resumo.predacoes === 1 ? 'caçada realizada' : 'caçadas realizadas'}</small></div></div>
                    <div className="diario-detalhe diario-composicao"><span className="diario-icone diario-icone-composicao" aria-hidden="true"><img src="/duelo/icone-ramo-composicao.png" alt="" /></span><div><dt>Composição</dt><dd>{resumo.vegetacoes} vegetações · {resumo.animais} animais</dd><small>Cartas no ecossistema final</small></div></div>
                    <div className="diario-detalhe diario-desafios"><span className="diario-icone diario-icone-desafio" aria-hidden="true"><img src="/duelo/icone-bandeira-desafio.png" alt="" /></span><div><dt>Desafios concluídos</dt><dd>{resumo.desafiosConcluidos} de {resumo.desafiosDisputados}</dd><small>Saldo: {resumo.saldoDesafios > 0 ? '+' : ''}{resumo.saldoDesafios} pontos</small></div></div>
                </dl>
                <aside className="diario-carta-ilustrada" aria-label={`Carta que mais pontuou: ${resumo.cartaMaisValiosa?.nome ?? 'Nenhuma'}`}>
                    {entradaMaisValiosa ? <img className="diario-carta-foto" src={`/cartas/guache-otimizada/${entradaMaisValiosa.carta.id}.webp`} alt="" /> : <span aria-hidden="true">▧</span>}
                    <img className="diario-carta-moldura" src="/duelo/diario-carta-moldura.png" alt="" />
                    <b>{resumo.cartaMaisValiosa?.pontos ?? 0}</b><strong>{resumo.cartaMaisValiosa?.nome ?? 'Sem carta'}</strong>
                </aside>
            </section>
        </div>
        <img className="diario-esboco-base" src="/duelo/diario-esboco-caatinga.png" alt="" />
        <footer className="diario-rodape">
            {aoJogarNovamente ? <><button className="diario-jogar-novamente" type="button" onClick={aoJogarNovamente}><img src="/duelo/icone-jogar-novamente.png" alt="" /> Jogar novamente</button><button className="diario-voltar-menu" type="button" onClick={aoVoltar}><img src="/duelo/icone-modos-camadas.png" alt="" /> Modos de jogo</button></> :
                <button className="duelo-historico-retorno" type="button" onClick={aoVoltar}>← Voltar ao histórico</button>}
        </footer>
    </section>
}

export default function TelaDueloIA({ novaAposResultado = false, perfilId, contaId, aoVoltar, aoMenuPrincipal = aoVoltar }: { novaAposResultado?: boolean; aoMenuPrincipal?: () => void; perfilId: string; contaId: string; aoVoltar: () => void }) {
    const raiz = useRef<HTMLElement>(null)
    const janelaSabia = useRef<HTMLDialogElement>(null)
    const [vendoSabia, setVendoSabia] = useState(false)
    const [pausado, setPausado] = useState(false)
    const chave = chaveDuelo(contaId, perfilId)
    const [estado, setEstado] = useState<DueloEstado>(() => {
        const salvo = lerDuelo(chave)
        return salvo && (!novaAposResultado || salvo.fase !== 'resultado') ? salvo : iniciarDuelo(cartasCaatinga)
    })
    useAnteciparCartas([
        ...(estado.preparacao?.ofertaJogador ?? []), ...(estado.preparacao?.maoJogador ?? []),
        ...(estado.jogador?.ofertaHabitat ?? []), ...(estado.preparacao ? [...estado.preparacao.baralhoJogador, ...estado.preparacao.baralhoIA] : [...(estado.jogador?.baralho ?? []), ...(estado.ia?.baralho ?? [])]).slice(0, 4),
    ].map(c => c.carta.id))
    const [escolhidas, setEscolhidas] = useState<string[]>(() => {
        const ids = (estado as DueloEstado & { escolhasIniciais?: string[] }).escolhasIniciais
        return estado.preparacao?.ofertaJogador.filter(c => ids?.includes(c.idDaCopia)).slice(0, 3).map(c => c.idDaCopia) ?? []
    })
    const [iniciando, setIniciando] = useState(false)
    const [selecionada, setSelecionada] = useState<CartaDoBaralho | null>(null)
    const [troca, setTroca] = useState<string[]>([])
    const [trocaAtiva, setTrocaAtiva] = useState(false)
    const [trocaClimaAtiva, setTrocaClimaAtiva] = useState(false)
    const [movimento, setMovimento] = useState<{ tipo: 'Vegetação' | 'Animal'; origem: number } | null>(null)
    const [erro, setErro] = useState('')
    const [avisoEnergia, setAvisoEnergia] = useState<{ tipo: 'Vegetação' | 'Animal'; posicao: number; custo: number } | null>(null)
    const [avisoIa, setAvisoIa] = useState<string | null>(null)
    const [avisoNovoClima, setAvisoNovoClima] = useState<string | null>(null)
    const [avisoBloco, setAvisoBloco] = useState<AvisoBlocoSolo | null>(null)
    const [recompensaResultado, setRecompensaResultado] = useState<EstadoRecompensaDuelo | null>(null)
    const momentoAnterior = useRef(estado)
    useEffect(() => {
        const avisos = avisosDaTransicaoDuelo(momentoAnterior.current, estado)
        momentoAnterior.current = estado
        if (estado.fase !== 'jogo') { setAvisoNovoClima(null); setAvisoBloco(null); setAvisoIa(null); return }
        if (avisos.novoClima) { setAvisoNovoClima(avisos.novoClima); setAvisoBloco(null) }
        if (avisos.prazo) setAvisoBloco(avisos.prazo)
    }, [estado])
    useEffect(() => {
        if (!avisoBloco || avisoIa || avisoNovoClima) return
        const tempo = window.setTimeout(() => setAvisoBloco(null), DURACAO_AVISO_PARTIDA)
        return () => window.clearTimeout(tempo)
    }, [avisoBloco, avisoIa, avisoNovoClima])
    const [efeitoColocacao, setEfeitoColocacao] = useState<{ id: string; momento: number } | null>(null)
    const [efeitoPredacao, setEfeitoPredacao] = useState<{ id: string; momento: number } | null>(null)
    const [faixasPorCarta, setFaixasPorCarta] = useState<Record<string, FaixaBonusDueloTemporaria[]>>({})
    const [faixasAguardando, setFaixasAguardando] = useState<Record<string, FaixaBonusDuelo[]>>({})
    const [colocando, setColocando] = useState(false)
    useEffect(() => {
        if (!avisoEnergia) return
        const tempo = window.setTimeout(() => setAvisoEnergia(null), 3200)
        return () => window.clearTimeout(tempo)
    }, [avisoEnergia])
    useEffect(() => {
        if (!Object.keys(faixasPorCarta).length) return
        const tempo = window.setInterval(() => {
            const agora = Date.now()
            setFaixasPorCarta(atual => {
                let mudou = false
                const proximo = Object.fromEntries(Object.entries(atual).flatMap(([id, faixas]) => {
                    const restantes = faixas.filter(faixa => faixa.expiraEm > agora)
                    if (restantes.length !== faixas.length) mudou = true
                    return restantes.length ? [[id, restantes]] : []
                }))
                return mudou ? proximo : atual
            })
        }, 250)
        return () => window.clearInterval(tempo)
    }, [faixasPorCarta])
    useEffect(() => {
        if (!Object.keys(faixasAguardando).length || estado.jogador?.ofertaHabitat.length || estado.jogador?.climaTrocaPendente) return
        setFaixasPorCarta(atual => {
            const proximo = { ...atual }
            for (const [id, faixas] of Object.entries(faixasAguardando)) {
                const novas = faixas.map(faixa => ({ ...faixa, expiraEm: Date.now() + DURACAO_AVISO_PARTIDA }))
                proximo[id] = [...(proximo[id] ?? []).filter(faixa => !novas.some(nova => nova.chave === faixa.chave)), ...novas]
            }
            return proximo
        })
        setFaixasAguardando({})
    }, [faixasAguardando, estado.jogador?.ofertaHabitat.length, estado.jogador?.climaTrocaPendente])
    useEffect(() => {
        let ativo = true
        const atualizarRecompensa = (partidaId: string) => {
            const registro = listarHistoricoDueloIa(contaId).find(item => item.id === partidaId)
            if (ativo && registro) setRecompensaResultado(registro)
        }
        const aoSincronizarResultado = (evento: Event) => {
            const detalhe = (evento as CustomEvent<{ contaId?: string; partidaId?: string }>).detail
            if (detalhe?.contaId === contaId && typeof detalhe.partidaId === 'string' && detalhe.partidaId === estado.idLocal) atualizarRecompensa(detalhe.partidaId)
        }
        window.addEventListener(EVENTO_RESULTADO_IA_SINCRONIZADO, aoSincronizarResultado)
        try {
            localStorage.setItem(chave, JSON.stringify({ ...estado, escolhasIniciais: estado.fase === 'preparacao' ? escolhidas : undefined }))
            registrarResultadoIa(contaId, estado, perfilId)
            if (estado.fase === 'resultado' && estado.idLocal) {
                setRecompensaResultado('calculando')
                const partidaId = estado.idLocal
                void sincronizarResultadosIa(contaId, partidaId).then(() => {
                    if (!ativo) return
                    atualizarRecompensa(partidaId)
                    if (!listarHistoricoDueloIa(contaId).some(item => item.id === partidaId)) setRecompensaResultado('pendente')
                })
            } else setRecompensaResultado(null)
        }
        catch { setErro('Armazenamento local indisponível. Mantenha a partida aberta para continuar.') }
        return () => { ativo = false; window.removeEventListener(EVENTO_RESULTADO_IA_SINCRONIZADO, aoSincronizarResultado) }
    }, [chave, contaId, estado, escolhidas, perfilId])
    useEffect(() => {
        if (pausado || estado.fase !== 'jogo' || estado.vez !== 'ia' || avisoNovoClima || avisoIa) return
        const espera = window.setTimeout(() => {
            const proximo = jogarTurnoIA(estado, Math.random, regrasPredacao)
            setEstado(proximo)
            setAvisoIa('passagem')
        }, 2400)
        return () => window.clearTimeout(espera)
    }, [pausado, estado.fase, estado.vez, estado.bloco, estado.rodada, avisoNovoClima, avisoIa])
    function executar(acao: () => DueloEstado) {
        try { setEstado(acao()); setErro(''); setAvisoEnergia(null); setSelecionada(null); setMovimento(null); setTroca([]); setTrocaAtiva(false); setTrocaClimaAtiva(false) }
        catch (falha) { setErro(falha instanceof Error ? falha.message : 'Não foi possível realizar a ação.') }
    }
    async function confirmarInicioDuelo() {
        if (iniciando) return
        setIniciando(true)
        try {
            const autorizacaoId = await autorizarDueloIa(estado.dificuldade ?? 'dificil', estado.idLocal ?? '')
            const pronto = { ...estado, ...(autorizacaoId ? { autorizacaoId } : {}) }
            setEstado(confirmarPreparacao(pronto, escolhidas, Math.random, regrasPredacao, false))
            setErro('')
        } catch (falha) { setErro(falha instanceof Error ? falha.message : 'Não foi possível iniciar o duelo.') } finally { setIniciando(false) }
    }
    async function baixarCopia(copia: CartaDoBaralho, posicao: number) {
        if (colocando || !raiz.current || !estado.jogador) return
        if (estado.jogador.energia < copia.carta.custo) {
            setAvisoEnergia({ tipo: copia.carta.tipo, posicao, custo: copia.carta.custo })
            setErro('')
            return
        }
        setAvisoEnergia(null)
        setColocando(true)
        try {
            const voo = capturarVooDaMao(raiz.current, copia.idDaCopia, copia.carta.tipo, posicao)
            if (voo) await executarVooDaMao(voo)
            const proximo = colocarCarta(estado, 'jogador', copia.idDaCopia, posicao, Math.random, regrasPredacao)
            if (!proximo.jogador) throw new Error('A partida não encontrou o ecossistema do jogador.')
            const avisos = avisosBonusAposJogadaDuelo(estado.jogador, proximo.jogador, estado.clima)
            if (proximo.jogador.acoes >= estado.jogador.acoes) {
                ;(avisos[copia.carta.id] ??= []).push({ chave: 'colocacao', tipo: 'colocacao', ganho: '+1 ação', origem: copia.carta.nome })
            }
            setFaixasAguardando(avisos)
            setEstado(proximo)
            setErro('')
            setSelecionada(null)
            setMovimento(null)
            setTroca([])
            setTrocaAtiva(false)
            setTrocaClimaAtiva(false)
            setEfeitoColocacao({ id: copia.carta.id, momento: Date.now() })
        } catch (falha) {
            setErro(falha instanceof Error ? falha.message : 'Não foi possível colocar a carta.')
        } finally { setColocando(false) }
    }
    useEffect(() => {
        if (!efeitoColocacao) return
        const tempo = window.setTimeout(() => setEfeitoColocacao(null), 3200)
        return () => window.clearTimeout(tempo)
    }, [efeitoColocacao])
    useEffect(() => {
        if (!efeitoPredacao) return
        const tempo = window.setTimeout(() => setEfeitoPredacao(null), 3200)
        return () => window.clearTimeout(tempo)
    }, [efeitoPredacao])
    const jogador = estado.jogador
    const ia = estado.ia
    const partidaAtiva = estado.fase === 'jogo' && jogador && ia
    function realceDuelo({ carta }: CartaDoBaralho) {
        if (!jogador || estado.vez !== 'jogador' || jogador.acoes < 1 || colocando || trocaAtiva ||
            jogador.climaTrocaPendente || jogador.ofertaHabitat.length || jogador.ofertaDesafios.length ||
            jogador.energia < carta.custo) return
        const planta = carta.tipo === 'Vegetação'
        const campo = (planta ? jogador.vegetacao : jogador.animais).map(item => item?.carta.id ?? null)
        return realceMao(carta.id, campo, planta ? jogador.campos.vegetacao : jogador.campos.animais,
            calcularBonusDoClima(carta, estado.clima) > 0,
            !!carta.habitatPrincipal && [...jogador.vegetacao, ...jogador.animais]
                .some(item => item?.carta.habitatPrincipal === carta.habitatPrincipal))
    }

    const imagemClima = visuaisClimaticos[estado.clima]?.imagem
    if (estado.fase === 'preparacao' && estado.preparacao) return <MesaAberta
        recebidas={estado.preparacao.maoJogador} oferta={estado.preparacao.ofertaJogador}
        ids={escolhidas} limite={3} alternar={id => setEscolhidas(atual => alternarCartaDaEscolha(atual, id, 3))}
        iniciar={confirmarInicioDuelo} voltar={aoVoltar} ocupada={iniciando} erro={erro}>
        <fieldset disabled={iniciando} className="mesa-dificuldade" aria-label="Dificuldade da SábIA">
                    <legend>Dificuldade da SábIA</legend>
                    <div className="mesa-dificuldade-opcoes">{NIVEIS_SABIA.map(nivel =>
                        <label key={nivel.id} className={estado.dificuldade === nivel.id ? 'mesa-dificuldade-ativa' : ''}>
                            <input type="radio" name="dificuldade-sabia" value={nivel.id} checked={(estado.dificuldade ?? 'dificil') === nivel.id}
                                onChange={() => setEstado(atual => escolherDificuldadeIA(atual, nivel.id))} />
                            <span>{nivel.nome}</span>
                        </label>)}</div>
                </fieldset>
    </MesaAberta>
    return <main ref={raiz} inert={!!jogador?.ofertaHabitat.length || !!estado.expulsaoPendente || !!avisoNovoClima} className={`duelo-ia-tela ${partidaAtiva ? 'duelo-ia-em-jogo mesa-jogo' : ''} ${estado.fase === 'resultado' ? 'duelo-ia-resultado' : ''}`} style={!partidaAtiva && estado.fase !== 'resultado' && imagemClima ? { backgroundImage: `linear-gradient(#18251a33,#18251a55), url('${imagemClima}')` } : undefined} onClick={(evento) => {
        if (!partidaAtiva || trocaAtiva) return
        const alvo = evento.target
        if (alvo instanceof Element && alvo.closest('.carta-com-detalhes, .mesa-sabia, .ecossistema-sabia')) return
        setSelecionada(null)
        setMovimento(null)
    }}>
        {partidaAtiva && <div key={estado.clima} className="paisagem-fundo clima-fundo-transicao" aria-hidden="true"><img src={imagemClima} alt="" /></div>}
        <div className={`duelo-ia-conteudo ${partidaAtiva ? 'caderno-jogo' : ''}`}>
            <header className="duelo-ia-topo"><div><p>PARTIDA LIVRE · SEM RANKING</p><h1>Duelo contra SábIA</h1></div>
                <div className="duelo-ia-topo-acoes"><button className="botao-retorno" type="button" onClick={aoVoltar}>← Voltar</button>
                    {estado.fase !== 'resultado' && <button type="button" onClick={() => { setEstado(iniciarDuelo(cartasCaatinga, Math.random, estado.dificuldade)); setEscolhidas([]); setSelecionada(null); setFaixasPorCarta({}); setFaixasAguardando({}); setErro('') }}>Nova partida</button>}</div></header>
            {erro && <div className="modal-alerta-efeito-campo duelo-aviso-ia duelo-aviso-erro"><section className="dialogo-alerta-efeito-campo" role="alertdialog" aria-modal="true" aria-labelledby="duelo-titulo-aviso-erro"><div className="duelo-aviso-miolo"><span className="duelo-aviso-selo" aria-hidden="true">!</span><div className="duelo-aviso-texto"><span className="sobretitulo-alerta-efeito-campo">AÇÃO INDISPONÍVEL</span><h2 id="duelo-titulo-aviso-erro">Não foi possível fazer a jogada</h2><p>{erro}</p></div></div><footer className="duelo-aviso-rodape"><button className="botao-continuar-alerta-efeito" type="button" onClick={() => setErro('')}>Entendi</button></footer></section></div>}

            {partidaAtiva && <>
                <div className="duelo-estado-partida"><strong>{estado.vez === 'jogador' ? 'Seu turno' : 'Turno da SábIA'}</strong><span>SábIA: {NIVEIS_SABIA.find(nivel => nivel.id === (estado.dificuldade ?? 'dificil'))?.nome} · Seu baralho: {cartasNoBaralho(estado, 'jogador')} · SábIA: {cartasNoBaralho(estado, 'ia')}</span></div>
                <IndicadoresMesa
                    aoVoltar={aoMenuPrincipal}
                    aoNovaPartida={() => {
                        setPausado(false)
                        setEstado(iniciarDuelo(cartasCaatinga, Math.random, estado.dificuldade))
                        setEscolhidas([])
                        setSelecionada(null)
                        setMovimento(null)
                        setTroca([])
                        setTrocaAtiva(false)
                        setTrocaClimaAtiva(false)
                        setAvisoEnergia(null)
                        setErro('')
                        setAvisoIa(null)
                        setFaixasPorCarta({})
                        setFaixasAguardando({})
                    }}
                    pontosSabia={pontuacaoAtual(ia, estado.clima)}
                    parcialSabia={pontuacaoAtual(ia, estado.clima) - ia.pontos}
                    abrirSabia={() => {
                        setVendoSabia(true)
                        janelaSabia.current?.showModal()
                    }}
                    objetivo={<>
                        <ProgressoObjetivoSolo desafio={{ oferta: [], escolhido: jogador.desafio, progresso: jogador.desafio ? progressoObjetivo(jogador, estado.clima) : 0, cumprido: !!jogador.desafio && progressoObjetivo(jogador, estado.clima) >= jogador.desafio.meta, resultados: jogador.resultadosDesafios.map(r => ({ ...r, cumprido: r.ajuste > 0 })) }} limite={12} />
                    </>}
                    clima={ROTULOS_CLIMA[estado.clima] ?? estado.clima} evento={estado.clima}
                    aoPausar={setPausado}
                    turno={estado.rodada} limite={12} pontos={pontuacaoAtual(jogador, estado.clima)}
                    parcial={pontuacaoAtual(jogador, estado.clima) - jogador.pontos}
                    energia={jogador.energia} ganhoPorTurno={1 + energiaDeGrupos(jogador)}
                />
                <dialog ref={janelaSabia} className="janela-caderno ecossistema-sabia" aria-labelledby="titulo-ecossistema-sabia"
                    onClose={() => setVendoSabia(false)}>
                    <button type="button" className="fechar-caderno" aria-label="Fechar ecossistema da SábIA"
                        onClick={() => janelaSabia.current?.close()}>×</button>
                    <h2 id="titulo-ecossistema-sabia">Ecossistema da SábIA</h2>
                    <span className="placar-painel-sabia" aria-label={`Pontuação geral da SábIA: ${pontuacaoAtual(ia, estado.clima)}`}>
                        <small>SábIA</small> <strong>{pontuacaoAtual(ia, estado.clima)}</strong>
                    </span>
                    {vendoSabia && <Ecossistema titulo="Cartas em campo da SábIA" participante={ia}
                        clima={estado.clima} ativo={false} selecionada={null} />}
                </dialog>

                {estado.vez === 'ia' ? <>
                    <Ecossistema titulo="Ecossistema da SábIA" participante={ia} clima={estado.clima} ativo={false} selecionada={null} />
                    <section className="duelo-espera-ia" role="status"><strong>Vez da SábIA</strong><span>SábIA está escolhendo sua jogada…</span></section>
                </> : <>
                <Ecossistema titulo="Seu ecossistema" participante={jogador} clima={estado.clima} ativo={!trocaAtiva && jogador.acoes > 0 && !colocando && !jogador.climaTrocaPendente && !jogador.ofertaHabitat.length} editavel={!trocaAtiva} selecionada={selecionada} movimento={movimento} efeitoColocacao={efeitoColocacao} efeitoPredacao={efeitoPredacao} faixasBonus={faixasPorCarta} aguardandoAvisos={!!jogador.ofertaHabitat.length || !!jogador.climaTrocaPendente} avisoEnergia={avisoEnergia}
                    aoEspaco={posicao => selecionada && void baixarCopia(selecionada, posicao)}
                    aoSoltar={(tipo, posicao, idCopia) => { const copia = jogador.mao.find(c => c.idDaCopia === idCopia && c.carta.tipo === tipo); if (copia) void baixarCopia(copia, posicao) }}
                    aoRemover={entrada => executar(() => removerCarta(estado, 'jogador', entrada.copia.idDaCopia))}
                    aoMover={(tipo, origem, destino) => destino === undefined ? (setMovimento(atual => atual?.tipo === tipo && atual.origem === origem ? null : { tipo, origem }), setSelecionada(null)) : executar(() => moverCarta(estado, 'jogador', tipo, origem, destino))} />
                <section className="duelo-painel-jogador area-mao">

                    <div className="mesa-comandos">
                        {selecionada && !trocaAtiva && jogador.acoes > 0 && (
                            <div className="acoes-carta-mao" aria-label={`Ações para ${selecionada.carta.nome}`}>
                                <button className="botao botao-descartar" type="button" onClick={() => executar(() => descartarDaMao(estado, 'jogador', selecionada.idDaCopia))}>Descartar · + 1 de energia</button>
                                {jogador.animais.filter((entrada): entrada is CartaDueloCampo => !!entrada && !!regrasPredacao[entrada.carta.id]?.presas.includes(selecionada.carta.id)).map(entrada => <button className="botao botao-predacao" type="button" key={entrada.copia.idDaCopia} onClick={() => { executar(() => alimentarPredador(estado, 'jogador', entrada.copia.idDaCopia, selecionada.idDaCopia, regrasPredacao)); setEfeitoPredacao({ id: entrada.carta.id, momento: Date.now() }) }}>Alimentar {entrada.carta.nome}</button>)}
                            </div>
                        )}
                        <div className="mesa-acoes" aria-label="Objetivos e ações da mão">
                            <button className="botao botao-comprar" title="Comprar carta · 1 energia" type="button" disabled={trocaAtiva || !!jogador.climaTrocaPendente || jogador.acoes < 1 || jogador.energia < 1 || jogador.mao.length >= 8 || cartasNoBaralho(estado, 'jogador') === 0} onClick={() => executar(() => comprarCarta(estado, 'jogador'))}><img src="/icones/mesa-comprar.png" alt="" /><span className="texto-comprar-carta"><b>Comprar</b></span></button>
                            <button className={`botao botao-trocar-cartas ${trocaAtiva ? 'troca-manual-ativa' : ''}`} type="button" aria-label={trocaAtiva ? troca.length === 2 ? 'Confirmar troca de duas cartas por uma' : 'Cancelar seleção da troca' : 'Trocar duas cartas por uma'} disabled={!!jogador.climaTrocaPendente || (!trocaAtiva && (jogador.trocaUsada || jogador.acoes < 1 || jogador.mao.length < 2 || cartasNoBaralho(estado, 'jogador') === 0))} onClick={() => trocaAtiva ? troca.length === 2 ? executar(() => trocarCartas(estado, 'jogador', troca)) : (setTrocaAtiva(false), setTroca([])) : (setTrocaAtiva(true), setTroca([]), setMovimento(null), setSelecionada(null))}><img src="/icones/mesa-trocar.png" alt="" /><span className="texto-troca-manual"><b>{trocaAtiva ? troca.length === 2 ? 'Confirmar troca' : 'Cancelar troca' : 'Trocar'}</b></span></button>
                            <button className="botao botao-passar" type="button" disabled={!!jogador.ofertaDesafios.length || !!jogador.ofertaHabitat.length || !!jogador.climaTrocaPendente || trocaAtiva} onClick={() => executar(() => passarTurno(estado, 'jogador', Math.random, regrasPredacao, false))}><span aria-hidden="true">▶</span><span>{jogador.acoes ? 'Passar turno' : 'Encerrar turno'}</span></button>
                        </div>
                    </div>

                    {jogador.ofertaDesafios.length > 0 && !avisoIa && !avisoNovoClima && <EscolhaObjetivoSolo bloco={estado.bloco} oferta={jogador.ofertaDesafios} ocupada={false} erro={erro} aoEscolher={id => executar(() => escolherDesafio(estado, 'jogador', id))} />}
                    {jogador.climaTrocaPendente > 0 && <p className="duelo-instrucao">Chuva fora de época: sua mão está cheia. Você pode trocar duas cartas sem gastar energia ou recusar.</p>}
                    <div className={`navegacao-mao ${trocaAtiva ? 'modo-troca-mao' : ''}`}><div className="fileira-mao">{jogador.mao.map((c, indice) => <div style={posicaoNoLeque(indice, jogador.mao.length)} key={c.idDaCopia} data-id-copia-mao={c.idDaCopia} className={`carta-mao-com-acoes ${trocaAtiva ? troca.includes(c.idDaCopia) ? 'carta-troca-escolhida' : 'carta-troca-disponivel' : ''}`}><CartaDoDuelo copia={c} realce={realceDuelo(c)} selecionada={trocaAtiva ? troca.includes(c.idDaCopia) : selecionada?.idDaCopia === c.idDaCopia} aoArrastar={jogador.acoes > 0 && !trocaAtiva ? evento => evento.dataTransfer.setData('text/plain', c.idDaCopia) : undefined} aoClicar={jogador.ofertaHabitat.length || (jogador.climaTrocaPendente && !trocaAtiva) || (!jogador.climaTrocaPendente && jogador.acoes < 1) ? undefined : () => {
                        if (trocaAtiva) { flushSync(() => setTroca(atual => atual.includes(c.idDaCopia) ? atual.filter(id => id !== c.idDaCopia) : atual.length < 2 ? [...atual, c.idDaCopia] : atual)); return }
                        setAvisoEnergia(null); setMovimento(null); setSelecionada(atual => atual?.idDaCopia === c.idDaCopia ? null : c)
                    }} />{trocaAtiva && troca.includes(c.idDaCopia) && <span className="marca-carta-troca" title={`Carta ${troca.indexOf(c.idDaCopia) + 1} da troca · ${troca.length} de 2 selecionadas`}><span aria-hidden="true">✓</span> {troca.indexOf(c.idDaCopia) + 1}/2</span>}</div>)}</div></div>
                    <div className="duelo-acoes duelo-acoes-secundarias">{jogador.ofertaHabitat.length > 0 ? <span>Escolha uma carta gratuita da oferta acima para continuar.</span> : jogador.climaTrocaPendente > 0 ? <>
                        {!trocaClimaAtiva ? <button type="button" disabled={cartasNoBaralho(estado, 'jogador') === 0} onClick={() => { setTrocaClimaAtiva(true); setTrocaAtiva(true); setTroca([]) }}>Trocar duas cartas</button>
                            : <><button type="button" disabled={troca.length !== 2} onClick={() => executar(() => resolverTrocaClima(estado, 'jogador', troca))}>Confirmar troca climática</button><button type="button" onClick={() => { setTrocaClimaAtiva(false); setTrocaAtiva(false); setTroca([]) }}>Cancelar seleção</button></>}
                        <button type="button" onClick={() => executar(() => resolverTrocaClima(estado, 'jogador'))}>Recusar troca</button>
                    </> : null}</div>
                </section>
                </>}
                {avisoIa && <div className="modal-alerta-efeito-campo duelo-aviso-ia"><section className="dialogo-alerta-efeito-campo" role="dialog" aria-modal="true" aria-labelledby="duelo-titulo-aviso-ia">
                    <img className="duelo-aviso-paisagem" src="/duelo/aviso-passagem-turno.png" alt="" aria-hidden="true" />
                    <div className="duelo-aviso-texto"><h2 id="duelo-titulo-aviso-ia">Sua vez</h2><p>A SábIA passou o turno.</p></div>
                    <button className="botao-continuar-alerta-efeito" type="button" autoFocus onClick={() => setAvisoIa(null)}>Continuar <span aria-hidden="true">›</span></button>
                </section></div>}
            </>}

            {jogador?.ofertaHabitat.length && !avisoNovoClima ? createPortal(
                <div className="modal-escolha-habitat" role="presentation">
                    <section className="dialogo-escolha-habitat" role="dialog" aria-modal="true" aria-labelledby="titulo-escolha-habitat-duelo" aria-describedby="descricao-escolha-habitat-duelo">
                        <span className="sobretitulo-escolha-habitat">SINERGIA DE HABITAT</span>
                        <h2 id="titulo-escolha-habitat-duelo">Uma nova descoberta</h2>
                        <p id="descricao-escolha-habitat-duelo">
                            Você reuniu três cartas de habitat principal <strong>{jogador.habitatPendente}</strong>.
                            Escolha uma das cartas reveladas para acrescentar à sua mão. As outras voltarão ao monte, que será embaralhado.
                        </p>
                        <div className="opcoes-escolha-habitat" aria-label="Escolha uma carta">
                            {jogador.ofertaHabitat.map(copia => <div className="opcao-escolha-habitat" key={copia.idDaCopia}>
                                <CartaVisual carta={copia.carta} custo={copia.carta.custo} pontos={copia.carta.pontosBase}
                                    aoSelecionar={() => executar(() => escolherCartaHabitat(estado, 'jogador', copia.idDaCopia))} />
                            </div>)}
                        </div>
                        <p className="nota-escolha-habitat">Esta escolha acontece uma vez por habitat durante a partida.</p>
                    </section>
                </div>, document.body,
            ) : null}

            {partidaAtiva && estado.expulsaoPendente && createPortal(
                <div className="modal-escolha-habitat modal-expulsao-predador" role="presentation">
                    <section className="dialogo-escolha-habitat" role="dialog" aria-modal="true" aria-labelledby="titulo-expulsao-predador" aria-describedby="descricao-expulsao-predador">
                        <span className="sobretitulo-escolha-habitat">PREDADOR NO ECOSSISTEMA</span>
                        <h2 id="titulo-expulsao-predador">Escolha uma presa para fugir</h2>
                        <p id="descricao-expulsao-predador">A entrada de {cartasCaatinga.find(carta => carta.id === estado.expulsaoPendente?.idPredador)?.nome ?? 'um predador'} afeta uma presa no ecossistema da SábIA. A carta escolhida vai para o descarte; ela não será usada para alimentar o predador.</p>
                        <div className="opcoes-escolha-habitat" aria-label="Escolha uma carta da SábIA para descartar">
                            {ia.animais.filter((entrada): entrada is CartaDueloCampo => !!entrada && estado.expulsaoPendente!.opcoes.includes(entrada.copia.idDaCopia)).map(entrada => <div className="opcao-escolha-habitat" key={entrada.copia.idDaCopia}>
                                <CartaVisual carta={entrada.carta} custo={entrada.carta.custo} pontos={pontosCarta(ia, entrada, estado.clima)}
                                    aoSelecionar={() => executar(() => resolverExpulsaoPredador(estado, entrada.copia.idDaCopia))} />
                            </div>)}
                        </div>
                    </section>
                </div>, document.body,
            )}

            {partidaAtiva && avisoBloco && !avisoIa && !avisoNovoClima && createPortal(
                <AvisoDeTurno aviso={avisoBloco} imagem={imagemClima} rotulo="Duelo contra SábIA · Fim do bloco" />, document.body,
            )}
            {partidaAtiva && avisoNovoClima && createPortal(
                <section className="aviso-novo-clima" role="dialog" aria-modal="true" aria-labelledby="titulo-novo-clima-duelo"
                    style={{ zIndex: 3000, backgroundImage: `linear-gradient(90deg, rgba(12,24,19,.78), rgba(12,24,19,.34) 66%, rgba(12,24,19,.54)), linear-gradient(0deg, rgba(12,24,19,.58), transparent 62%), url('${visuaisClimaticos[avisoNovoClima]?.imagem ?? '/caatinga-entardecer-otimizado.webp'}')`, backgroundPosition: `center, center, ${visuaisClimaticos[avisoNovoClima]?.posicao ?? 'center'}` }}>
                    <div className="aviso-clima-conteudo">
                        <header className="aviso-clima-cabecalho"><span className="sobretitulo">NOVO BLOCO · BLOCO {estado.bloco}</span><h2 id="titulo-novo-clima-duelo">{ROTULOS_CLIMA[avisoNovoClima] ?? avisoNovoClima}</h2></header>
                        <div className="aviso-clima-informacoes">
                            <article className="aviso-clima-cartao"><h3>Efeitos nas cartas</h3><p>{efeitosEventos[avisoNovoClima] ?? 'Um novo evento climático está ativo neste bloco.'}</p></article>
                            <article className="aviso-clima-cartao"><h3>Espaços afetados</h3><p>No seu ecossistema: {jogador.campos.vegetacao.length} de vegetação e {jogador.campos.animais.length} de animais. Os espaços afetados estão destacados no tabuleiro.</p></article>
                        </div>
                        <button className="botao botao-ambar aviso-clima-continuar" type="button" autoFocus onClick={() => { setAvisoNovoClima(null); setAvisoIa(null) }}>Começar novo turno</button>
                    </div>
                </section>, document.body,
            )}

            {estado.fase === 'resultado' && jogador && ia && <>
                {recompensaResultado && <div className={`duelo-recompensa-final ${recompensaResultado === 'pendente' || (typeof recompensaResultado !== 'string' && !recompensaResultado.sincronizado) ? 'duelo-recompensa-pendente' : ''}`} role="status" aria-live="polite">{textoRecompensaDuelo(recompensaResultado)}</div>}
                <ResultadoDuelo estado={estado} jogador={jogador} ia={ia} aoVoltar={aoVoltar} aoJogarNovamente={() => { setEstado(iniciarDuelo(cartasCaatinga, Math.random, estado.dificuldade)); setEscolhidas([]); setFaixasPorCarta({}); setFaixasAguardando({}) }} />
            </>}
        </div>
    </main>
}
