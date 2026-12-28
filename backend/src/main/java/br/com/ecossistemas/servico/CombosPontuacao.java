package br.com.ecossistemas.servico;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

/** Pares específicos de pontuação; cada carta participa de no máximo dois pares. */
final class CombosPontuacao {
    private static final Map<String, List<String>> PARCEIROS = Map.ofEntries(
        Map.entry("jacucaca", List.of("juazeiro", "mandacaru")),
        Map.entry("juazeiro", List.of("jacucaca", "soldadinho-do-araripe")),
        Map.entry("mandacaru", List.of("jacucaca", "morcego-beija-flor")),
        Map.entry("moco", List.of("xique-xique", "facheiro")),
        Map.entry("xique-xique", List.of("moco")),
        Map.entry("facheiro", List.of("moco", "morcego-beija-flor")),
        Map.entry("morcego-beija-flor", List.of("mandacaru", "facheiro")),
        Map.entry("periquito-da-caatinga", List.of("umbuzeiro", "oiticica")),
        Map.entry("oiticica", List.of("periquito-da-caatinga", "guigo-da-caatinga")),
        Map.entry("periquito-cara-suja", List.of("quixabeira", "carnauba")),
        Map.entry("capivara", List.of("cagado", "ingazeiro-de-margem")),
        Map.entry("cagado", List.of("capivara", "curimata-pacu")),
        Map.entry("curimata-pacu", List.of("cagado")),
        Map.entry("soldadinho-do-araripe", List.of("juazeiro", "ingazeiro-de-margem")),
        Map.entry("ingazeiro-de-margem", List.of("capivara", "soldadinho-do-araripe")),
        Map.entry("guigo-da-caatinga", List.of("licuri", "oiticica")),
        Map.entry("quati", List.of("umbuzeiro")),
        Map.entry("umbuzeiro", List.of("periquito-da-caatinga", "quati")),
        Map.entry("veado-catingueiro", List.of("faveleira", "marmeleiro-preto")),
        Map.entry("faveleira", List.of("veado-catingueiro")),
        Map.entry("marmeleiro-preto", List.of("veado-catingueiro", "abelha-jandaira")),
        Map.entry("abelha-jandaira", List.of("catingueira", "marmeleiro-preto")),
        Map.entry("catingueira", List.of("abelha-jandaira")),
        Map.entry("arara-azul-de-lear", List.of("quipa", "coroa-de-frade")),
        Map.entry("quipa", List.of("arara-azul-de-lear")),
        Map.entry("coroa-de-frade", List.of("arara-azul-de-lear")),
        Map.entry("ararinha-azul", List.of("licuri", "quixabeira")),
        Map.entry("licuri", List.of("ararinha-azul", "guigo-da-caatinga")),
        Map.entry("quixabeira", List.of("ararinha-azul", "periquito-cara-suja")),
        Map.entry("carnauba", List.of("periquito-cara-suja", "sagui")),
        Map.entry("sagui", List.of("carnauba")),
        Map.entry("cutia", List.of("maracuja-do-mato")),
        Map.entry("caititu", List.of("maracuja-do-mato")),
        Map.entry("maracuja-do-mato", List.of("cutia", "caititu"))
    );

    private CombosPontuacao() {}

    static Map<String, List<String>> parceiros() {
        return PARCEIROS;
    }

    static Map<String, Integer> calcular(Set<String> cartasAtivas) {
        Map<String, Set<String>> ativos = new LinkedHashMap<>();
        for (String carta : cartasAtivas) {
            for (String parceiro : PARCEIROS.getOrDefault(carta, List.of())) {
                if (cartasAtivas.contains(parceiro)) adicionarPar(ativos, carta, parceiro);
            }
        }
        return pontuar(ativos);
    }

    static Map<String, Integer> pontuar(Map<String, Set<String>> paresAtivos) {
        Map<String, Integer> bonus = new LinkedHashMap<>();
        paresAtivos.forEach((carta, parceiros) -> {
            int valorPorCombo = PARCEIROS.getOrDefault(carta, List.of()).size() == 1 ? 2 : 1;
            bonus.put(carta, parceiros.size() * valorPorCombo);
        });
        return Map.copyOf(bonus);
    }

    static boolean adicionarPar(Map<String, Set<String>> pares, String carta, String parceiro) {
        if (carta.equals(parceiro)) return false;
        Set<String> parceirosDaCarta = pares.computeIfAbsent(carta, ignorado -> new java.util.LinkedHashSet<>());
        Set<String> parceirosDaOutra = pares.computeIfAbsent(parceiro, ignorado -> new java.util.LinkedHashSet<>());
        if (parceirosDaCarta.contains(parceiro)) return true;
        if (parceirosDaCarta.size() >= 2 || parceirosDaOutra.size() >= 2) return false;
        parceirosDaCarta.add(parceiro);
        parceirosDaOutra.add(carta);
        return true;
    }
}
