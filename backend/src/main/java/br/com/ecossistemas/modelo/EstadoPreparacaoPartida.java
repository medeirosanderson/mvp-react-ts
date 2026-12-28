package br.com.ecossistemas.modelo;

import java.util.List;

public record EstadoPreparacaoPartida(
    Long idPartida,
    List<CartaDoBaralho> maoInicial,
    List<CartaDoBaralho> fileira,
    List<CartaDoBaralho> baralhoRestante,
    boolean escolhaInicialConcluida,
    int energiaInicial,
    int quantidadeEscolhas,
    EventoClimatico climaFixo,
    String personagemId,
    String missaoId,
    int limiteTurnosMissao
) {
    public EstadoPreparacaoPartida(Long idPartida, List<CartaDoBaralho> maoInicial,
        List<CartaDoBaralho> fileira, List<CartaDoBaralho> baralhoRestante,
        boolean escolhaInicialConcluida) {
        this(idPartida, maoInicial, fileira, baralhoRestante, escolhaInicialConcluida,
            3, 2, null, null, null, 0);
    }
}
