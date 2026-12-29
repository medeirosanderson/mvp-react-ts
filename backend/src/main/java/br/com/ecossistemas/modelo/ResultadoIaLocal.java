package br.com.ecossistemas.modelo;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "resultados_ia_local")
public class ResultadoIaLocal {
    @Id @Column(length = 73) private String id;
    @Column(nullable = false, length = 36) private String contaId;
    @Column(nullable = false, length = 8) private String vencedor;
    private int pontosJogador;
    private int pontosIa;
    private int versao;
    private Instant recebidoEm;
    protected ResultadoIaLocal() {}
    public ResultadoIaLocal(String contaId, String partidaId, String vencedor, int pontosJogador, int pontosIa, int versao) {
        this.id = contaId + ":" + partidaId;
        this.contaId = contaId;
        this.vencedor = vencedor;
        this.pontosJogador = pontosJogador;
        this.pontosIa = pontosIa;
        this.versao = versao;
        this.recebidoEm = Instant.now();
    }
}
