package br.com.ecossistemas.servico;
import java.util.HashSet;
import java.util.Set;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.ArrayList;
import java.util.List;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.json.JsonMapper;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import br.com.ecossistemas.modelo.EstadoPartidaSalvo;
import br.com.ecossistemas.repositorio.EstadoPartidaSalvoRepositorio;
import br.com.ecossistemas.modelo.CartaDoBaralho;
import br.com.ecossistemas.modelo.EstadoPreparacaoPartida;
import java.util.Optional;
import br.com.ecossistemas.dto.VisaoPreparacaoJogador;
import br.com.ecossistemas.catalogo.CatalogoCaatinga;
import br.com.ecossistemas.modelo.Carta;
import br.com.ecossistemas.modelo.EventoClimatico;

@Service
public class PreparacaoPartidaServico {
    private final BaralhoCaatingaServico baralhoCaatingaServico;
    private final JogoSoloServico jogoSoloServico;
    private final CatalogoCaatinga catalogoCaatinga;
    private final EstadoPartidaSalvoRepositorio estadosSalvos;
    private final JsonMapper objectMapper;
    private List<CartaDoBaralho> retirarDoTopo(
        List<CartaDoBaralho> baralho,
        int quantidade
    ) {
        List<CartaDoBaralho> cartasRetiradas = new ArrayList<>();

        for (int indice = 0; indice < quantidade; indice++) {
            cartasRetiradas.add(baralho.remove(0));
        }

        return cartasRetiradas;
    }

    @Autowired
    public PreparacaoPartidaServico(
        BaralhoCaatingaServico baralhoCaatingaServico,
        JogoSoloServico jogoSoloServico,
        CatalogoCaatinga catalogoCaatinga,
        EstadoPartidaSalvoRepositorio estadosSalvos,
        JsonMapper objectMapper
    ) {
        this.baralhoCaatingaServico = baralhoCaatingaServico;
        this.jogoSoloServico = jogoSoloServico;
        this.catalogoCaatinga = catalogoCaatinga;
        this.estadosSalvos = estadosSalvos;
        this.objectMapper = objectMapper;
    }

    public PreparacaoPartidaServico(BaralhoCaatingaServico baralhoCaatingaServico,
        JogoSoloServico jogoSoloServico, CatalogoCaatinga catalogoCaatinga) {
        this(baralhoCaatingaServico, jogoSoloServico, catalogoCaatinga, null, JsonMapper.builder().build());
    }

    private final Map<Long, EstadoPreparacaoPartida> estadosPorPartida =
        new ConcurrentHashMap<>();

    public EstadoPreparacaoPartida iniciarPreparacao(Long idPartida) {
        return estadosPorPartida.computeIfAbsent(
            idPartida,
            id -> restaurarPreparacaoSolo(id).orElseGet(() -> distribuirCartas(id))
        );
    }

    public List<CartaDoBaralho> montarPresetSolo(Map<String, Integer> cartas) {
        if (cartas == null || cartas.isEmpty()) throw new IllegalArgumentException("Escolha um preset válido.");
        Map<String, Carta> catalogo = catalogoCaatinga.listarCartas().stream()
            .collect(java.util.stream.Collectors.toMap(Carta::id, carta -> carta));
        List<CartaDoBaralho> baralho = new ArrayList<>();
        for (Map.Entry<String, Integer> entrada : cartas.entrySet()) {
            Carta carta = catalogo.get(entrada.getKey());
            Integer quantidade = entrada.getValue();
            if (carta == null || quantidade == null || quantidade < 1 || quantidade > 2)
                throw new IllegalArgumentException("Cada espécie do preset deve existir no catálogo e ter uma ou duas cópias.");
            for (int copia = 1; copia <= quantidade; copia++)
                baralho.add(new CartaDoBaralho(carta.id() + "-" + copia, carta));
        }
        if (baralho.size() < 30 || baralho.size() > 50)
            throw new IllegalArgumentException("O preset precisa ter entre 30 e 50 cartas.");
        return List.copyOf(baralho);
    }

    public EstadoPreparacaoPartida iniciarPreparacaoSolo(Long idPartida, List<CartaDoBaralho> cartas) {
        EstadoPreparacaoPartida estado = estadosPorPartida.computeIfAbsent(idPartida, id -> {
            var salvo = restaurarPreparacaoSolo(id);
            if (salvo.isPresent()) return salvo.get();
            List<CartaDoBaralho> baralho = new ArrayList<>(cartas);
            java.util.Collections.shuffle(baralho);
            List<CartaDoBaralho> mao = retirarDoTopo(baralho, 2);
            List<CartaDoBaralho> fileira = retirarDoTopo(baralho, 5);
            return new EstadoPreparacaoPartida(idPartida, mao, fileira, baralho, false,
                5, 3, null, null, null, 0);
        });
        salvarPreparacaoSolo(estado);
        return estado;
    }

