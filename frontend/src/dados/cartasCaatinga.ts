import type {
    Carta,
    ClimaCarta,
    HabitatCarta,
    TipoCarta
} from '../tipos/Carta'
import { regrasPredacao } from './regrasPredacao.ts'

const cartasComColocacaoBonus = new Set(['calango', 'macambira', 'piau', 'cancao', 'junco', 'pau-ferro', 'capim-de-raiz'])
const descricaoColocacaoBonus = 'Ao entrar, concede +1 ação neste turno e renova a troca 2 por 1. Permite jogar em qualquer habitat pelo custo normal.'
const plantasFrutiferas = new Set([
    'licuri', 'juazeiro', 'umbuzeiro', 'mandacaru', 'xique-xique', 'facheiro', 'quipa', 'coroa-de-frade',
    'quixabeira', 'oiticica', 'maracuja-do-mato', 'carnauba',
])
const consumidoresDeFrutos = new Set([
    'arara-azul-de-lear', 'ararinha-azul', 'cutia', 'prea', 'moco', 'guigo-da-caatinga', 'caititu',
    'tatu-peba', 'jacucaca', 'periquito-da-caatinga', 'veado-catingueiro', 'sagui',
])

function criarCartaCaatinga(
    id: string,
    nome: string,
    tipo: TipoCarta,
    habitats: HabitatCarta[],
    climas: ClimaCarta[],
    custo: number,
    pontosBase: number,
    efeito: string | null = null
): Carta {
    const tamanhosMedios: Record<string, number> = {
        'onca-parda': 150,
        prea: 25,
        'guigo-da-caatinga': 32,
        'tatu-bola': 30,
        moco: 30,
        cutia: 56,
        carcara: 56,
        'asa-branca': 34,
        'periquito-da-caatinga': 24,
        'galo-da-campina': 18,
        'arara-azul-de-lear': 73,
        calango: 25,
        cascavel: 70,
        'sapo-cururu': 13,
        'morcego-beija-flor': 6,
    }
    return {
        id,
        nome,
        tipo,
        biomaNatural: 'Caatinga',
        habitats,
        habitatPrincipal: habitats[0] ?? null,
        climas,
        custo,
        pontosBase,
        copiasNoBaralho: 2,
        tamanhoMedioCm: tamanhosMedios[id] ?? 0,
        efeito: regrasPredacao[id]?.resumo ?? efeito ?? (cartasComColocacaoBonus.has(id) ? descricaoColocacaoBonus : null),
        marcadores: [
            ...(plantasFrutiferas.has(id) ? ['Frutífera'] : []),
            ...(consumidoresDeFrutos.has(id) ? ['Consumidor de frutos'] : []),
            ...(id === 'urubu-rei' ? ['Aproveitador'] : []),
        ],
    }
}

