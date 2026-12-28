package br.com.ecossistemas.modelo;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "partidas")
public class Partida {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "nome_jogador1")
    private String nomeJogador;

    protected Partida() {
    }

    public Partida(String nomeJogador) {
        this.nomeJogador = nomeJogador;
    }

    public Long getId() {
        return id;
    }

    public String getNomeJogador() {
        return nomeJogador;
    }
}