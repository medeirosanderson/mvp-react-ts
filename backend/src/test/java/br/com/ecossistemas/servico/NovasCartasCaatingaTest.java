package br.com.ecossistemas.servico;

import br.com.ecossistemas.catalogo.CatalogoCaatinga;
import java.util.List;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class NovasCartasCaatingaTest {
    private final CatalogoCaatinga catalogo = new CatalogoCaatinga();

    @Test
    void catalogoCompletaCemCartasComAsCartasDeCampoAberto() {
        var cartas = catalogo.listarCartas();
        var idsNovos = List.of(
            "raposa-do-campo", "chique-chique", "bacurauzinho", "urubu-rei", "tamandua-bandeira", "chorozinho",
            "furao", "gamba", "jararaca", "cobra-preta", "falsa-coral", "sagui", "jurema", "jurema-branca",
            "mororo", "quixabeira", "oiticica", "pau-ferro", "malva", "maracuja-do-mato", "carnauba",
            "capim-panasco", "mata-pasto", "capim-de-raiz", "alfafinha-do-nordeste"
        );

        assertEquals(100, cartas.size());
        assertEquals(cartas.size(), cartas.stream().map(c -> c.id()).distinct().count());
        assertTrue(cartas.stream().map(c -> c.id()).toList().containsAll(idsNovos));
        assertFalse(cartas.stream().map(c -> c.id()).anyMatch(List.of("aroeira", "angico", "pau-branco", "sabia")::contains));
    }

    @Test
    void galoDaCampinaTemIdProprioEValoresAprovados() {
        var cartas = catalogo.listarCartas();
        var galo = cartas.stream().filter(c -> c.id().equals("galo-da-campina")).findFirst().orElseThrow();
        assertEquals("Galo-da-campina", galo.nome());
        assertEquals(3, galo.custo());
        assertEquals(2, galo.pontosBase());
        assertFalse(cartas.stream().anyMatch(c -> c.id().equals("cardeal-do-nordeste")));
        assertTrue(RegrasPredacao.obter("cascavel").presas().contains("galo-da-campina"));
    }

    @Test
    void predadoresSelecionadosUsamCustosEPontosAprovados() {
        var porId = catalogo.listarCartas().stream()
            .collect(java.util.stream.Collectors.toMap(c -> c.id(), c -> c));
        assertEquals(List.of(3, 4), List.of(porId.get("cobra-coral").custo(), porId.get("cobra-coral").pontosBase()));
        assertEquals(List.of(5, 5), List.of(porId.get("gato-mourisco").custo(), porId.get("gato-mourisco").pontosBase()));
        assertEquals(List.of(5, 3), List.of(porId.get("jaguatirica").custo(), porId.get("jaguatirica").pontosBase()));
        assertEquals(List.of(3, 3), List.of(porId.get("cobra-preta").custo(), porId.get("cobra-preta").pontosBase()));
        assertEquals(List.of(5, 3), List.of(porId.get("cascavel").custo(), porId.get("cascavel").pontosBase()));
        assertEquals(List.of(5, 3), List.of(porId.get("mao-pelada").custo(), porId.get("mao-pelada").pontosBase()));
        assertEquals(List.of(5, 3), List.of(porId.get("jiboia-da-caatinga").custo(), porId.get("jiboia-da-caatinga").pontosBase()));
        assertEquals(List.of(4, 4), List.of(porId.get("suindara").custo(), porId.get("suindara").pontosBase()));
        assertEquals(List.of(4, 3), List.of(porId.get("coruja-buraqueira").custo(), porId.get("coruja-buraqueira").pontosBase()));
    }

    @Test
    void quatroVegetacoesNovasUsamHabitatCampoAbertoEValoresAprovados() {
        var cartas = catalogo.listarCartas().stream().filter(c -> List.of(
            "capim-panasco", "mata-pasto", "capim-de-raiz", "alfafinha-do-nordeste").contains(c.id())).toList();
        assertEquals(4, cartas.size());
        assertTrue(cartas.stream().allMatch(c -> c.habitats().equals(List.of("Campo aberto"))));
        var porId = cartas.stream().collect(java.util.stream.Collectors.toMap(c -> c.id(), c -> c));
        assertEquals(List.of("Seca", "Chuva"), porId.get("capim-panasco").climas());
        for (String id : List.of("mata-pasto", "capim-de-raiz", "alfafinha-do-nordeste")) {
            assertEquals(List.of("Seca"), porId.get(id).climas());
        }
        assertEquals(List.of(1, 2, 3, 1), cartas.stream().map(c -> c.custo()).toList());
        assertEquals(List.of(2, 2, 3, 2), cartas.stream().map(c -> c.pontosBase()).toList());
    }

    @Test
    void cartasFrutiferasEConsumidoresRecebemMarcadoresDeRegra() {
        var cartas = catalogo.listarCartas();
        var quixabeira = cartas.stream().filter(c -> c.id().equals("quixabeira")).findFirst().orElseThrow();
        var carnauba = cartas.stream().filter(c -> c.id().equals("carnauba")).findFirst().orElseThrow();
        var sagui = cartas.stream().filter(c -> c.id().equals("sagui")).findFirst().orElseThrow();

        assertTrue(quixabeira.marcadores().contains("Frutífera"));
        assertTrue(carnauba.marcadores().contains("Frutífera"));
        assertTrue(sagui.marcadores().contains("Consumidor de frutos"));
        assertEquals(1, cartas.stream().filter(c -> c.id().equals("urubu-rei")).findFirst().orElseThrow()
            .marcadores().stream().filter("Aproveitador"::equals).count());
        var urubu = cartas.stream().filter(c -> c.id().equals("urubu-rei")).findFirst().orElseThrow();
        assertEquals(List.of("Rocha"), urubu.habitats());
        assertEquals(List.of("Calor"), urubu.climas());
        assertEquals(4, urubu.custo());
        assertEquals(3, urubu.pontosBase());
        assertNull(RegrasPredacao.obter("urubu-rei"));
    }

    @Test
    void efeitosDeEntradaFicamEmCartasSemOutraHabilidadeEAtendemTodosOsHabitats() {
        var cartas = catalogo.listarCartas();
        var compras = cartas.stream().filter(c -> c.efeito() != null
                && (c.efeito().contains("compra uma carta") || c.efeito().contains("compre uma carta")))
            .map(c -> c.id()).collect(java.util.stream.Collectors.toSet());
        var colocacoes = cartas.stream().filter(c -> c.efeito() != null && c.efeito().contains("+1 ação neste turno"))
            .map(c -> c.id()).collect(java.util.stream.Collectors.toSet());

        assertEquals(java.util.Set.of("asa-branca", "galo-da-campina", "cagado", "punare", "chapeu-de-couro", "tamandua-bandeira"), compras);
        assertEquals(java.util.Set.of("calango", "macambira", "piau", "cancao", "junco", "pau-ferro", "capim-de-raiz"), colocacoes);

        for (String habitat : List.of("Água", "Arbustos", "Árvores", "Campo aberto", "Rocha")) {
            assertTrue(cartas.stream().anyMatch(c -> compras.contains(c.id()) && c.habitats().contains(habitat)),
                "Falta compra ao entrar em " + habitat);
            assertTrue(cartas.stream().anyMatch(c -> colocacoes.contains(c.id()) && c.habitats().contains(habitat)),
                "Falta colocação bônus em " + habitat);
        }

        var porId = cartas.stream().collect(java.util.stream.Collectors.toMap(c -> c.id(), c -> c));
        assertFalse(compras.contains("matrinxa"));
        assertFalse(colocacoes.contains("pacu-do-sao-francisco"));
        assertNull(porId.get("matrinxa").efeito());
        assertNull(porId.get("pacu-do-sao-francisco").efeito());
        for (String id : List.of("tatu-peba", "prea")) assertNull(porId.get(id).efeito(), id);
        assertTrue(porId.get("moco").efeito().contains("Combos de pontuação"));
        assertTrue(porId.get("quipa").efeito().contains("+2 pontos para o Quipá"));
        assertTrue(porId.get("moco").marcadores().contains("Consumidor de frutos"));
        assertTrue(porId.get("tatu-peba").marcadores().contains("Consumidor de frutos"));
        assertTrue(porId.get("prea").marcadores().contains("Consumidor de frutos"));
        assertTrue(porId.get("quipa").marcadores().contains("Frutífera"));
        for (String id : compras) assertNull(RegrasPredacao.obter(id), id + " não deve ser predador");
        for (String id : colocacoes) assertNull(RegrasPredacao.obter(id), id + " não deve ser predador");
    }

    @Test
    void predadoresNovosTêmPresasERecompensasRegistradasSemEnergiaPropria() {
        assertEquals(List.of("prea", "moco", "sapo-cururu", "falsa-coral"), RegrasPredacao.obter("furao").presas());
        assertEquals(List.of("prea", "moco", "calango", "sapo-cururu"), RegrasPredacao.obter("jararaca").presas());
        assertEquals(List.of("calango", "iguana", "teiu"), RegrasPredacao.obter("cobra-preta").presas());
        assertEquals(2, RegrasPredacao.pontos("furao", "prea"));
        assertEquals(2, RegrasPredacao.pontos("jararaca", "sapo-cururu"));
        assertEquals(2, RegrasPredacao.pontos("cobra-coral", "calango"));
        assertEquals(2, RegrasPredacao.pontos("traira", "piau"));
        assertEquals(1, RegrasPredacao.pontos("suindara", "prea"));
        assertEquals(1, RegrasPredacao.pontos("coruja-buraqueira", "prea"));
        assertEquals(1, RegrasPredacao.pontos("mao-pelada", "moco"));
        assertEquals(0, RegrasPredacao.energia("furao", "prea"));
    }

    @Test
    void predadoresMantemOsBonusDePredacaoAtualizados() {
        assertEquals(1, RegrasPredacao.pontos("cascavel", "prea"));
        assertEquals(1, RegrasPredacao.pontos("jaguatirica", "moco"));
        assertEquals(1, RegrasPredacao.pontos("jiboia-da-caatinga", "prea"));
        assertEquals(1, RegrasPredacao.pontos("mao-pelada", "moco"));
        assertEquals(2, RegrasPredacao.pontos("cobra-coral", "calango"));
        assertEquals(2, RegrasPredacao.pontos("traira", "piau"));
        assertEquals(2, RegrasPredacao.pontos("furao", "prea"));
        assertEquals(2, RegrasPredacao.pontos("jararaca", "sapo-cururu"));
        assertEquals(1, RegrasPredacao.pontos("suindara", "prea"));
        assertEquals(1, RegrasPredacao.pontos("coruja-buraqueira", "prea"));
    }

    @Test
    void cartasBalanceadasMantemCustosEPontosAprovadosERecompensaDoPacama() {
        var porId = catalogo.listarCartas().stream()
            .collect(java.util.stream.Collectors.toMap(c -> c.id(), c -> c));
        var valores = java.util.Map.of(
            "capivara", List.of(4, 4),
            "pira-tamandua", List.of(3, 3),
            "curimata-pacu", List.of(2, 2),
            "piau", List.of(3, 2),
            "junco", List.of(4, 3),
            "chapeu-de-couro", List.of(3, 3),
            "pacama", List.of(5, 8),
            "acara", List.of(1, 2),
            "lentilha-dagua", List.of(1, 2)
        );

        valores.forEach((id, esperado) -> assertEquals(esperado,
            List.of(porId.get(id).custo(), porId.get(id).pontosBase()), id));
        assertEquals(1, RegrasPredacao.pontos("pacama", "piau"));
        assertEquals(1, RegrasPredacao.pontos("pacama", "curimata-pacu"));
        assertEquals(1, RegrasPredacao.pontos("pacama", "acara"));
        assertEquals(1, RegrasPredacao.pontos("pacama", "pacu-do-sao-francisco"));
        assertTrue(porId.get("pacama").efeito().contains("Ganha +1 ponto por alimentação"));
    }

    @Test
    void cartasDaSegundaRevisaoMantemCustosEPontosAprovados() {
        var porId = catalogo.listarCartas().stream()
            .collect(java.util.stream.Collectors.toMap(c -> c.id(), c -> c));
        var valores = java.util.Map.ofEntries(
            java.util.Map.entry("mandacaru", List.of(4, 3)),
            java.util.Map.entry("arara-azul-de-lear", List.of(5, 7)),
            java.util.Map.entry("punare", List.of(3, 2)),
            java.util.Map.entry("macambira", List.of(3, 2)),
            java.util.Map.entry("calango", List.of(2, 1)),
            java.util.Map.entry("malva", List.of(1, 2)),
            java.util.Map.entry("chorozinho", List.of(2, 3)),
            java.util.Map.entry("jurema-branca", List.of(3, 3)),
            java.util.Map.entry("maracuja-do-mato", List.of(3, 2)),
            java.util.Map.entry("iguana", List.of(3, 4)),
            java.util.Map.entry("gato-mourisco", List.of(5, 5))
        );

        valores.forEach((id, esperado) -> assertEquals(esperado,
            List.of(porId.get(id).custo(), porId.get(id).pontosBase()), id));
    }

    @Test
    void cartasDaTerceiraRevisaoMantemCustosEPontosAprovados() {
        var porId = catalogo.listarCartas().stream()
            .collect(java.util.stream.Collectors.toMap(c -> c.id(), c -> c));
        var valores = java.util.Map.ofEntries(
            java.util.Map.entry("alfafinha-do-nordeste", List.of(1, 2)),
            java.util.Map.entry("raposa-do-campo", List.of(3, 4)),
            java.util.Map.entry("capim-panasco", List.of(1, 2)),
            java.util.Map.entry("capim-de-raiz", List.of(3, 3)),
            java.util.Map.entry("carcara", List.of(4, 5)),
            java.util.Map.entry("seriema", List.of(5, 5)),
            java.util.Map.entry("gaviao-caboclo", List.of(4, 4))
        );

        valores.forEach((id, esperado) -> assertEquals(esperado,
            List.of(porId.get(id).custo(), porId.get(id).pontosBase()), id));
    }

    @Test
    void cartasDaQuartaRevisaoMantemValoresEAjustesDeHabitatAprovados() {
        var porId = catalogo.listarCartas().stream()
            .collect(java.util.stream.Collectors.toMap(c -> c.id(), c -> c));
        var valores = java.util.Map.ofEntries(
            java.util.Map.entry("umburana-de-cambao", List.of(2, 2)),
            java.util.Map.entry("periquito-da-caatinga", List.of(3, 2)),
            java.util.Map.entry("quati", List.of(3, 3)),
            java.util.Map.entry("barauna", List.of(4, 3)),
            java.util.Map.entry("juazeiro", List.of(4, 3)),
            java.util.Map.entry("pereiro", List.of(4, 3)),
            java.util.Map.entry("licuri", List.of(4, 3)),
            java.util.Map.entry("guigo-da-caatinga", List.of(4, 3)),
            java.util.Map.entry("veado-catingueiro", List.of(4, 4)),
            java.util.Map.entry("umbuzeiro", List.of(3, 3)),
            java.util.Map.entry("pau-ferro", List.of(3, 3)),
            java.util.Map.entry("onca-parda", List.of(7, 8)),
            java.util.Map.entry("periquito-cara-suja", List.of(5, 7)),
            java.util.Map.entry("jacucaca", List.of(4, 5)),
            java.util.Map.entry("ararinha-azul", List.of(6, 8)),
            java.util.Map.entry("soldadinho-do-araripe", List.of(5, 7))
        );
        valores.forEach((id, esperado) -> assertEquals(esperado,
            List.of(porId.get(id).custo(), porId.get(id).pontosBase()), id));
        assertEquals(List.of("Arbustos"), porId.get("jacucaca").habitats());
        assertEquals(List.of("Água"), porId.get("soldadinho-do-araripe").habitats());
    }
}