const cartasAnimaisCaatinga: Carta[] = [
    criarCartaCaatinga(
        'onca-parda',
        'Onça-parda',
        'Animal',
        ['Árvores'],
        ['Seca'],
        7,
        8,
        'Predação: animal com pelo menos 1 habitat em comum. Presa até 130 cm: +2 pontos; acima de 130 cm: +3. Descarte a presa e encerre a ação.'
    ),
    criarCartaCaatinga(
        'prea',
        'Preá',
        'Animal',
        ['Campo aberto'],
        ['Seca'],
        2,
        2,
        null
    ),
    criarCartaCaatinga(
        'guigo-da-caatinga',
        'Guigó',
        'Animal',
        ['Árvores'],
        ['Chuva'],
        4,
        3,
        'Combos de frutos com Licuri e Oiticica: +1 ponto por cada par ativo.'
    ),
    criarCartaCaatinga(
        'tatu-bola',
        'Tatu-bola',
        'Animal',
        ['Arbustos'],
        ['Seca'],
        3,
        3,
        null
    ),
    criarCartaCaatinga(
        'moco',
        'Mocó',
        'Animal',
        ['Rocha'],
        ['Seca', 'Calor'],
        2,
        2,
        'Combos de pontuação com Xique-xique e Facheiro: +1 ponto por cada par ativo.'
    ),
    criarCartaCaatinga(
        'cutia',
        'Cutia',
        'Animal',
        ['Arbustos'],
        ['Chuva'],
        3,
        3,
        'Combo de pontuação com Maracujá-do-mato: +2 pontos para a Cutia.'
    ),
    criarCartaCaatinga(
        'carcara',
        'Carcará',
        'Animal',
        ['Campo aberto'],
        ['Seca'],
        4,
        5,
        'Alimente com serpente ou lagarto de até 130 cm. Descarte a presa; Carcará recebe +2 pontos.'
    ),
    criarCartaCaatinga(
        'asa-branca',
        'Asa-branca',
        'Animal',
        ['Árvores'],
        ['Chuva'],
        2,
        4,
        'Ao ser colocada no ecossistema, compre uma carta do baralho sem gastar energia nem ação adicional. A compra respeita o limite de oito cartas na mão.'
    ),
    criarCartaCaatinga(
        'periquito-da-caatinga',
        'Periquito-da-caatinga',
        'Animal',
        ['Árvores'],
        ['Seca'],
        3,
        2,
        'Combos de frutos com Umbuzeiro e Oiticica: +1 ponto por cada par ativo.'
    ),
    criarCartaCaatinga(
        'galo-da-campina',
        'Galo-da-campina',
        'Animal',
        ['Arbustos'],
        ['Seca'],
        3,
        2,
        'Ao ser colocado no ecossistema, compre uma carta do baralho sem gastar energia nem ação adicional. A compra respeita o limite de oito cartas na mão.'
    ),
    criarCartaCaatinga(
        'arara-azul-de-lear',
        'Arara-azul-de-lear',
        'Animal',
        ['Rocha'],
        ['Seca'],
        5,
        7,
        'Combos de frutos com Quipá e Coroa-de-frade: +1 ponto por cada par ativo.'
    ),
    criarCartaCaatinga(
        'calango',
        'Calango',
        'Animal',
        ['Rocha'],
        ['Calor'],
        2,
        1,
        null
    ),
    criarCartaCaatinga(
        'cascavel',
        'Cascavel',
        'Animal',
        ['Rocha'],
        ['Calor'],
        5,
        3,
        'Predação: animal com pelo menos 1 habitat em comum. Descarte a presa e ganhe +1 ponto. Pode predar novamente em outras ações.'
    ),
    criarCartaCaatinga(
        'sapo-cururu',
        'Sapo-cururu',
        'Animal',
        ['Água'],
        ['Chuva', 'Seca'],
        1,
        2,
        null
    ),
    criarCartaCaatinga(
        'morcego-beija-flor',
        'Morcego-beija-flor',
        'Animal',
        ['Rocha'],
        ['Calor'],
        4,
        3,
        'Combos de pontuação com Mandacaru e Facheiro: +1 ponto por cada par ativo.'
    ),
criarCartaCaatinga('ararinha-azul', 'Ararinha-azul', 'Animal', ['Árvores'], ['Chuva'], 6, 8, 'Combos de frutos com Licuri e Quixabeira: +1 ponto por cada par ativo.'),
criarCartaCaatinga('soldadinho-do-araripe', 'Soldadinho-do-Araripe', 'Animal', ['Água'], ['Chuva'], 5, 7, 'Combos de pontuação com Juazeiro e Ingazeiro de margem: +1 ponto por cada par ativo.'),
criarCartaCaatinga('periquito-cara-suja', 'Periquito-cara-suja', 'Animal', ['Árvores'], ['Chuva'], 5, 7, 'Combos de frutos com Quixabeira e Carnaúba: +1 ponto por cada par ativo.'),
criarCartaCaatinga('jacucaca', 'Jacucaca', 'Animal', ['Arbustos'], ['Seca'], 4, 5, 'Combos de pontuação com Juazeiro e Mandacaru: +1 ponto por cada par ativo.'),
    criarCartaCaatinga('gato-mourisco', 'Gato-mourisco', 'Animal', ['Arbustos'], ['Seca', 'Calor'], 5, 5),
    criarCartaCaatinga('jaguatirica', 'Jaguatirica', 'Animal', ['Arbustos'], ['Seca'], 5, 3, 'Predação: recebe +1 ponto por alimentação.'),
    criarCartaCaatinga('gaviao-caboclo', 'Gavião-caboclo', 'Animal', ['Campo aberto'], ['Calor'], 4, 4, 'Predação: aves pequenas (Periquito-da-caatinga e Galo-da-campina) ou serpentes; recebe +2 pontos por alimentação.'),
    criarCartaCaatinga('seriema', 'Seriema', 'Animal', ['Campo aberto'], ['Seca', 'Calor'], 5, 5, 'Predação: ao se alimentar do Calango, recebe +1 ponto; cobra concede +2 pontos.'),
    criarCartaCaatinga('cobra-coral', 'Cobra-coral', 'Animal', ['Arbustos'], ['Calor'], 3, 4, 'Predação: pode se alimentar do Calango e recebe +2 pontos.'),
    criarCartaCaatinga('tamandua-mirim', 'Tamanduá-mirim', 'Animal', ['Árvores'], ['Seca'], 3, 3),
    criarCartaCaatinga('tatu-peba', 'Tatu-peba', 'Animal', ['Campo aberto'], ['Seca'], 3, 3),
criarCartaCaatinga('caititu', 'Caititu', 'Animal', ['Arbustos'], ['Seca'], 4, 3, 'Combo de frutos com Maracujá-do-mato: +2 pontos para o Caititu.'),
criarCartaCaatinga('quati', 'Quati', 'Animal', ['Árvores'], ['Seca'], 3, 3, 'Combo de pontuação com Umbuzeiro: +2 pontos para o Quati.'),
    criarCartaCaatinga('mao-pelada', 'Mão-pelada', 'Animal', ['Água'], ['Chuva'], 5, 3),
criarCartaCaatinga('capivara', 'Capivara', 'Animal', ['Água'], ['Chuva'], 4, 4, 'Combos de pontuação com Cágado e Ingazeiro de margem: +1 ponto por cada par ativo.'),
    criarCartaCaatinga('lontra-neotropical', 'Lontra-neotropical', 'Animal', ['Água'], ['Chuva'], 5, 3, 'Com pelo menos um peixe no mesmo ecossistema, gera +1 energia por turno. O bônus não acumula com peixes adicionais.'),
criarCartaCaatinga('cagado', 'Cágado', 'Animal', ['Água'], ['Chuva'], 3, 2, 'Ao entrar, compre uma carta do baralho sem custo nem ação adicional, respeitando o limite de oito cartas na mão. Combos de pontuação com Capivara e Curimatã-pacu: +1 ponto por cada par ativo.'),
    criarCartaCaatinga('jiboia-da-caatinga', 'Jiboia-da-Caatinga', 'Animal', ['Rocha'], ['Calor'], 5, 3),
    criarCartaCaatinga('coruja-buraqueira', 'Coruja-buraqueira', 'Animal', ['Campo aberto'], ['Seca'], 4, 3),
    criarCartaCaatinga('suindara', 'Suindara', 'Animal', ['Árvores'], ['Seca'], 4, 4),
criarCartaCaatinga('abelha-jandaira', 'Abelha-jandaíra', 'Animal', ['Árvores'], ['Seca', 'Calor'], 3, 2, 'Combos de pontuação com Catingueira e Marmeleiro-preto: +1 ponto por cada par ativo.'),
    criarCartaCaatinga('teiu', 'Teiú', 'Animal', ['Campo aberto'], ['Calor'], 3, 3),
criarCartaCaatinga('veado-catingueiro', 'Veado-catingueiro', 'Animal', ['Árvores'], ['Seca', 'Chuva'], 4, 4, 'Combos de pontuação com Faveleira e Marmeleiro-preto: +1 ponto por cada par ativo.'),
    criarCartaCaatinga('pira-tamandua', 'Pirá-tamanduá', 'Animal', ['Água'], ['Chuva'], 3, 3),
    criarCartaCaatinga('curimata-pacu', 'Curimatã-pacu', 'Animal', ['Água'], ['Chuva'], 2, 2),
    criarCartaCaatinga('piau', 'Piau', 'Animal', ['Água'], ['Chuva'], 3, 2),
    criarCartaCaatinga('traira', 'Traíra', 'Animal', ['Água'], ['Chuva'], 4, 3, 'Predação: pode se alimentar de Curimatã-pacu, Piau ou Pirá-tamanduá e recebe +2 pontos.'),
]