    private Optional<EstadoPreparacaoPartida> restaurarPreparacaoSolo(Long idPartida) {
        if (estadosSalvos == null) return Optional.empty();
        return estadosSalvos.findById(idPartida)
            .filter(salvo -> "PREPARACAO_SOLO".equals(salvo.getTipo()))
            .map(salvo -> {
                try {
                    return objectMapper.readValue(salvo.getEstadoJson(), EstadoPreparacaoPartida.class);
                } catch (JacksonException erro) {
                    throw new IllegalStateException("Não foi possível restaurar a preparação da partida Solo.", erro);
                }
            });
    }

    private void salvarPreparacaoSolo(EstadoPreparacaoPartida estado) {
        if (estadosSalvos == null) return;
        try {
            estadosSalvos.save(new EstadoPartidaSalvo(estado.idPartida(), "PREPARACAO_SOLO",
                objectMapper.writeValueAsString(estado)));
        } catch (JacksonException erro) {
            throw new IllegalStateException("Não foi possível salvar a preparação da partida Solo.", erro);
        }
    }

    public void abandonarPartida(Long idPartida) {
        estadosPorPartida.remove(idPartida);
        if (estadosSalvos != null) estadosSalvos.deleteById(idPartida);
    }

    public EstadoPreparacaoPartida iniciarPreparacaoHistoria(Long idPartida,
        Map<String, Integer> cartasDoBaralho, String personagemId, int energiaInicial,
        int quantidadeEscolhas, EventoClimatico climaFixo, String missaoId,
        int limiteTurnosMissao) {
        List<CartaDoBaralho> baralho = new ArrayList<>();
        Map<String, Carta> catalogo = catalogoCaatinga.listarCartas().stream()
            .collect(java.util.stream.Collectors.toMap(Carta::id, carta -> carta));
        if (cartasDoBaralho == null || cartasDoBaralho.isEmpty()) {
            throw new IllegalArgumentException("O baralho da campanha está vazio.");
        }
        for (Map.Entry<String, Integer> entrada : cartasDoBaralho.entrySet()) {
            Carta carta = catalogo.get(entrada.getKey());
            int quantidade = entrada.getValue() == null ? 0 : entrada.getValue();
            if (carta == null || quantidade < 1) {
                throw new IllegalArgumentException("O baralho contém uma carta inválida.");
            }
            for (int copia = 1; copia <= quantidade; copia++) {
                baralho.add(new CartaDoBaralho(carta.id() + "-" + copia, carta));
            }
        }
        if ("missao-13".equals(missaoId)) {
            adicionarCopiaDeApoio(baralho, catalogo, "piau", "piau-missao13-extra");
            adicionarCopiaDeApoio(baralho, catalogo, "curimata-pacu", "curimata-pacu-missao13-extra");
        }
        if (baralho.size() < 7 || baralho.size() > 50) {
            throw new IllegalArgumentException("O baralho precisa ter ao menos 7 cartas para a preparação e no máximo 50.");
        }
        java.util.Collections.shuffle(baralho);
        List<CartaDoBaralho> maoInicial = retirarDoTopo(baralho, 2);
        if ("missao-4".equals(missaoId)) {
            Carta onca = catalogo.get("onca-parda");
            if (onca == null) throw new IllegalStateException("A carta da Onça-parda não está no catálogo.");
            baralho.add(maoInicial.remove(maoInicial.size() - 1));
            maoInicial.add(new CartaDoBaralho("onca-parda-garantida", onca));
        }
        if ("missao-14".equals(missaoId)) {
            Carta carcara = catalogo.get("carcara");
            if (carcara == null) throw new IllegalStateException("A carta do Carcará não está no catálogo.");
            baralho.add(maoInicial.remove(maoInicial.size() - 1));
            maoInicial.add(new CartaDoBaralho("carcara-garantido", carcara));
        }
        if ("missao-13".equals(missaoId) && maoInicial.stream().noneMatch(copia -> "traira".equals(copia.carta().id()))) {
            Carta traira = catalogo.get("traira");
            if (traira == null) throw new IllegalStateException("A carta da Traíra não está no catálogo.");
            baralho.add(maoInicial.remove(maoInicial.size() - 1));
            maoInicial.add(new CartaDoBaralho("traira-garantida", traira));
        }
        List<CartaDoBaralho> fileira = retirarDoTopo(baralho, 5);
        EstadoPreparacaoPartida estado = new EstadoPreparacaoPartida(idPartida,
            maoInicial, fileira, baralho, false, energiaInicial, quantidadeEscolhas,
            climaFixo, personagemId, missaoId, limiteTurnosMissao);
        estadosPorPartida.put(idPartida, estado);
        return estado;
    }

