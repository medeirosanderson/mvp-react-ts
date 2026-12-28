package br.com.ecossistemas.dto;

import java.time.Instant;

public record CampanhaSlotResponse(
    int numeroEspaco,
    boolean ocupado,
    String nome,
    String ultimaMissaoConcluida,
    Instant salvoEm,
    int pontosPesquisa
) {
}
