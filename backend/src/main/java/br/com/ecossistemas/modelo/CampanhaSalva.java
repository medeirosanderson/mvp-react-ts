package br.com.ecossistemas.modelo;

import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.MapKeyColumn;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;

@Entity
@Table(name = "campanhas_salvas")
public class CampanhaSalva {

    @Id
    @Column(name = "numero_espaco")
    private Integer numeroEspaco;

    @Column(name = "nome_campanha", nullable = false, length = 30)
    private String nome;

    @Column(name = "salvo_em", nullable = false)
    private Instant salvoEm;

    @Column(name = "pontos_pesquisa", nullable = false)
    private int pontosPesquisa;

    @ElementCollection(fetch = FetchType.LAZY)
    @CollectionTable(name = "campanha_missoes_liberadas", joinColumns = @JoinColumn(name = "numero_espaco"))
    @Column(name = "missao_id", nullable = false)
    private Set<String> missoesLiberadas = new HashSet<>();

    @ElementCollection(fetch = FetchType.LAZY)
    @CollectionTable(name = "campanha_missoes_concluidas", joinColumns = @JoinColumn(name = "numero_espaco"))
    @Column(name = "missao_id", nullable = false)
    private Set<String> missoesConcluidas = new HashSet<>();

    @ElementCollection(fetch = FetchType.LAZY)
    @CollectionTable(name = "campanha_recompensas_concedidas", joinColumns = @JoinColumn(name = "numero_espaco"))
    @Column(name = "recompensa_id", nullable = false)
    private Set<String> recompensasConcedidas = new HashSet<>();

    @ElementCollection(fetch = FetchType.LAZY)
    @CollectionTable(name = "campanha_cartas_pesquisaveis", joinColumns = @JoinColumn(name = "numero_espaco"))
    @Column(name = "carta_id", nullable = false)
    private Set<String> cartasPesquisaveis = new HashSet<>();

    @ElementCollection(fetch = FetchType.LAZY)
    @CollectionTable(name = "campanha_cartas_colecao", joinColumns = @JoinColumn(name = "numero_espaco"))
    @MapKeyColumn(name = "carta_id")
    @Column(name = "quantidade", nullable = false)
    private Map<String, Integer> cartasNaColecao = new HashMap<>();

    @ElementCollection(fetch = FetchType.LAZY)
    @CollectionTable(name = "campanha_cartas_baralho", joinColumns = @JoinColumn(name = "numero_espaco"))
    @MapKeyColumn(name = "carta_id")
    @Column(name = "quantidade", nullable = false)
    private Map<String, Integer> cartasNoBaralho = new HashMap<>();

    protected CampanhaSalva() {
    }

    public CampanhaSalva(
        int numeroEspaco,
        String nome,
        Instant salvoEm,
        int pontosPesquisa,
        Set<String> missoesLiberadas,
        Set<String> missoesConcluidas,
        Set<String> recompensasConcedidas,
        Set<String> cartasPesquisaveis,
        Map<String, Integer> cartasNaColecao,
        Map<String, Integer> cartasNoBaralho
    ) {
        this.numeroEspaco = numeroEspaco;
        atualizar(
            nome,
            salvoEm,
            pontosPesquisa,
            missoesLiberadas,
            missoesConcluidas,
            recompensasConcedidas,
            cartasPesquisaveis,
            cartasNaColecao,
            cartasNoBaralho
        );
    }

    public void atualizar(
        String nome,
        Instant salvoEm,
        int pontosPesquisa,
        Set<String> missoesLiberadas,
        Set<String> missoesConcluidas,
        Set<String> recompensasConcedidas,
        Set<String> cartasPesquisaveis,
        Map<String, Integer> cartasNaColecao,
        Map<String, Integer> cartasNoBaralho
    ) {
        this.nome = nome;
        this.salvoEm = salvoEm;
        this.pontosPesquisa = pontosPesquisa;
        this.missoesLiberadas = new HashSet<>(missoesLiberadas);
        this.missoesConcluidas = new HashSet<>(missoesConcluidas);
        this.recompensasConcedidas = new HashSet<>(recompensasConcedidas);
        this.cartasPesquisaveis = new HashSet<>(cartasPesquisaveis);
        this.cartasNaColecao = new HashMap<>(cartasNaColecao);
        this.cartasNoBaralho = new HashMap<>(cartasNoBaralho);
    }

    public Integer getNumeroEspaco() { return numeroEspaco; }
    public String getNome() { return nome; }
    public Instant getSalvoEm() { return salvoEm; }
    public int getPontosPesquisa() { return pontosPesquisa; }
    public Set<String> getMissoesLiberadas() { return Set.copyOf(missoesLiberadas); }
    public Set<String> getMissoesConcluidas() { return Set.copyOf(missoesConcluidas); }
    public Set<String> getRecompensasConcedidas() { return Set.copyOf(recompensasConcedidas); }
    public Set<String> getCartasPesquisaveis() { return Set.copyOf(cartasPesquisaveis); }
    public Map<String, Integer> getCartasNaColecao() { return Map.copyOf(cartasNaColecao); }
    public Map<String, Integer> getCartasNoBaralho() { return Map.copyOf(cartasNoBaralho); }
}