    private void adicionarCopiaDeApoio(List<CartaDoBaralho> baralho, Map<String, Carta> catalogo,
        String idCarta, String idCopia) {
        Carta carta = catalogo.get(idCarta);
        if (carta == null) throw new IllegalStateException("A carta " + idCarta + " não está no catálogo.");
        baralho.add(new CartaDoBaralho(idCopia, carta));
    }

    public Optional<VisaoPreparacaoJogador> buscarVisaoJogador(
        Long idPartida,
        int numeroJogador
    ) {
        EstadoPreparacaoPartida estado = estadosPorPartida.get(idPartida);

        if (estado == null || numeroJogador != 1) {
            return Optional.empty();
        }

        return Optional.of(new VisaoPreparacaoJogador(
            1,
            estado.maoInicial(),
            estado.fileira()
        ));
    }

    public Optional<VisaoPreparacaoJogador> confirmarEscolhaInicial(
        Long idPartida,
        List<String> idsCartasSelecionadas
    ) {
        EstadoPreparacaoPartida estado = estadosPorPartida.get(idPartida);

        if (estado == null) {
            return Optional.empty();
        }

        if (estado.escolhaInicialConcluida()) {
            throw new IllegalArgumentException(
                "A escolha inicial já foi realizada."
            );
        }

        int quantidadeEscolhas = estado.quantidadeEscolhas();
        if (idsCartasSelecionadas == null || idsCartasSelecionadas.size() != quantidadeEscolhas) {
            throw new IllegalArgumentException(
                "Selecione a quantidade indicada de cartas."
            );
        }

        Set<String> idsSelecionados = new HashSet<>(idsCartasSelecionadas);

        if (idsSelecionados.size() != quantidadeEscolhas || idsSelecionados.contains(null)) {
            throw new IllegalArgumentException(
                "As duas cartas selecionadas devem ser diferentes."
            );
        }

        Set<String> idsDaFileira = new HashSet<>();

        for (CartaDoBaralho carta : estado.fileira()) {
            idsDaFileira.add(carta.idDaCopia());
        }

        if (!idsDaFileira.containsAll(idsSelecionados)) {
            throw new IllegalArgumentException(
                "Só é possível escolher cartas da fileira atual."
            );
        }

        List<CartaDoBaralho> maoInicial =
            new ArrayList<>(estado.maoInicial());
        List<CartaDoBaralho> cartasDevolvidas = new ArrayList<>();

        for (CartaDoBaralho carta : estado.fileira()) {
            if (idsSelecionados.contains(carta.idDaCopia())) {
                maoInicial.add(carta);
            } else {
                cartasDevolvidas.add(carta);
            }
        }

        List<CartaDoBaralho> baralhoRestante =
            new ArrayList<>(estado.baralhoRestante());
        baralhoRestante.addAll(cartasDevolvidas);

        EstadoPreparacaoPartida novoEstado = new EstadoPreparacaoPartida(
            idPartida,
            maoInicial,
            List.of(),
            baralhoRestante,
            true, estado.energiaInicial(), estado.quantidadeEscolhas(), estado.climaFixo(),
            estado.personagemId(), estado.missaoId(), estado.limiteTurnosMissao()
        );

        estadosPorPartida.put(idPartida, novoEstado);
        jogoSoloServico.iniciarPartida(novoEstado);

        return Optional.of(new VisaoPreparacaoJogador(
            1,
            maoInicial,
            List.of()
        ));
    }    
    
    private EstadoPreparacaoPartida distribuirCartas(Long idPartida) {
        List<CartaDoBaralho> baralho =
            baralhoCaatingaServico.criarBaralhoEmbaralhado();

        List<CartaDoBaralho> maoInicial = retirarDoTopo(baralho, 2);
        List<CartaDoBaralho> fileira = retirarDoTopo(baralho, 5);

        return new EstadoPreparacaoPartida(
            idPartida,
            maoInicial,
            fileira,
            baralho,
            false
        );
    }
}

