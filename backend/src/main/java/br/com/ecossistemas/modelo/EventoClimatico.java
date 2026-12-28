package br.com.ecossistemas.modelo;

public enum EventoClimatico {
    SECA_FORTE("Seca Forte"), TEMPO_SECO("Tempo Seco"), TEMPORAL("Temporal"),
    CHEIA("Cheia"), CALOR_ESCALDANTE("Calor Escaldante"),
    PRIMEIRAS_CHUVAS("Primeiras Chuvas"), CHUVA_FORA_DE_EPOCA("Chuva Fora de Época"),
    VENTO_FORTE("Vento Forte"), CALOR("Calor");

    private final String rotulo;

    EventoClimatico(String rotulo) { this.rotulo = rotulo; }

    public String rotulo() { return rotulo; }
}
