package br.com.ecossistemas.modelo;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "contas_jogador", uniqueConstraints = {
    @UniqueConstraint(name = "uk_conta_jogador_nick_normalizado", columnNames = "nick_normalizado")
})
public class ContaJogador {

    @Id
    @Column(name = "id", nullable = false, length = 36)
    private String id;

    @Column(name = "nick", nullable = false, length = 24)
    private String nick;

    @Column(name = "nick_normalizado", nullable = false, length = 24)
    private String nickNormalizado;

    @Column(name = "senha_hash", nullable = false, length = 160)
    private String senhaHash;

    @Column(name = "google_sub", unique = true, length = 255)
    private String googleSub;

    @Column(name = "google_email", length = 254)
    private String googleEmail;

    @Column(name = "criada_em", nullable = false)
    private Instant criadaEm;

    protected ContaJogador() {
    }

    public ContaJogador(String nick, String nickNormalizado, String senhaHash, String googleSub, String googleEmail) {
        this.id = UUID.randomUUID().toString();
        this.nick = nick;
        this.nickNormalizado = nickNormalizado;
        this.senhaHash = senhaHash;
        this.googleSub = googleSub;
        this.googleEmail = googleEmail;
        this.criadaEm = Instant.now();
    }

    public String getId() { return id; }
    public String getNick() { return nick; }
    public String getNickNormalizado() { return nickNormalizado; }
    public String getSenhaHash() { return senhaHash; }
    public String getGoogleSub() { return googleSub; }
    public String getGoogleEmail() { return googleEmail; }
}
