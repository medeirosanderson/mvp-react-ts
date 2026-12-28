package br.com.ecossistemas.modelo;

import java.util.List;

public record Carta(
    String id,
    String nome,
    String tipo,
    String biomaNatural,
    List<String> habitats,
    String habitatPrincipal,
    List<String> climas,
    int custo,
    int pontosBase,
    int copiasNoBaralho,
    String efeito,
    int tamanhoMedioCm,
    List<String> marcadores
) {
    public Carta(String id, String nome, String tipo, String biomaNatural, List<String> habitats,
        String habitatPrincipal, List<String> climas, int custo, int pontosBase,
        int copiasNoBaralho, String efeito, int tamanhoMedioCm) {
        this(id, nome, tipo, biomaNatural, habitats, habitatPrincipal, climas, custo,
            pontosBase, copiasNoBaralho, efeito, tamanhoMedioCm, List.of());
    }
}
