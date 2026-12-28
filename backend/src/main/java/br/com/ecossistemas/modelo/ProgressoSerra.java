package br.com.ecossistemas.modelo;

import java.util.List;

public record ProgressoSerra(
    int observacoesConcluidas,
    int turnosObservacao,
    int rodadasContidas,
    String faseIncendio,
    Integer campoAviso,
    List<Integer> focos,
    int turnoProximoEvento,
    boolean venceu,
    boolean falhou,
    String motivo,
    Integer turnoMinimoParaConcluirCacadas,
    int armazenamentosEnergia
) {
    public ProgressoSerra(int observacoesConcluidas, int turnosObservacao, int rodadasContidas,
        String faseIncendio, Integer campoAviso, List<Integer> focos, int turnoProximoEvento,
        boolean venceu, boolean falhou, String motivo, Integer turnoMinimoParaConcluirCacadas) {
        this(observacoesConcluidas, turnosObservacao, rodadasContidas, faseIncendio, campoAviso, focos,
            turnoProximoEvento, venceu, falhou, motivo, turnoMinimoParaConcluirCacadas, 0);
    }
    public ProgressoSerra(int observacoesConcluidas, int turnosObservacao, int rodadasContidas,
        String faseIncendio, Integer campoAviso, List<Integer> focos, int turnoProximoEvento,
        boolean venceu, boolean falhou, String motivo) {
        this(observacoesConcluidas, turnosObservacao, rodadasContidas, faseIncendio, campoAviso, focos,
            turnoProximoEvento, venceu, falhou, motivo, null, 0);
    }

    public static ProgressoSerra inicial() {
        return new ProgressoSerra(0, 0, 0, "INATIVO", null, List.of(), 0, false, false, "", null, 0);
    }
}