const cartasVegetacaoCaatinga: Carta[] = [
    criarCartaCaatinga(
        'mandacaru',
        'Mandacaru',
        'Vegetação',
        ['Rocha'],
        ['Seca', 'Chuva'],
        4,
        3,
        'Combos de pontuação com Jacucaca e Morcego-beija-flor: +1 ponto por cada par ativo.'
    ),
    criarCartaCaatinga(
        'facheiro',
        'Facheiro',
        'Vegetação',
        ['Rocha'],
        ['Calor', 'Seca'],
        3,
        3,
        'Combos de pontuação com Mocó e Morcego-beija-flor: +1 ponto por cada par ativo.'
    ),
    criarCartaCaatinga(
        'umbuzeiro',
        'Umbuzeiro',
        'Vegetação',
        ['Árvores'],
        ['Seca', 'Chuva'],
        3,
        3,
        'Combos de pontuação com Periquito-da-caatinga e Quati: +1 ponto por cada par ativo.'
    ),
    criarCartaCaatinga(
        'juazeiro',
        'Juazeiro',
        'Vegetação',
        ['Árvores'],
        ['Seca'],
        4,
        3,
        'Combo de energia com Baraúna: +1 energia por rodada. Combos de pontuação com Jacucaca e Soldadinho-do-Araripe: +1 ponto por par ativo.'
    ),
    criarCartaCaatinga(
        'barauna',
        'Baraúna',
        'Vegetação',
        ['Árvores'],
        ['Seca'],
        4,
        3,
        'Combo de energia com Juazeiro: +1 energia por rodada.'
    ),
    criarCartaCaatinga(
        'jurema-preta',
        'Jurema-preta',
        'Vegetação',
            ['Arbustos'],
        ['Chuva'],
        3,
        3,
        'Combo de energia com Marmeleiro-preto: +1 energia por rodada.'
    ),
    criarCartaCaatinga(
        'catingueira',
        'Catingueira',
        'Vegetação',
        ['Árvores'],
        ['Chuva'],
        3,
        3,
        'Combo de pontuação com Abelha-jandaíra: +2 pontos para a Catingueira.'
    ),
    criarCartaCaatinga(
        'umburana-de-cambao',
        'Umburana-de-cambão',
        'Vegetação',
        ['Árvores'],
        ['Seca'],
        2,
        2,
        null
    ),
    criarCartaCaatinga(
        'pereiro',
        'Pereiro',
        'Vegetação',
        ['Árvores'],
        ['Seca'],
        4,
        3,
        'Combo de energia com Faveleira: +2 energias por rodada no total (substitui o combo vegetal básico).'
    ),
    criarCartaCaatinga(
        'marmeleiro-preto',
        'Marmeleiro-preto',
        'Vegetação',
        ['Arbustos'],
        ['Chuva'],
        3,
        3,
        'Combo de energia com Jurema-preta: +1 energia por rodada. Combo de pontuação com Veado-catingueiro e Abelha-jandaíra: +1 ponto por par ativo.'
    ),
    criarCartaCaatinga(
        'faveleira',
        'Faveleira',
        'Vegetação',
        ['Arbustos'],
        ['Seca'],
        4,
        4,
        'Combo de energia com Pereiro: +2 energias por rodada no total (substitui o combo vegetal básico). Combo de pontuação com Veado-catingueiro: +2 pontos para a Faveleira.'
    ),
    criarCartaCaatinga(
        'licuri',
        'Licuri',
        'Vegetação',
        ['Árvores'],
        ['Seca'],
        4,
        3,
        'Combos de frutos com Ararinha-azul e Guigó: +1 ponto por cada par ativo.'
    ),
    criarCartaCaatinga(
        'macambira',
        'Macambira',
        'Vegetação',
        ['Rocha'],
        ['Seca'],
        3,
        2,
        null
    ),
    criarCartaCaatinga('xique-xique', 'Xique-xique', 'Vegetação', ['Rocha'], ['Calor'], 3, 3, 'Combo de pontuação com Mocó: +2 pontos para o Xique-xique.'),
criarCartaCaatinga('quipa', 'Quipá', 'Vegetação', ['Rocha'], ['Calor', 'Seca'], 2, 2, 'Combo de frutos com Arara-azul-de-lear: +2 pontos para o Quipá.'),
criarCartaCaatinga('coroa-de-frade', 'Coroa-de-frade', 'Vegetação', ['Rocha'], ['Calor'], 2, 2, 'Combo de frutos com Arara-azul-de-lear: +2 pontos para a Coroa-de-frade.'),
    criarCartaCaatinga('caroa', 'Caroá', 'Vegetação', ['Rocha'], ['Seca'], 3, 3),
    criarCartaCaatinga('ingazeiro-de-margem', 'Ingazeiro de margem', 'Vegetação', ['Árvores'], ['Chuva'], 4, 3, 'Combos de pontuação com Capivara e Soldadinho-do-Araripe: +1 ponto por cada par ativo.')
]

