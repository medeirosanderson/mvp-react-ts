package br.com.ecossistemas.dto;
import java.util.Map;

public record CriarPartidaRequest(String nomeJogador, Map<String, Integer> cartasPresetSolo) {
    public CriarPartidaRequest(String nomeJogador) { this(nomeJogador, null); }
}
