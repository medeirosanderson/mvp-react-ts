package br.com.ecossistemas.catalogo;

import java.util.List;
import org.springframework.stereotype.Component;
import br.com.ecossistemas.modelo.Carta;

@Component 
public class CatalogoCaatinga {

    public List<Carta> listarCartas() {
        return List.of(
            criarCartaCaatinga(
                "onca-parda",
                "Onça-parda",
                "Animal",
                List.of("Árvores"),
                List.of("Seca"),
                7,
                8,
                "Predação: animal com pelo menos 1 habitat em comum. Presa até 130 cm: +2 pontos; acima de 130 cm: +3. Descarte a presa e encerre a ação."
            ),
            criarCartaCaatinga(
                "prea",
                "Preá",
                "Animal",
                List.of("Campo aberto"),
                List.of("Seca"),
                2,
                2,
                null
            ),
            criarCartaCaatinga(
                "guigo-da-caatinga",
                "Guigó",
                "Animal",
                List.of("Árvores"),
                List.of("Chuva"),
                4,
                3,
                "Combos de pontuação com Licuri e Oiticica: +1 ponto por cada par ativo."
            ),
            criarCartaCaatinga(
                "tatu-bola",
                "Tatu-bola",
                "Animal",
                List.of("Arbustos"),
                List.of("Seca"),
                3,
                3,
                null
            ),
            criarCartaCaatinga(
                "moco",
                "Mocó",
                "Animal",
                List.of("Rocha"),
                List.of("Seca", "Calor"),
                2,
                2,
                "Combos de pontuação com Xique-xique e Facheiro: +1 ponto por cada par ativo."
            ),
            criarCartaCaatinga(
                "cutia",
                "Cutia",
                "Animal",
                List.of("Arbustos"),
                List.of("Chuva"),
                3,
                3,
                "Combo de pontuação com Maracujá-do-mato: +2 pontos para a Cutia."
            ),
            criarCartaCaatinga(
                "carcara",
                "Carcará",
                "Animal",
                List.of("Campo aberto"),
                List.of("Seca"),
                4,
                5,
                "Alimente com serpente ou lagarto de até 130 cm. Descarte a presa; Carcará recebe +2 pontos."
            ),
            criarCartaCaatinga(
                "asa-branca",
                "Asa-branca",
                "Animal",
                List.of("Árvores"),
                List.of("Chuva"),
                2,
                4,
                "Ao ser colocada no ecossistema, compra uma carta do baralho sem gastar energia nem ação adicional, respeitando o limite de oito cartas na mão."
            ),
            criarCartaCaatinga(
                "periquito-da-caatinga",
                "Periquito-da-caatinga",
                "Animal",
                List.of("Árvores"),
                List.of("Seca"),
                3,
                2,
                "Combos de frutos com Umbuzeiro e Oiticica: +1 ponto por cada par ativo."
            ),
            criarCartaCaatinga(
                "galo-da-campina",
                "Galo-da-campina",
                "Animal",
                List.of("Arbustos"),
                List.of("Seca"),
                3,
                2,
                "Ao ser colocado no ecossistema, compra uma carta do baralho sem gastar energia nem ação adicional, respeitando o limite de oito cartas na mão."
            ),
            criarCartaCaatinga(
                "arara-azul-de-lear",
                "Arara-azul-de-lear",
                "Animal",
                List.of("Rocha"),
                List.of("Seca"),
                5,
                7,
                "Combos de frutos com Quipá e Coroa-de-frade: +1 ponto por cada par ativo."
            ),
            criarCartaCaatinga(
                "calango",
                "Calango",
                "Animal",
                List.of("Rocha"),
                List.of("Calor"),
                2,
                1,
                null
            ),
            criarCartaCaatinga(
                "cascavel",
                "Cascavel",
                "Animal",
                List.of("Rocha"),
                List.of("Calor"),
                5,
                3,
                "Predação: animal com pelo menos 1 habitat em comum. Descarte a presa e ganhe +1 ponto. Pode predar novamente em outras ações."
            ),
            criarCartaCaatinga(
                "sapo-cururu",
                "Sapo-cururu",
                "Animal",
                List.of("Água"),
                List.of("Chuva", "Seca"),
                1,
                2,
                null
            ),
            criarCartaCaatinga(
                "morcego-beija-flor",
                "Morcego-beija-flor",
                "Animal",
                List.of("Rocha"),
                List.of("Calor"),
                4,
                3,
                "Combos de pontuação: com Mandacaru e Facheiro, recebe +1 ponto por cada par ativo."
            ),
            criarCartaCaatinga(
                "mandacaru",
                "Mandacaru",
                "Vegetação",
                List.of("Rocha"),
                List.of("Seca", "Chuva"),
                4,
                3,
                "Combos de pontuação: com Jacucaca e Morcego-beija-flor, recebe +1 ponto por cada par ativo."
            ),
            criarCartaCaatinga(
                "facheiro",
                "Facheiro",
                "Vegetação",
                List.of("Rocha"),
                List.of("Calor", "Seca"),
                3,
                3,
                "Combos de pontuação com Mocó e Morcego-beija-flor: +1 ponto por cada par ativo."
            ),
            criarCartaCaatinga(
                "umbuzeiro",
                "Umbuzeiro",
                "Vegetação",
                List.of("Árvores"),
                List.of("Seca", "Chuva"),
                3,
                3,
                "Combos de pontuação com Periquito-da-caatinga e Quati: +1 ponto por cada par ativo."
            ),
            criarCartaCaatinga(
                "juazeiro",
                "Juazeiro",
                "Vegetação",
                List.of("Árvores"),
                List.of("Seca"),
                4,
                3,
                "Combo de energia com Baraúna: +1 energia por rodada. Combos de pontuação com Jacucaca e Soldadinho-do-Araripe: +1 ponto por par ativo."
            ),
            criarCartaCaatinga(
                "barauna",
                "Baraúna",
                "Vegetação",
                List.of("Árvores"),
                List.of("Seca"),
                4,
                3,
                "Combo de energia com Juazeiro: +1 energia por rodada."
            ),
            criarCartaCaatinga(
                "jurema-preta",
                "Jurema-preta",
                "Vegetação",
                List.of("Árvores"),
                List.of("Chuva"),
                3,
                3,
                "Combo com Marmeleiro-preto: +1 energia por rodada."
            ),
            criarCartaCaatinga(
                "catingueira",
                "Catingueira",
                "Vegetação",
                List.of("Árvores"),
                List.of("Chuva"),
                3,
                3,
                "Combo de pontuação com Abelha-jandaíra: +2 pontos para a Catingueira."
            ),
            criarCartaCaatinga(
                "umburana-de-cambao",
                "Umburana-de-cambão",
                "Vegetação",
                List.of("Árvores"),
                List.of("Seca"),
                2,
                2,
                null
            ),
            criarCartaCaatinga(
                "pereiro",
                "Pereiro",
                "Vegetação",
                List.of("Árvores"),
                List.of("Seca"),
                4,
                3,
                "Combo de energia com Faveleira: +2 energias por rodada no total (substitui o combo vegetal básico)."
            ),
            criarCartaCaatinga(
                "marmeleiro-preto",
                "Marmeleiro-preto",
                "Vegetação",
                List.of("Arbustos"),
                List.of("Chuva"),
                3,
                3,
                "Combo de energia com Jurema-preta: +1 energia por rodada. Combo de pontuação com Veado-catingueiro e Abelha-jandaíra: +1 ponto por par ativo."
            ),
            criarCartaCaatinga(
                "faveleira",
                "Faveleira",
                "Vegetação",
                List.of("Arbustos"),
                List.of("Seca"),
                4,
                4,
                "Combo de energia com Pereiro: +2 energias por rodada no total (substitui o combo vegetal básico). Combo de pontuação com Veado-catingueiro: +2 pontos para a Faveleira."
            ),
            criarCartaCaatinga(
                "licuri",
                "Licuri",
                "Vegetação",
                List.of("Árvores"),
                List.of("Seca"),
                4,
                3,
                "Combos de frutos com Ararinha-azul e Guigó: +1 ponto por cada par ativo."
            ),
            criarCartaCaatinga(
                "macambira",
                "Macambira",
                "Vegetação",
                List.of("Rocha"),
                List.of("Seca"),
                3,
                2,
                null
            ),
            criarCartaCaatinga("ararinha-azul", "Ararinha-azul", "Animal", List.of("Árvores"), List.of("Chuva"), 6, 8, "Combos de frutos com Licuri e Quixabeira: +1 ponto por cada par ativo."),
            criarCartaCaatinga("soldadinho-do-araripe", "Soldadinho-do-Araripe", "Animal", List.of("Água"), List.of("Chuva"), 5, 7, "Combos de pontuação com Juazeiro e Ingazeiro de margem: +1 ponto por cada par ativo."),
            criarCartaCaatinga("periquito-cara-suja", "Periquito-cara-suja", "Animal", List.of("Árvores"), List.of("Chuva"), 5, 7, "Combos de frutos com Quixabeira e Carnaúba: +1 ponto por cada par ativo."),
            criarCartaCaatinga("jacucaca", "Jacucaca", "Animal", List.of("Arbustos"), List.of("Seca"), 4, 5, "Combos de pontuação com Juazeiro e Mandacaru: +1 ponto por cada par ativo."),
            criarCartaCaatinga("gato-mourisco", "Gato-mourisco", "Animal", List.of("Arbustos"), List.of("Seca", "Calor"), 5, 5, null),
            criarCartaCaatinga("jaguatirica", "Jaguatirica", "Animal", List.of("Arbustos"), List.of("Seca"), 5, 3, "Predação: recebe +1 ponto por alimentação."),
            criarCartaCaatinga("gaviao-caboclo", "Gavião-caboclo", "Animal", List.of("Campo aberto"), List.of("Calor"), 4, 4, "Predação: aves pequenas (Periquito-da-caatinga e Galo-da-campina) ou serpentes; recebe +2 pontos por alimentação."),
            criarCartaCaatinga("seriema", "Seriema", "Animal", List.of("Campo aberto"), List.of("Seca", "Calor"), 5, 5, "Predação: ao se alimentar do Calango, recebe +1 ponto; cobra concede +2 pontos."),
            criarCartaCaatinga("cobra-coral", "Cobra-coral", "Animal", List.of("Arbustos"), List.of("Calor"), 3, 4, "Predação: pode se alimentar do Calango e recebe +2 pontos."),
            criarCartaCaatinga("tamandua-mirim", "Tamanduá-mirim", "Animal", List.of("Árvores"), List.of("Seca"), 3, 3, null),
            criarCartaCaatinga("tatu-peba", "Tatu-peba", "Animal", List.of("Campo aberto"), List.of("Seca"), 3, 3, null),
            criarCartaCaatinga("caititu", "Caititu", "Animal", List.of("Arbustos"), List.of("Seca"), 4, 3, "Combo de frutos com Maracujá-do-mato: +2 pontos para o Caititu."),
            criarCartaCaatinga("quati", "Quati", "Animal", List.of("Árvores"), List.of("Seca"), 3, 3, "Combo de pontuação com Umbuzeiro: +2 pontos para o Quati."),
            criarCartaCaatinga("mao-pelada", "Mão-pelada", "Animal", List.of("Água"), List.of("Chuva"), 5, 3, null),
            criarCartaCaatinga("capivara", "Capivara", "Animal", List.of("Água"), List.of("Chuva"), 4, 4, "Combos de pontuação com Cágado e Ingazeiro de margem: +1 ponto por cada par ativo."),
            criarCartaCaatinga("lontra-neotropical", "Lontra-neotropical", "Animal", List.of("Água"), List.of("Chuva"), 5, 3, "Com pelo menos um peixe no mesmo ecossistema, gera +1 energia por turno. O bônus não acumula com peixes adicionais."),
            criarCartaCaatinga("cagado", "Cágado", "Animal", List.of("Água"), List.of("Chuva"), 3, 2, "Ao entrar, compre uma carta do baralho sem custo nem ação adicional, respeitando o limite de oito cartas na mão. Combos de pontuação com Capivara e Curimatã-pacu: +1 ponto por cada par ativo."),
            criarCartaCaatinga("jiboia-da-caatinga", "Jiboia-da-Caatinga", "Animal", List.of("Rocha"), List.of("Calor"), 5, 3, null),
            criarCartaCaatinga("coruja-buraqueira", "Coruja-buraqueira", "Animal", List.of("Campo aberto"), List.of("Seca"), 4, 3, null),
            criarCartaCaatinga("suindara", "Suindara", "Animal", List.of("Árvores"), List.of("Seca"), 4, 4, null),
            criarCartaCaatinga("abelha-jandaira", "Abelha-jandaíra", "Animal", List.of("Árvores"), List.of("Seca", "Calor"), 3, 2, "Combos de pontuação com Catingueira e Marmeleiro-preto: +1 ponto por cada par ativo."),
            criarCartaCaatinga("teiu", "Teiú", "Animal", List.of("Campo aberto"), List.of("Calor"), 3, 3, null),
            criarCartaCaatinga("veado-catingueiro", "Veado-catingueiro", "Animal", List.of("Árvores"), List.of("Seca", "Chuva"), 4, 4, "Combos de pontuação com Faveleira e Marmeleiro-preto: +1 ponto por cada par ativo."),
            criarCartaCaatinga("pira-tamandua", "Pirá-tamanduá", "Animal", List.of("Água"), List.of("Chuva"), 3, 3, null),
            criarCartaCaatinga("curimata-pacu", "Curimatã-pacu", "Animal", List.of("Água"), List.of("Chuva"), 2, 2, null),
            criarCartaCaatinga("piau", "Piau", "Animal", List.of("Água"), List.of("Chuva"), 3, 2, null),
            criarCartaCaatinga("traira", "Traíra", "Animal", List.of("Água"), List.of("Chuva"), 4, 3, "Predação: pode se alimentar de Curimatã-pacu, Piau ou Pirá-tamanduá e recebe +2 pontos."),
            criarCartaCaatinga("xique-xique", "Xique-xique", "Vegetação", List.of("Rocha"), List.of("Calor"), 3, 3, "Combo de pontuação com Mocó: +2 pontos para o Xique-xique."),
            criarCartaCaatinga("quipa", "Quipá", "Vegetação", List.of("Rocha"), List.of("Calor", "Seca"), 2, 2, "Combo de frutos com Arara-azul-de-lear: +2 pontos para o Quipá."),
            criarCartaCaatinga("coroa-de-frade", "Coroa-de-frade", "Vegetação", List.of("Rocha"), List.of("Calor"), 2, 2, "Combo de frutos com Arara-azul-de-lear: +2 pontos para a Coroa-de-frade."),
            criarCartaCaatinga("caroa", "Caroá", "Vegetação", List.of("Rocha"), List.of("Seca"), 3, 3, null),
            criarCartaCaatinga("ingazeiro-de-margem", "Ingazeiro de margem", "Vegetação", List.of("Árvores"), List.of("Chuva"), 4, 3, "Combos de pontuação com Capivara e Soldadinho-do-Araripe: +1 ponto por cada par ativo."),
            criarCartaCaatinga("matrinxa", "Matrinxã", "Animal", List.of("Água"), List.of("Chuva"), 3, 3, null),
            criarCartaCaatinga("pitu", "Pitu", "Animal", List.of("Água"), List.of("Chuva"), 2, 2, null),
            criarCartaCaatinga("cascudo-preto", "Cascudo-preto", "Animal", List.of("Água"), List.of("Chuva"), 3, 3, null),
            criarCartaCaatinga("pacama", "Pacamã", "Animal", List.of("Água"), List.of("Chuva"), 5, 8, "Predação: alimente com Piau, Curimatã-pacu, Acará ou Pacu-do-São-Francisco. Ganha +1 ponto por alimentação."),
            criarCartaCaatinga("pacu-do-sao-francisco", "Pacu-do-São-Francisco", "Animal", List.of("Água"), List.of("Chuva"), 3, 3, null),
            criarCartaCaatinga("acara", "Acará", "Animal", List.of("Água"), List.of("Chuva"), 1, 2, null),
            criarCartaCaatinga("punare", "Punaré", "Animal", List.of("Rocha"), List.of("Seca"), 3, 2, "Ao ser colocada no ecossistema, compre uma carta do baralho sem gastar energia nem ação adicional. A compra respeita o limite de oito cartas na mão."),
            criarCartaCaatinga("iguana", "Iguana", "Animal", List.of("Arbustos"), List.of("Calor", "Seca"), 3, 4, null),
            criarCartaCaatinga("cancao", "Cancão", "Animal", List.of("Arbustos"), List.of("Seca"), 4, 3, "Ao entrar, concede +1 ação neste turno e renova a troca 2 por 1. Permite jogar em qualquer habitat pelo custo normal."),
            criarCartaCaatinga("jaritataca", "Jaritataca", "Animal", List.of("Campo aberto"), List.of("Seca"), 3, 3, null),
            criarCartaCaatinga("ninfeia", "Ninfeia", "Vegetação", List.of("Água"), List.of("Chuva"), 3, 3, null),
            criarCartaCaatinga("chapeu-de-couro", "Chapéu-de-couro", "Vegetação", List.of("Água"), List.of("Chuva", "Calor"), 3, 3, "Ao ser colocada no ecossistema, compre uma carta do baralho sem gastar energia nem ação adicional. A compra respeita o limite de oito cartas na mão."),
            criarCartaCaatinga("junco", "Junco", "Vegetação", List.of("Água"), List.of("Chuva"), 4, 3, "Ao entrar, concede +1 ação neste turno e renova a troca 2 por 1. Permite jogar em qualquer habitat pelo custo normal."),
            criarCartaCaatinga("taboa", "Taboa", "Vegetação", List.of("Água"), List.of("Chuva", "Calor"), 3, 3, null),
            criarCartaCaatinga("lentilha-dagua", "Lentilha-d’água", "Vegetação", List.of("Água"), List.of("Chuva"), 1, 2, null),
            criarCartaCaatinga("raposa-do-campo", "Raposa-do-campo", "Animal", List.of("Campo aberto"), List.of("Seca"), 3, 4, null),
            criarCartaCaatinga("chique-chique", "Chique-chique", "Animal", List.of("Arbustos"), List.of("Seca"), 2, 2, null),
            criarCartaCaatinga("bacurauzinho", "Bacurauzinho", "Animal", List.of("Rocha"), List.of("Seca"), 2, 2, null),
            criarCartaCaatinga("urubu-rei", "Urubu-rei", "Animal", List.of("Rocha"), List.of("Calor"), 4, 3,
                "Aproveitador: enquanto estiver no ecossistema, concede +1 energia ao jogador quando qualquer predador se alimenta."),
            criarCartaCaatinga("tamandua-bandeira", "Tamanduá-bandeira", "Animal", List.of("Campo aberto"), List.of("Seca"), 5, 5, "Ao ser colocado no ecossistema, compra uma carta do baralho sem gastar energia nem ação adicional, respeitando o limite de oito cartas na mão."),
            criarCartaCaatinga("chorozinho", "Chorozinho", "Animal", List.of("Arbustos"), List.of("Seca"), 2, 3, null),
            criarCartaCaatinga("furao", "Furão", "Animal", List.of("Campo aberto"), List.of("Seca"), 4, 3, null),
            criarCartaCaatinga("gamba", "Gambá", "Animal", List.of("Arbustos"), List.of("Seca"), 3, 3, null),
            criarCartaCaatinga("jararaca", "Jararaca", "Animal", List.of("Arbustos"), List.of("Calor"), 4, 3, null),
            criarCartaCaatinga("cobra-preta", "Cobra-preta", "Animal", List.of("Arbustos"), List.of("Calor"), 3, 3, null),
            criarCartaCaatinga("falsa-coral", "Falsa-coral", "Animal", List.of("Arbustos"), List.of("Calor"), 2, 2, null),
            criarCartaCaatinga("sagui", "Sagui", "Animal", List.of("Árvores"), List.of("Seca"), 4, 3, "Combo de frutos com Carnaúba: +2 pontos para o Sagui."),
            criarCartaCaatinga("jurema", "Jurema", "Vegetação", List.of("Arbustos"), List.of("Seca"), 3, 3, null),
            criarCartaCaatinga("jurema-branca", "Jurema-branca", "Vegetação", List.of("Arbustos"), List.of("Seca"), 3, 3, null),
            criarCartaCaatinga("mororo", "Mororó", "Vegetação", List.of("Arbustos"), List.of("Seca"), 2, 2, null),
            criarCartaCaatinga("quixabeira", "Quixabeira", "Vegetação", List.of("Árvores"), List.of("Seca"), 4, 3, "Combos de frutos com Ararinha-azul e Periquito-cara-suja: +1 ponto por cada par ativo."),
            criarCartaCaatinga("oiticica", "Oiticica", "Vegetação", List.of("Árvores"), List.of("Chuva", "Seca"), 4, 3, "Combos de frutos com Guigó e Periquito-da-caatinga: +1 ponto por cada par ativo."),
            criarCartaCaatinga("pau-ferro", "Pau-ferro", "Vegetação", List.of("Árvores"), List.of("Seca"), 3, 3, null),
            criarCartaCaatinga("malva", "Malva", "Vegetação", List.of("Arbustos"), List.of("Seca"), 1, 2, null),
            criarCartaCaatinga("maracuja-do-mato", "Maracujá-do-mato", "Vegetação", List.of("Arbustos"), List.of("Seca"), 3, 2, "Combos de frutos com Cutia e Caititu: +1 ponto por cada par ativo."),
            criarCartaCaatinga("carnauba", "Carnaúba", "Vegetação", List.of("Árvores"), List.of("Seca"), 4, 4, "Combos de frutos com Periquito-cara-suja e Sagui: +1 ponto por cada par ativo."),
            criarCartaCaatinga("capim-panasco", "Capim-panasco", "Vegetação", List.of("Campo aberto"), List.of("Seca", "Chuva"), 1, 2, null),
            criarCartaCaatinga("mata-pasto", "Mata-pasto", "Vegetação", List.of("Campo aberto"), List.of("Seca"), 2, 2, null),
            criarCartaCaatinga("capim-de-raiz", "Capim-de-raiz", "Vegetação", List.of("Campo aberto"), List.of("Seca"), 3, 3, null),
            criarCartaCaatinga("alfafinha-do-nordeste", "Alfafinha-do-Nordeste", "Vegetação", List.of("Campo aberto"), List.of("Seca"), 1, 2, null)
        );
    }

