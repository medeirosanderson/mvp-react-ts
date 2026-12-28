package br.com.ecossistemas.dto;

public record BaixarCartaRequest(
    String idDaCopia,
    int posicao
){
    public BaixarCartaRequest(String idDaCopia) { this(idDaCopia, -1); }
}
