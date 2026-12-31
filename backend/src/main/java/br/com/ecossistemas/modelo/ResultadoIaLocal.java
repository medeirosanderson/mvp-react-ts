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
    @Column(length = 16) private String dificuldade = "dificil";
    @Column private boolean bonusValidado;
    @Column private int xpGanho;
    @Column private int moedasGanhas;
    @Column private int xpPorPontuacao;
    @Column private int moedasPorPontuacao;
    @Column private int bonusVitoriaXp;
    @Column private int bonusVitoriaMoedas;
    private Instant recebidoEm;
    protected ResultadoIaLocal() {}
    public ResultadoIaLocal(String contaId, String partidaId, String vencedor, int pontosJogador, int pontosIa, int versao,
            String dificuldade, boolean bonusValidado, int xpGanho, int moedasGanhas, int xpPorPontuacao,
            int moedasPorPontuacao, int bonusVitoriaXp, int bonusVitoriaMoedas) {
        this.id = contaId + ":" + partidaId;
        this.contaId = contaId;
        this.vencedor = vencedor;
        this.pontosJogador = pontosJogador;
        this.pontosIa = pontosIa;
        this.versao = versao;
        this.dificuldade = dificuldade;
        this.bonusValidado = bonusValidado;
        this.xpGanho = xpGanho;
        this.moedasGanhas = moedasGanhas;
        this.xpPorPontuacao = xpPorPontuacao;
        this.moedasPorPontuacao = moedasPorPontuacao;
        this.bonusVitoriaXp = bonusVitoriaXp;
        this.bonusVitoriaMoedas = bonusVitoriaMoedas;
        this.recebidoEm = Instant.now();
    }
    public String getId() { return id; }
    public String getContaId() { return contaId; }
    public String getPartidaId() { return id.substring(contaId.length() + 1); }
    public String getVencedor() { return vencedor; }
    public int getPontosJogador() { return pontosJogador; }
    public int getPontosIa() { return pontosIa; }
    public String getDificuldade() { return dificuldade == null ? "dificil" : dificuldade; }
    public boolean isBonusValidado() { return bonusValidado; }
    public int getXpGanho() { return xpGanho; }
    public int getMoedasGanhas() { return moedasGanhas; }
    public int getXpPorPontuacao() { return xpPorPontuacao; }
    public int getMoedasPorPontuacao() { return moedasPorPontuacao; }
    public int getBonusVitoriaXp() { return bonusVitoriaXp; }
    public int getBonusVitoriaMoedas() { return bonusVitoriaMoedas; }
    public Instant getRecebidoEm() { return recebidoEm; }
}
