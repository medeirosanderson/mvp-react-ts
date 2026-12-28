package br.com.ecossistemas.dto;

import java.time.Instant;
import java.util.Map;
import java.util.Set;

public record CampanhaSalvaResponse(
    int numeroEspaco,
    String nome,
    Instant salvoEm,
    int pontosPesquisa,
    Set<String> missoesLiberadas,
    Set<String> missoesConcluidas,
    Set<String> recompensasConcedidas,
    Set<String> cartasPesquisaveis,
    Map<String, Integer> cartasNaColecao,
    Map<String, Integer> cartasNoBaralho
) {
}