    private Carta criarCartaCaatinga(
        String id,
        String nome,
        String tipo,
        List<String> habitats,
        List<String> climas,
        int custo,
        int pontosBase,
        String efeito
    ) {
        return new Carta(
            id,
            nome,
            tipo,
            "Caatinga",
            habitats,
            habitats.isEmpty() ? null : habitats.get(0),
            climas,
            custo,
            pontosBase,
            2,
            descricaoPredacao(id, efeito),
            tamanhoMedioEstimado(id),
            marcadores(id)
        );
    }

    private List<String> marcadores(String id) {
        List<String> marcadores = new java.util.ArrayList<>();
        if (List.of("licuri", "juazeiro", "umbuzeiro", "mandacaru", "xique-xique", "facheiro", "quipa", "coroa-de-frade",
            "quixabeira", "oiticica", "maracuja-do-mato", "carnauba").contains(id)) marcadores.add("Frutífera");
        if (List.of("arara-azul-de-lear", "ararinha-azul", "cutia", "prea", "moco", "guigo-da-caatinga", "caititu",
            "tatu-peba", "jacucaca", "periquito-da-caatinga", "veado-catingueiro", "sagui").contains(id)) {
            marcadores.add("Consumidor de frutos");
        }
        if ("urubu-rei".equals(id)) marcadores.add("Aproveitador");
        return List.copyOf(marcadores);
    }

