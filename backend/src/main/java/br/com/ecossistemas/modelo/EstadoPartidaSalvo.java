package br.com.ecossistemas.modelo;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "estado_partida_salvo")
public class EstadoPartidaSalvo {

    @Id
    @Column(name = "id_partida")
    private Long idPartida;

    @Column(nullable = false, length = 32)
    private String tipo;

    @Column(nullable = false, columnDefinition = "text")
    private String estadoJson;

    protected EstadoPartidaSalvo() { }

    public EstadoPartidaSalvo(Long idPartida, String tipo, String estadoJson) {
        this.idPartida = idPartida;
        this.tipo = tipo;
        this.estadoJson = estadoJson;
    }

    public Long getIdPartida() { return idPartida; }
    public String getTipo() { return tipo; }
    public String getEstadoJson() { return estadoJson; }
}
