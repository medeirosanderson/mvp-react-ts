package br.com.ecossistemas.dto;

import java.util.Map;
import java.util.Set;

public record SalvarCampanhaRequest(
    String nome,
    int pontosPesquisa,
    Set<String> missoesLiberadas,
    Set<String> missoesConcluidas,
    Set<String> recompensasConcedidas,
    Set<String> cartasPesquisaveis,
    Map<String, Integer> cartasNaColecao,
    Map<String, Integer> cartasNoBaralho,
    boolean novaCampanha,
    boolean confirmarSobrescrita
) {
}
