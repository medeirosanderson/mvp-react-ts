package br.com.ecossistemas.modelo;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;

@Entity
@Table(name = "autorizacoes_duelo_ia")
public class AutorizacaoDueloIa {
    @Id @Column(length = 36) private String id;
    @Column(nullable = false, length = 36) private String contaId;
    @Column(nullable = false, length = 16) private String dificuldade;
    @Column(nullable = false, length = 36) private String partidaId;
    @Column(nullable = false) private Instant criadaEm;
    @Column(nullable = false) private boolean usada;
    protected AutorizacaoDueloIa() {}
    public AutorizacaoDueloIa(String id, String contaId, String dificuldade, String partidaId) {
        this.id = id; this.contaId = contaId; this.dificuldade = dificuldade; this.partidaId = partidaId;
        this.criadaEm = Instant.now(); this.usada = false;
    }
    public String getId() { return id; }
    public String getContaId() { return contaId; }
    public String getDificuldade() { return dificuldade; }
    public String getPartidaId() { return partidaId; }
    public Instant getCriadaEm() { return criadaEm; }
    public boolean isUsada() { return usada; }
    public void marcarUsada() { this.usada = true; }
}
