package br.com.ecossistemas.modelo;

import java.util.List;

public record CartaEmCampo(
    String idCarta,
    Carta carta,
    List<String> idsDasCopias,
    int pontosBase,
    int bonusPontos,
    boolean alimentacaoUsada,
    int pontosRegistradosNoBloco,
    int alimentacoes,
    int posicao
){
    public CartaEmCampo(String idCarta, Carta carta, List<String> idsDasCopias,
        int pontosBase, int bonusPontos, boolean alimentacaoUsada,
        int pontosRegistradosNoBloco) {
        this(idCarta, carta, idsDasCopias, pontosBase, bonusPontos,
            alimentacaoUsada, pontosRegistradosNoBloco, 0, -1);
    }

    public CartaEmCampo(
        String idCarta,
        Carta carta,
        List<String> idsDasCopias,
        int pontosBase,
        int bonusPontos,
        boolean alimentacaoUsada
    ) {
        this(idCarta, carta, idsDasCopias, pontosBase, bonusPontos,
            alimentacaoUsada, pontosBase + bonusPontos, 0, -1);
    }

    public CartaEmCampo(String idCarta, Carta carta, List<String> idsDasCopias,
        int pontosBase, int bonusPontos, boolean alimentacaoUsada,
        int pontosRegistradosNoBloco, int alimentacoes) {
        this(idCarta, carta, idsDasCopias, pontosBase, bonusPontos,
            alimentacaoUsada, pontosRegistradosNoBloco, alimentacoes, -1);
    }
}
