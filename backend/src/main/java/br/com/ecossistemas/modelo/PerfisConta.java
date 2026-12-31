package br.com.ecossistemas.modelo;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;

@Entity
@Table(name = "perfis_conta")
public class PerfisConta {
    @Id
    @Column(name = "conta_id", nullable = false, length = 36)
    private String contaId;
    @Column(name = "dados_json", nullable = false, columnDefinition = "text")
    private String dadosJson;
    @Column(name = "atualizado_em", nullable = false)
    private Instant atualizadoEm;

    protected PerfisConta() {}
    public PerfisConta(String contaId, String dadosJson) {
        this.contaId = contaId;
        atualizar(dadosJson);
    }
    public void atualizar(String dadosJson) {
        this.dadosJson = dadosJson;
        this.atualizadoEm = Instant.now();
    }
    public String getContaId() { return contaId; }
    public String getDadosJson() { return dadosJson; }
    public Instant getAtualizadoEm() { return atualizadoEm; }
}
