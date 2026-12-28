package br.com.ecossistemas.dto;

import java.util.List;

public record EscolhaCartasIniciaisRequest(
    List<String> idsCartasSelecionadas
) {
}