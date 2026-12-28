package br.com.ecossistemas.dto;

import java.util.Map;

public record IniciarMissaoHistoriaRequest(
    String nomeJogador,
    String missaoId,
    String personagemId,
    Map<String, Integer> cartasNoBaralho
) { }
