import type { ConfiguracaoPartidaHistoria } from '../tipos/CampanhaHistoria'
import type { EstadoJogoSolo } from '../tipos/Carta'
import { bonusPontosHabitat } from './efeitoHabitat.ts'

export type PersonagemHistoria = {
    id: string
    nome: string
    funcao: 'Ambientalista' | 'Agente do ICV' | 'Cientista'
    bonus: string
}

export const personagensHistoria: PersonagemHistoria[] = [
    { id: 'potira', nome: 'Potira', funcao: 'Ambientalista', bonus: 'Começa com 5 de energia e recebe +2 pontos por combo entre vegetações.' },
    { id: 'joana', nome: 'Joana', funcao: 'Agente do ICV', bonus: 'Escolhe uma carta adicional na preparação.' },
    { id: 'renato', nome: 'Renato', funcao: 'Agente do ICV', bonus: 'Escolhe uma carta adicional na preparação.' },
    { id: 'helena', nome: 'Helena', funcao: 'Cientista', bonus: 'Recebe +1 energia por turno.' },
    { id: 'antonio', nome: 'Antônio', funcao: 'Cientista', bonus: 'Recebe +1 energia por turno.' },
]

export const personagemPadraoPorMissao: Record<string, string> = {
    'missao-1': 'potira', 'missao-2': 'joana', 'missao-3': 'renato',
    'missao-4': 'helena', 'missao-5': 'antonio',
    'missao-6': 'potira', 'missao-7': 'potira', 'missao-8': 'helena', 'missao-9': 'joana',
    'missao-10': 'potira', 'missao-11': 'helena', 'missao-12': 'potira', 'missao-13': 'renato',
    'missao-14': 'helena', 'missao-15': 'potira', 'missao-16': 'joana', 'missao-17': 'potira',
    'missao-18': 'potira', 'missao-19': 'helena',
}

export function personagensDisponiveis(missao: string): PersonagemHistoria[] {
    const ids = ['missao-8', 'missao-14'].includes(missao) ? ['helena', 'antonio']
        : missao === 'missao-9' ? ['joana', 'renato']
            : ['missao-12', 'missao-17', 'missao-18'].includes(missao) ? ['potira'] : null
    return ids ? personagensHistoria.filter((p) => ids.includes(p.id)) : personagensHistoria
}

const paresCombo: [string, string][] = [
    ['marmeleiro-preto','jurema-preta'],
    ['jacucaca','juazeiro'], ['jacucaca','mandacaru'], ['juazeiro','soldadinho-do-araripe'],
    ['moco','xique-xique'], ['moco','facheiro'], ['facheiro','morcego-beija-flor'], ['mandacaru','morcego-beija-flor'],
    ['periquito-da-caatinga','umbuzeiro'], ['periquito-da-caatinga','oiticica'],
    ['periquito-cara-suja','quixabeira'], ['periquito-cara-suja','carnauba'], ['capivara','cagado'],
    ['capivara','ingazeiro-de-margem'], ['cagado','curimata-pacu'], ['soldadinho-do-araripe','ingazeiro-de-margem'],
    ['guigo-da-caatinga','licuri'], ['guigo-da-caatinga','oiticica'], ['quati','umbuzeiro'],
    ['veado-catingueiro','faveleira'], ['veado-catingueiro','marmeleiro-preto'],
    ['marmeleiro-preto','abelha-jandaira'], ['abelha-jandaira','catingueira'],
    ['arara-azul-de-lear','quipa'], ['arara-azul-de-lear','coroa-de-frade'],
    ['ararinha-azul','licuri'], ['ararinha-azul','quixabeira'], ['licuri','guigo-da-caatinga'],
    ['quixabeira','periquito-cara-suja'], ['carnauba','sagui'], ['cutia','maracuja-do-mato'],
    ['caititu','maracuja-do-mato'],
]