    private String descricaoPredacao(String id, String efeitoAtual) {
        if (List.of("calango", "macambira", "piau", "pau-ferro", "capim-de-raiz").contains(id)) {
            return "Ao entrar, concede +1 ação neste turno e renova a troca 2 por 1. Permite jogar em qualquer habitat pelo custo normal.";
        }
        return switch (id) {
            case "onca-parda" -> "Predador de mamíferos médios e grandes: cutia, tatu-peba, tamanduá-mirim, caititu, veado-catingueiro e capivara. +2 pontos por presa média; +3 por presa grande.";
            case "cascavel" -> "Predadora de roedores, lagartos e aves pequenas. Ganha +1 ponto por predação.";
            case "cobra-coral" -> "Predadora de Calango. Ganha +2 pontos por predação.";
            case "lontra-neotropical" -> "Predadora de peixes. Ganha +2 pontos por predação; com qualquer peixe no ecossistema, gera +1 energia por turno.";
            case "traira" -> "Predadora de peixes. Ganha +2 pontos por predação.";
            case "gato-mourisco" -> "Predador especializado em cobras. Ganha +2 pontos por predação.";
            case "jaguatirica" -> "Predadora de pequenos mamíferos, aves, lagartos e cobras. Ganha +1 ponto por predação.";
            case "carcara" -> "Predador de calangos e cobras. Ganha +2 pontos por predação.";
            case "jiboia-da-caatinga" -> "Predadora de mamíferos pequenos e médios. Ganha +1 ponto por predação.";
            case "seriema" -> "Predadora de calangos e cobras. Calango concede +1 ponto; cobra concede +2 pontos.";
            case "gaviao-caboclo" -> "Predador de aves pequenas e cobras. Ganha +2 pontos por predação.";
            case "suindara" -> "Predadora de pequenos roedores, aves, lagartos e sapos. Ganha +1 ponto por predação.";
            case "coruja-buraqueira" -> "Predadora de pequenos roedores, morcegos, lagartos e sapos. Ganha +1 ponto por predação.";
            case "mao-pelada" -> "Predador de peixes, sapos, aves e Mocó. Não pode predar Calango nem Preá. Ganha +1 ponto por predação.";
            case "furao" -> "Predador de pequenos mamíferos, anfíbios e répteis. Ganha +2 pontos por predação.";
            case "jararaca" -> "Predadora de pequenos mamíferos, lagartos e anfíbios. Ganha +2 pontos por predação.";
            case "cobra-preta" -> "Predadora especializada em lagartos. Ganha +2 pontos por predação.";
            default -> efeitoAtual;
        };
    }

    // Valores provisórios para a regra de predação; validar com fontes biológicas.
    private int tamanhoMedioEstimado(String id) {
        return switch (id) {
            case "onca-parda" -> 150;
            case "prea" -> 25;
            case "guigo-da-caatinga" -> 32;
            case "tatu-bola" -> 30;
            case "moco" -> 30;
            case "cutia" -> 56;
            case "carcara" -> 56;
            case "asa-branca" -> 34;
            case "periquito-da-caatinga" -> 24;
            case "galo-da-campina" -> 18;
            case "arara-azul-de-lear" -> 73;
            case "calango" -> 25;
            case "cascavel" -> 70;
            case "sapo-cururu" -> 13;
            case "morcego-beija-flor" -> 6;
            default -> 0;
        };
    }
}
