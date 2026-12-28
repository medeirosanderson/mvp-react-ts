package br.com.ecossistemas.servico;

import java.util.List;
import java.util.Map;

/** Regras explícitas de presas. O tipo predador, por si só, não impede que uma carta seja presa. */
final class RegrasPredacao {
    record Regra(List<String> presas, int pontos, int energia) { }

    private static final Map<String, Regra> REGRAS = Map.ofEntries(
        Map.entry("pacama", new Regra(List.of("piau", "curimata-pacu", "acara", "pacu-do-sao-francisco"), 1, 0)),
        Map.entry("onca-parda", new Regra(List.of("cutia", "tatu-peba", "tamandua-mirim", "caititu", "veado-catingueiro", "capivara"), 2, 0)),
        Map.entry("cascavel", new Regra(List.of("prea", "moco", "cutia", "calango", "asa-branca", "periquito-da-caatinga", "galo-da-campina", "periquito-cara-suja", "soldadinho-do-araripe"), 1, 0)),
        Map.entry("cobra-coral", new Regra(List.of("calango"), 2, 0)),
        Map.entry("lontra-neotropical", new Regra(List.of("curimata-pacu", "piau", "traira", "pira-tamandua"), 2, 0)),
        Map.entry("traira", new Regra(List.of("curimata-pacu", "piau", "pira-tamandua"), 2, 0)),
        Map.entry("gato-mourisco", new Regra(List.of("cascavel", "cobra-coral", "jiboia-da-caatinga", "falsa-coral"), 2, 0)),
        Map.entry("jaguatirica", new Regra(List.of("moco", "prea", "cutia", "asa-branca", "calango", "periquito-da-caatinga", "galo-da-campina", "cascavel", "cobra-coral", "jiboia-da-caatinga"), 1, 0)),
        Map.entry("carcara", new Regra(List.of("calango", "cascavel", "cobra-coral"), 2, 0)),
        Map.entry("jiboia-da-caatinga", new Regra(List.of("prea", "moco", "cutia", "tatu-peba", "tamandua-mirim", "guigo-da-caatinga", "mao-pelada", "quati", "caititu"), 1, 0)),
        Map.entry("seriema", new Regra(List.of("calango", "cascavel", "cobra-coral"), 0, 0)),
        Map.entry("gaviao-caboclo", new Regra(List.of("periquito-da-caatinga", "galo-da-campina", "cascavel", "cobra-coral"), 2, 0)),
        Map.entry("suindara", new Regra(List.of("prea", "moco", "morcego-beija-flor", "calango", "sapo-cururu", "galo-da-campina"), 1, 0)),
        Map.entry("coruja-buraqueira", new Regra(List.of("prea", "moco", "morcego-beija-flor", "calango", "sapo-cururu"), 1, 0)),
        Map.entry("mao-pelada", new Regra(List.of("curimata-pacu", "piau", "traira", "pira-tamandua", "sapo-cururu", "galo-da-campina", "asa-branca", "moco"), 1, 0)),
        Map.entry("furao", new Regra(List.of("prea", "moco", "sapo-cururu", "falsa-coral"), 2, 0)),
        Map.entry("jararaca", new Regra(List.of("prea", "moco", "calango", "sapo-cururu"), 2, 0)),
        Map.entry("cobra-preta", new Regra(List.of("calango", "iguana", "teiu"), 2, 0))
    );

    static Regra obter(String predadorId) { return REGRAS.get(predadorId); }

    static int pontos(String predadorId, String presaId) {
        if ("onca-parda".equals(predadorId)) return "veado-catingueiro".equals(presaId) || "capivara".equals(presaId) ? 3 : 2;
        if ("seriema".equals(predadorId)) return "calango".equals(presaId) ? 1 : 2;
        return obter(predadorId).pontos();
    }

    static int energia(String predadorId, String presaId) {
        return 0;
    }

    private RegrasPredacao() { }
}