export function contarTurnosHistoria(estado: EstadoJogoSolo): number {
    let turnos = estado.turnoNoBloco
    for (let bloco = 1; bloco < estado.blocoAtual; bloco++) turnos += bloco === 1 || bloco === 4 ? 8 : 7
    return turnos
}

export function combosAtivosHistoria(estado: EstadoJogoSolo): string[] {
    const ids = new Set([
        ...estado.vegetacaoEmCampo.map((carta) => carta.idCarta),
        ...estado.animaisEmCampo.map((carta) => carta.idCarta),
    ])
    const combos = new Set<string>()
    for (const [a, b] of paresCombo) if (ids.has(a) && ids.has(b)) combos.add([a, b].sort().join('+'))
    if (estado.vegetacaoEmCampo.length === 2) {
        const [a, b] = estado.vegetacaoEmCampo
        const habitatsComuns = a.carta.habitatPrincipal !== null && a.carta.habitatPrincipal === b.carta.habitatPrincipal
        const comboForte = [a.idCarta, b.idCarta].includes('pereiro') && [a.idCarta, b.idCarta].includes('faveleira')
        if (habitatsComuns || comboForte) combos.add([a.idCarta, b.idCarta].sort().join('+'))
    }
    if (estado.eventoClimaticoAtual === 'SECA_FORTE') {
        for (const animal of estado.animaisEmCampo) for (const planta of estado.vegetacaoEmCampo) {
            const camposAfetados = estado.camposAnimaisAfetados?.includes(animal.posicao) && estado.camposVegetacaoAfetados?.includes(planta.posicao)
            if (camposAfetados && animal.carta.climas.includes('Seca') && planta.carta.climas.includes('Seca')) {
                combos.add(`seca:${animal.idCarta}+${planta.idCarta}`)
            }
        }
    }
    if (estado.eventoClimaticoAtual === 'TEMPORAL') {
        for (const planta of estado.vegetacaoEmCampo) if (planta.carta.climas.includes('Chuva')) combos.add(`temporal:${planta.idCarta}`)
    }
    const peixesPresentes = estado.animaisEmCampo.some((animal) => ['curimata-pacu', 'piau', 'traira', 'pira-tamandua'].includes(animal.idCarta))
    if (peixesPresentes && ids.has('lontra-neotropical')) combos.add('lontra+peixes')
    return [...combos]
}

function comboVegetalAtivo(estado: EstadoJogoSolo): boolean {
    if (estado.vegetacaoEmCampo.length !== 2) return false
    const ids = estado.vegetacaoEmCampo.map((planta) => planta.idCarta).sort()
    return combosAtivosHistoria(estado).includes(ids.join('+'))
}

export type ObjetivoHistoria =
    | { tipo: 'meta'; rotulo: string; atual: number; total: number; unidade?: string }
    | { tipo: 'condicao'; rotulo: string; concluida: boolean; textoEstado: readonly [string, string] }
    | { tipo: 'nota'; texto: string }

export type ProgressoObjetivosHistoria = { objetivos: ObjetivoHistoria[]; linhas: string[]; combosAtivos: number; pontuacao: number; turnos: number }

const meta = (rotulo: string, atual: number, total: number, unidade?: string): ObjetivoHistoria =>
    ({ tipo: 'meta', rotulo, atual, total, unidade })
const condicao = (rotulo: string, concluida: boolean, textoEstado: readonly [string, string] = ['sim', 'não']): ObjetivoHistoria =>
    ({ tipo: 'condicao', rotulo, concluida, textoEstado })
const nota = (texto: string): ObjetivoHistoria => ({ tipo: 'nota', texto })

function descreverObjetivo(objetivo: ObjetivoHistoria): string {
    if (objetivo.tipo === 'nota') return objetivo.texto
    if (objetivo.tipo === 'condicao') return `${objetivo.rotulo}: ${objetivo.textoEstado[objetivo.concluida ? 0 : 1]}`
    return `${objetivo.rotulo}: ${objetivo.atual}/${objetivo.total}${objetivo.unidade ? ' ' + objetivo.unidade : ''}`
}
export type ResultadoMissaoHistoria = { venceu: boolean; motivo: string; pontuacao: number }

