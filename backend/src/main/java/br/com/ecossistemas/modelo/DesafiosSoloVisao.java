package br.com.ecossistemas.modelo;

import java.util.List;

public record DesafiosSoloVisao(List<CartaPublica> oferta, CartaPublica escolhido, int progresso,
                              boolean cumprido, List<Resultado> resultados) {
    public record CartaPublica(String id, String titulo, String descricao, int valor, int meta) {}
    public record Resultado(int bloco, CartaPublica carta, int progresso, boolean cumprido, int ajuste) {}
}