export const cartasCaatinga: Carta[] = [
    ...cartasAnimaisCaatinga,
    ...cartasVegetacaoCaatinga,
    criarCartaCaatinga("matrinxa", "Matrinxã", "Animal", ["Água"], ["Chuva"], 3, 3, null),
    criarCartaCaatinga("pitu", "Pitu", "Animal", ["Água"], ["Chuva"], 2, 2, null),
    criarCartaCaatinga("cascudo-preto", "Cascudo-preto", "Animal", ["Água"], ["Chuva"], 3, 3, null),
    criarCartaCaatinga("pacama", "Pacamã", "Animal", ["Água"], ["Chuva"], 5, 8, "Predação: alimente com Piau, Curimatã-pacu, Acará ou Pacu-do-São-Francisco. Ganha +1 ponto por alimentação."),
    criarCartaCaatinga("pacu-do-sao-francisco", "Pacu-do-São-Francisco", "Animal", ["Água"], ["Chuva"], 3, 3, null),
    criarCartaCaatinga("acara", "Acará", "Animal", ["Água"], ["Chuva"], 1, 2, null),
    criarCartaCaatinga("punare", "Punaré", "Animal", ["Rocha"], ["Seca"], 3, 2, "Ao ser colocada no ecossistema, compre uma carta do baralho sem gastar energia nem ação adicional. A compra respeita o limite de oito cartas na mão."),
    criarCartaCaatinga("iguana", "Iguana", "Animal", ["Arbustos"], ["Calor", "Seca"], 3, 4, null),
    criarCartaCaatinga("cancao", "Cancão", "Animal", ["Arbustos"], ["Seca"], 4, 3, "Ao entrar, concede +1 ação neste turno e renova a troca 2 por 1. Permite jogar em qualquer habitat pelo custo normal."),
    criarCartaCaatinga("jaritataca", "Jaritataca", "Animal", ["Campo aberto"], ["Seca"], 3, 3, null),
    criarCartaCaatinga("ninfeia", "Ninfeia", "Vegetação", ["Água"], ["Chuva"], 3, 3, null),
    criarCartaCaatinga("chapeu-de-couro", "Chapéu-de-couro", "Vegetação", ["Água"], ["Chuva", "Calor"], 3, 3, "Ao ser colocada no ecossistema, compre uma carta do baralho sem gastar energia nem ação adicional. A compra respeita o limite de oito cartas na mão."),
    criarCartaCaatinga("junco", "Junco", "Vegetação", ["Água"], ["Chuva"], 4, 3, "Ao entrar, concede +1 ação neste turno e renova a troca 2 por 1. Permite jogar em qualquer habitat pelo custo normal."),
    criarCartaCaatinga("taboa", "Taboa", "Vegetação", ["Água"], ["Chuva", "Calor"], 3, 3, null),
    criarCartaCaatinga("lentilha-dagua", "Lentilha-d’água", "Vegetação", ["Água"], ["Chuva"], 1, 2, null),
    criarCartaCaatinga('raposa-do-campo', 'Raposa-do-campo', 'Animal', ['Campo aberto'], ['Seca'], 3, 4),
    criarCartaCaatinga('chique-chique', 'Chique-chique', 'Animal', ['Arbustos'], ['Seca'], 2, 2),
    criarCartaCaatinga('bacurauzinho', 'Bacurauzinho', 'Animal', ['Rocha'], ['Seca'], 2, 2),
    criarCartaCaatinga('urubu-rei', 'Urubu-rei', 'Animal', ['Rocha'], ['Calor'], 4, 3,
        'Aproveitador: enquanto estiver no ecossistema, concede +1 energia ao jogador quando qualquer predador se alimenta.'),
    criarCartaCaatinga('tamandua-bandeira', 'Tamanduá-bandeira', 'Animal', ['Campo aberto'], ['Seca'], 5, 5, 'Ao ser colocado no ecossistema, compre uma carta do baralho sem gastar energia nem ação adicional. A compra respeita o limite de oito cartas na mão.'),
    criarCartaCaatinga('chorozinho', 'Chorozinho', 'Animal', ['Arbustos'], ['Seca'], 2, 3),
    criarCartaCaatinga('furao', 'Furão', 'Animal', ['Campo aberto'], ['Seca'], 4, 3),
    criarCartaCaatinga('gamba', 'Gambá', 'Animal', ['Arbustos'], ['Seca'], 3, 3),
    criarCartaCaatinga('jararaca', 'Jararaca', 'Animal', ['Arbustos'], ['Calor'], 4, 3),
    criarCartaCaatinga('cobra-preta', 'Cobra-preta', 'Animal', ['Arbustos'], ['Calor'], 3, 3),
    criarCartaCaatinga('falsa-coral', 'Falsa-coral', 'Animal', ['Arbustos'], ['Calor'], 2, 2),
    criarCartaCaatinga('sagui', 'Sagui', 'Animal', ['Árvores'], ['Seca'], 4, 3, 'Combo de frutos com Carnaúba: +2 pontos para o Sagui.'),
    criarCartaCaatinga('jurema', 'Jurema', 'Vegetação', ['Arbustos'], ['Seca'], 3, 3),
    criarCartaCaatinga('jurema-branca', 'Jurema-branca', 'Vegetação', ['Arbustos'], ['Seca'], 3, 3),
    criarCartaCaatinga('mororo', 'Mororó', 'Vegetação', ['Arbustos'], ['Seca'], 2, 2),
    criarCartaCaatinga('quixabeira', 'Quixabeira', 'Vegetação', ['Árvores'], ['Seca'], 4, 3, 'Combos de frutos com Ararinha-azul e Periquito-cara-suja: +1 ponto por cada par ativo.'),
    criarCartaCaatinga('oiticica', 'Oiticica', 'Vegetação', ['Árvores'], ['Chuva', 'Seca'], 4, 3, 'Combos de frutos com Guigó e Periquito-da-caatinga: +1 ponto por cada par ativo.'),
    criarCartaCaatinga('pau-ferro', 'Pau-ferro', 'Vegetação', ['Árvores'], ['Seca'], 3, 3),
    criarCartaCaatinga('malva', 'Malva', 'Vegetação', ['Arbustos'], ['Seca'], 1, 2),
    criarCartaCaatinga('maracuja-do-mato', 'Maracujá-do-mato', 'Vegetação', ['Arbustos'], ['Seca'], 3, 2, 'Combos de frutos com Cutia e Caititu: +1 ponto por cada par ativo.'),
    criarCartaCaatinga('carnauba', 'Carnaúba', 'Vegetação', ['Árvores'], ['Seca'], 4, 4, 'Combos de frutos com Periquito-cara-suja e Sagui: +1 ponto por cada par ativo.'),
    criarCartaCaatinga('capim-panasco', 'Capim-panasco', 'Vegetação', ['Campo aberto'], ['Seca', 'Chuva'], 1, 2),
    criarCartaCaatinga('mata-pasto', 'Mata-pasto', 'Vegetação', ['Campo aberto'], ['Seca'], 2, 2),
    criarCartaCaatinga('capim-de-raiz', 'Capim-de-raiz', 'Vegetação', ['Campo aberto'], ['Seca'], 3, 3),
    criarCartaCaatinga('alfafinha-do-nordeste', 'Alfafinha-do-Nordeste', 'Vegetação', ['Campo aberto'], ['Seca'], 1, 2),
]