export function bonusHabitatPorCarta(estado: EstadoJogoSolo, habitatPrincipal: string | null | undefined): number {
    if (!habitatPrincipal) return 0
    const quantidade = [...estado.vegetacaoEmCampo, ...estado.animaisEmCampo]
        .filter((item) => item.carta.habitatPrincipal === habitatPrincipal).length
    return bonusPontosHabitat(quantidade)
}

export function pontosHabitatNoBloco(estado: EstadoJogoSolo): number {
    return [...estado.vegetacaoEmCampo, ...estado.animaisEmCampo]
        .reduce((total, item) => total + bonusHabitatPorCarta(estado, item.carta.habitatPrincipal), 0)
}

export function pontuacaoAtual(estado: EstadoJogoSolo): number {
    return estado.pontuacaoGeral + estado.pontuacaoParcial
        + (estado.jogoConcluido ? 0 : pontosHabitatNoBloco(estado))
}

export function progressoMissaoHistoria(config: ConfiguracaoPartidaHistoria, estado: EstadoJogoSolo): ProgressoObjetivosHistoria {
    const campos = estado.vegetacaoEmCampo.length + estado.animaisEmCampo.length
    const pontuacao = pontuacaoAtual(estado)
    const turnos = contarTurnosHistoria(estado)
    const combos = combosAtivosHistoria(estado)
    const cartas = [...estado.vegetacaoEmCampo, ...estado.animaisEmCampo]
    const habitat = (nome: string) => cartas.filter((c) => c.carta.habitatPrincipal === nome).length
    const habitatVegetacao = (nome: string) => estado.vegetacaoEmCampo.filter((carta) => carta.carta.habitatPrincipal === nome).length
    const serra = estado.progressoSerra
    const proximoAvistamento = (serra?.turnoProximoEvento ?? 0) - turnos
    const conclusaoMaisCedo = serra?.turnoMinimoParaConcluirCacadas
    const predadores = new Set(['carcara', 'cascavel', 'cobra-coral', 'coruja-buraqueira', 'gato-mourisco', 'gaviao-caboclo', 'jaguatirica', 'jiboia-da-caatinga', 'lontra-neotropical', 'mao-pelada', 'onca-parda', 'seriema', 'suindara', 'traira'])
    const predadorPresente = estado.animaisEmCampo.some(a => predadores.has(a.idCarta))
    const afetadasVeg = estado.vegetacaoEmCampo.filter(c => (estado.camposVegetacaoAfetados ?? []).includes(c.posicao))
    const afetadosAni = estado.animaisEmCampo.filter(c => (estado.camposAnimaisAfetados ?? []).includes(c.posicao))
    const animaisRochaEmCamposSecos = afetadosAni.filter(c => c.carta.habitats.includes('Rocha')).length
    const vegetacaoCompativelEmCampoSeco = afetadasVeg.some(c => c.carta.habitats.some(h => ['Rocha', 'Arbustos'].includes(h)))
    const habitatsCompativeisNaCheia = afetadosAni.some(animal =>
        animal.carta.habitats.some(habitat => afetadasVeg.some(planta => planta.carta.habitats.includes(habitat))),
    )
    const plantasArboreasOuArbustivas = estado.vegetacaoEmCampo.filter(c => ['Árvores', 'Arbustos'].includes(c.carta.habitatPrincipal ?? '')).length
    const animaisDeCampoAberto = estado.animaisEmCampo.filter(c => c.carta.habitatPrincipal === 'Campo aberto').length
    const porMissao: Record<string, ObjetivoHistoria[]> = {
        'missao-6': [meta('Habitat Rocha', habitat('Rocha'), 3), meta('Pontuação', pontuacao, 40)],
        'missao-7': [meta('Habitat Água', habitat('Água'), 2), meta('Habitat Árvores', habitat('Árvores'), 2), meta('Pontuação', pontuacao, 35)],
        'missao-8': [
            meta('Observações', serra?.observacoesConcluidas ?? 0, 2),
            meta('Pontuação', pontuacao, 35),
            (serra?.observacoesConcluidas ?? 0) >= 1 && estado.eventoClimaticoAtual === 'PRIMEIRAS_CHUVAS'
                ? nota('Aguardando Seca Forte no turno 16')
                : meta('Sequência atual', serra?.turnosObservacao ?? 0, 3, 'turnos'),
        ],
        'missao-9': [
            meta('Rodadas de incêndio contidas', serra?.rodadasContidas ?? 0, 2),
            meta('Animais de Rocha nos campos secos', animaisRochaEmCamposSecos, 2),
            condicao('Vegetação de Rocha/Arbustos no campo seco', vegetacaoCompativelEmCampoSeco, ['1/1', '0/1']),
        ],
        'missao-1': [meta('Campos ocupados', campos, 6), meta('Pontuação', pontuacao, 25)],
        'missao-2': [meta('Armazenamentos renováveis', estado.progressoSerra?.armazenamentosEnergia ?? 0, 3), nota(`Energia disponível: ${estado.energia}`), meta('Pontuação', pontuacao, 30)],
        'missao-3': [
            meta('Animais de campo aberto', estado.animaisEmCampo.filter((a) => a.carta.habitats.includes('Campo aberto')).length, 3),
            condicao('Vegetação de Arbustos ou Rocha', estado.vegetacaoEmCampo.some((p) => p.carta.habitats.some((h) => h === 'Arbustos' || h === 'Rocha')), ['presente', 'ausente']),
            meta('Pontuação', pontuacao, 30),
        ],
        'missao-4': [
            condicao('Onça-parda no ecossistema', estado.animaisEmCampo.some((a) => a.idCarta === 'onca-parda')),
            meta('Alimentações da Onça-parda', estado.animaisEmCampo.find((a) => a.idCarta === 'onca-parda')?.alimentacoes ?? 0, 4),
            condicao('Combo de vegetação', comboVegetalAtivo(estado), ['ativo', 'inativo']),
            meta('Pontuação', pontuacao, 40),
        ],
        'missao-5': [
            meta('Rota A · combos distintos', combos.length, 2),
            condicao('Rota B · combo ativo', combos.length > 0),
            condicao('Rota B · predador com 4 alimentações no ecossistema', estado.animaisEmCampo.some((a) => a.alimentacoes >= 4)),
        ],
        'missao-10': [meta('Campos ocupados', campos, 6), meta('Vegetação de Arbustos/Rocha', habitatVegetacao('Arbustos') + habitatVegetacao('Rocha'), 2), condicao('Predador presente', predadorPresente)],
        'missao-11': [
            condicao('Vegetação com clima Chuva', estado.vegetacaoEmCampo.some(carta => carta.carta.climas.includes('Chuva')), ['1/1', '0/1']),
            condicao('Animais ligados à Água', estado.animaisEmCampo.some(carta => carta.carta.habitats.includes('Água')), ['1/1', '0/1']),
            meta('Pontuação', pontuacao, 35),
        ],
        'missao-12': [
            meta('Vegetação nos campos da Cheia', afetadasVeg.length, 2),
            meta('Animais nos campos da Cheia', afetadosAni.length, 2),
            condicao('Compatibilidade entre habitats', habitatsCompativeisNaCheia),
            meta('Pontuação', pontuacao, 45),
        ],
        'missao-13': [condicao('Predador de peixes no ecossistema', estado.animaisEmCampo.some(a => ['traira', 'lontra-neotropical'].includes(a.idCarta))), meta('Alimentações do mesmo predador', Math.max(0, ...estado.animaisEmCampo.filter(a => ['traira', 'lontra-neotropical'].includes(a.idCarta)).map(a => a.alimentacoes)), 3), condicao('Combo de vegetação', comboVegetalAtivo(estado), ['ativo', 'inativo']), meta('Pontuação', pontuacao, 40)],
        'missao-14': [
            meta('Caçadas concluídas', serra?.rodadasContidas ?? 0, 4),
            meta('Pontuação', pontuacao, 30),
            serra?.faseIncendio === 'AVISO'
                ? nota('Serpente avistada · caçada disponível')
                : proximoAvistamento > 0
                    ? nota(`Próxima caçada em ${proximoAvistamento} ${proximoAvistamento === 1 ? 'turno' : 'turnos'}`)
                    : nota('Aguardando avistamento'),
            ...(conclusaoMaisCedo != null ? [
                nota(`Turnos até o limite: ${Math.max(0, config.limiteTurnos - turnos)}`),
                nota(`Turnos mínimos para concluir: ${Math.max(0, conclusaoMaisCedo - turnos)}`),
            ] : []),
        ],
        'missao-15': [meta('Campos ocupados', campos, 6), meta('Vegetação de Arbustos/Rocha', habitatVegetacao('Arbustos') + habitatVegetacao('Rocha'), 2), condicao('Predador presente', predadorPresente), meta('Pontuação', pontuacao, 30)],
        'missao-16': [meta('Focos contidos', serra?.rodadasContidas ?? 0, 3), meta('Pontuação', pontuacao, 50)],
        'missao-17': [meta('Vegetação de Árvores/Arbustos', plantasArboreasOuArbustivas, 2), meta('Animais de Campo aberto', animaisDeCampoAberto, 3), meta('Pontuação', pontuacao, 50)],
        'missao-18': [condicao('Predador com três alimentações', estado.animaisEmCampo.some(a => predadores.has(a.idCarta) && a.alimentacoes >= 3)), condicao('Combo de vegetação', comboVegetalAtivo(estado), ['ativo', 'inativo']), meta('Pontuação', pontuacao, 40)],
        'missao-19': [meta('Observações climáticas', serra?.observacoesConcluidas ?? 0, 2), meta('Campos ocupados', campos, 6), meta('Pontuação', pontuacao, 50)],
    }
    const objetivos = porMissao[config.idMissao] ?? []
    return { objetivos, linhas: objetivos.map(descreverObjetivo), combosAtivos: combos.length, pontuacao, turnos }
}

