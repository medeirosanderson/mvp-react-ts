package br.com.ecossistemas.dto;

import java.util.List;

import br.com.ecossistemas.modelo.CartaDoBaralho;

public record VisaoPreparacaoJogador(
    int numeroJogador,
    List<CartaDoBaralho> maoInicial,
    List<CartaDoBaralho> fileira
) {
}