export function avaliarMissaoHistoria(
    config: ConfiguracaoPartidaHistoria,
    estado: EstadoJogoSolo,
    oncaJaEsteveNoEcossistema: boolean,
): ResultadoMissaoHistoria | null {
    const progresso = progressoMissaoHistoria(config, estado)
    if (['missao-6', 'missao-7', 'missao-8', 'missao-9', 'missao-14', 'missao-16', 'missao-19'].includes(config.idMissao)) {
        const serra = estado.progressoSerra
        return serra && (serra.venceu || serra.falhou)
            ? { venceu: serra.venceu, motivo: serra.motivo, pontuacao: progresso.pontuacao }
            : null
    }
    const campos = estado.vegetacaoEmCampo.length + estado.animaisEmCampo.length
    const combos = combosAtivosHistoria(estado)
    const onca = estado.animaisEmCampo.find((a) => a.idCarta === 'onca-parda')
    const predadores = new Set(['carcara', 'cascavel', 'cobra-coral', 'coruja-buraqueira', 'gato-mourisco', 'gaviao-caboclo', 'jaguatirica', 'jiboia-da-caatinga', 'lontra-neotropical', 'mao-pelada', 'onca-parda', 'seriema', 'suindara', 'traira'])
    const predadorPresente = estado.animaisEmCampo.some(a => predadores.has(a.idCarta))
    const afetadasVeg = estado.vegetacaoEmCampo.filter(c => (estado.camposVegetacaoAfetados ?? []).includes(c.posicao))
    const afetadosAni = estado.animaisEmCampo.filter(c => (estado.camposAnimaisAfetados ?? []).includes(c.posicao))
    const habitatsCompativeisNaCheia = afetadosAni.some(animal =>
        animal.carta.habitats.some(habitat => afetadasVeg.some(planta => planta.carta.habitats.includes(habitat))),
    )
    const plantasArboreasOuArbustivas = estado.vegetacaoEmCampo.filter(c => ['Árvores', 'Arbustos'].includes(c.carta.habitatPrincipal ?? '')).length
    const animaisDeCampoAberto = estado.animaisEmCampo.filter(c => c.carta.habitatPrincipal === 'Campo aberto').length
    if (config.idMissao === 'missao-4' && oncaJaEsteveNoEcossistema && !onca) {
        return { venceu: false, motivo: 'A Onça-parda deixou o ecossistema. A missão foi encerrada.', pontuacao: progresso.pontuacao }
    }
    let venceu = false
    if (config.idMissao === 'missao-1') venceu = campos >= 6 && progresso.pontuacao >= 25
    if (config.idMissao === 'missao-2') venceu = (estado.progressoSerra?.armazenamentosEnergia ?? 0) >= 3 && progresso.pontuacao >= 30
    if (config.idMissao === 'missao-3') venceu = progresso.pontuacao >= 30 &&
        estado.animaisEmCampo.filter((a) => a.carta.habitats.includes('Campo aberto')).length >= 3 &&
        estado.vegetacaoEmCampo.some((p) => p.carta.habitats.some((h) => h === 'Arbustos' || h === 'Rocha'))
    if (config.idMissao === 'missao-4') venceu = !!onca && onca.alimentacoes >= 4 && comboVegetalAtivo(estado) && progresso.pontuacao >= 40
    if (config.idMissao === 'missao-5') venceu = combos.length >= 2 ||
        (combos.length >= 1 && estado.animaisEmCampo.some((a) => a.alimentacoes >= 4))
    if (config.idMissao === 'missao-10') venceu = campos === 6 && estado.vegetacaoEmCampo.length === 2 && estado.vegetacaoEmCampo.every(p => ['Arbustos', 'Rocha'].includes(p.carta.habitatPrincipal ?? '')) && predadorPresente
    if (config.idMissao === 'missao-11') venceu = progresso.pontuacao >= 35 && estado.animaisEmCampo.some(a => a.carta.habitats.includes('Água')) && estado.vegetacaoEmCampo.some(p => p.carta.climas.includes('Chuva'))
    if (config.idMissao === 'missao-12') venceu = progresso.pontuacao >= 45 && afetadasVeg.length >= 2 && afetadosAni.length >= 2 && habitatsCompativeisNaCheia
    if (config.idMissao === 'missao-13') venceu = progresso.pontuacao >= 40 && estado.animaisEmCampo.some(a => ['traira', 'lontra-neotropical'].includes(a.idCarta) && a.alimentacoes >= 3) && comboVegetalAtivo(estado)
    if (config.idMissao === 'missao-15') venceu = campos === 6 && estado.vegetacaoEmCampo.length === 2 && estado.vegetacaoEmCampo.every(p => ['Arbustos', 'Rocha'].includes(p.carta.habitatPrincipal ?? '')) && predadorPresente && progresso.pontuacao >= 30
    if (config.idMissao === 'missao-17') venceu = progresso.pontuacao >= 50 && plantasArboreasOuArbustivas >= 2 && animaisDeCampoAberto >= 3
    if (config.idMissao === 'missao-18') venceu = progresso.pontuacao >= 40 && comboVegetalAtivo(estado) && estado.animaisEmCampo.some(a => predadores.has(a.idCarta) && a.alimentacoes >= 3)
    if (venceu) return { venceu: true, motivo: 'Todos os critérios da missão foram cumpridos.', pontuacao: progresso.pontuacao }
    if (estado.jogoConcluido || progresso.turnos >= config.limiteTurnos) {
        return { venceu: false, motivo: `O limite de ${config.limiteTurnos} turnos terminou antes dos critérios serem cumpridos.`, pontuacao: progresso.pontuacao }
    }
    return null
}
