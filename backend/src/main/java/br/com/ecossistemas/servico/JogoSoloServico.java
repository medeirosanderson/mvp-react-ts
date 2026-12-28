package br.com.ecossistemas.servico;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

import tools.jackson.core.JacksonException;
import tools.jackson.databind.json.JsonMapper;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import br.com.ecossistemas.modelo.ProgressoSerra;
import br.com.ecossistemas.modelo.EstadoPartidaSalvo;
import br.com.ecossistemas.modelo.Carta;
import br.com.ecossistemas.modelo.CartaDoBaralho;
import br.com.ecossistemas.modelo.CartaEmCampo;
import br.com.ecossistemas.modelo.EstadoJogoSolo;
import br.com.ecossistemas.modelo.EstadoPreparacaoPartida;
import br.com.ecossistemas.modelo.EventoClimatico;
import br.com.ecossistemas.repositorio.EstadoPartidaSalvoRepositorio;
import static br.com.ecossistemas.modelo.EstadoJogoSolo.TURNOS_POR_BLOCO_SOLO;

@Service
public class JogoSoloServico {

    private static final int LIMITE_ENERGIA = 12;
    private static final int BLOCOS_MODO_SOLO = 3;
    private static final int PRIMEIRO_TURNO_CACADA = 8;
    private static final int INTERVALO_ENTRE_CACADAS = 5;
    private static final int META_CACADAS = 4;
    private static final int LIMITE_OFERTA_HABITAT = 3;
    private static final int QUANTIDADE_HABITAT_OFERTA = 3;
    private static final Set<String> CARTAS_COM_COLOCACAO_BONUS = Set.of(
        "calango", "macambira", "piau", "cancao", "junco", "pau-ferro", "capim-de-raiz"
    );
    private static final Set<String> CARTAS_COM_COMPRA_EXTRA_AO_BAIXAR = Set.of(
        "asa-branca", "galo-da-campina", "cagado", "punare", "chapeu-de-couro", "tamandua-bandeira"
    );

    private int limitarEnergia(int energia) {
        return Math.min(LIMITE_ENERGIA, energia);
    }

    private final Map<Long, EstadoJogoSolo> estadosPorPartida =
        new ConcurrentHashMap<>();
    private final Map<Long, DesafiosDaPartidaSolo> desafiosSolo = new ConcurrentHashMap<>();
    private final Map<Long, ProgressoSerra> progressosSerra = new ConcurrentHashMap<>();
    private final Map<Long, ConfiguracaoHistoria> configuracoesHistoria = new ConcurrentHashMap<>();
    private final Map<Long, Set<String>> habitatsComOfertaUsada = new ConcurrentHashMap<>();
    private final Map<Long, TurnoTrocaManual> ultimoTurnoComTrocaManual = new ConcurrentHashMap<>();
    private final EstadoPartidaSalvoRepositorio estadosSalvos;
    private final JsonMapper objectMapper;

    @Autowired
    public JogoSoloServico(EstadoPartidaSalvoRepositorio estadosSalvos, JsonMapper objectMapper) {
        this.estadosSalvos = estadosSalvos;
        this.objectMapper = objectMapper;
    }

    public JogoSoloServico() {
        this(null, JsonMapper.builder().build());
    }

    private record SnapshotSolo(EstadoJogoSolo estado, DesafiosDaPartidaSolo.Snapshot desafios,
                                Set<String> habitatsComOfertaUsada) { }

    public synchronized EstadoJogoSolo iniciarPartida(
        EstadoPreparacaoPartida estadoPreparacao
    ) {
        if (!estadoPreparacao.escolhaInicialConcluida()) {
            throw new IllegalArgumentException(
                "A escolha inicial ainda não foi concluída."
            );
        }

        ConfiguracaoHistoria historia = estadoPreparacao.missaoId() == null ? null :
            new ConfiguracaoHistoria(estadoPreparacao.missaoId(), estadoPreparacao.limiteTurnosMissao(),
                estadoPreparacao.personagemId(), estadoPreparacao.climaFixo());
        if (historia != null) configuracoesHistoria.put(estadoPreparacao.idPartida(), historia);
        List<EventoClimatico> eventos = new ArrayList<>(List.of(EventoClimatico.values()));
        Collections.shuffle(eventos);
        EventoClimatico eventoInicial = historia == null ? eventos.remove(0) : historia.climaFixo();
        if (historia != null) {
            eventos.clear();
            eventos.addAll(Collections.nCopies(60, historia.climaFixo()));
        }

        EstadoJogoSolo iniciado = estadosPorPartida.computeIfAbsent(
            estadoPreparacao.idPartida(),
            idPartida -> {
                if (historia == null) desafiosSolo.put(idPartida, new DesafiosDaPartidaSolo());
                habitatsComOfertaUsada.put(idPartida, ConcurrentHashMap.newKeySet());
                List<CartaDoBaralho> mao =
                    new ArrayList<>(estadoPreparacao.maoInicial());
                List<CartaDoBaralho> baralho =
                    new ArrayList<>(estadoPreparacao.baralhoRestante());
                List<CartaEmCampo> animaisIniciais = new ArrayList<>();
                int pontuacaoInicial = 0;
                if ("missao-13".equals(estadoPreparacao.missaoId())) {
                    CartaDoBaralho trairaInicial = mao.stream()
                        .filter(copia -> "traira".equals(copia.carta().id()))
                        .findFirst().orElse(null);
                    if (trairaInicial != null) {
                        mao.remove(trairaInicial);
                    } else {
                        trairaInicial = baralho.stream()
                            .filter(copia -> "traira".equals(copia.carta().id()))
                            .findFirst().orElse(null);
                        if (trairaInicial != null) baralho.remove(trairaInicial);
                    }
                    if (trairaInicial == null) {
                        throw new IllegalStateException("A Traíra inicial da missão Cadeia do Rio não está disponível.");
                    }
                    Carta traira = trairaInicial.carta();
                    animaisIniciais.add(new CartaEmCampo(traira.id(), traira,
                        List.of(trairaInicial.idDaCopia()), traira.pontosBase(), 0,
                        false, traira.pontosBase(), 0, 0));
                    pontuacaoInicial = traira.pontosBase();
                }
                if (eventoInicial == EventoClimatico.CHUVA_FORA_DE_EPOCA) {
                    for (int i = 0; i < 2 && mao.size() < 8 && !baralho.isEmpty(); i++) {
                        mao.add(baralho.remove(0));
                    }
                }
                List<Integer> vegetacaoAfetada = sortearCampos(2, quantidadeCamposAfetados(eventoInicial, true));
                List<Integer> animaisAfetados = sortearCampos(4, quantidadeCamposAfetados(eventoInicial, false));
                return new EstadoJogoSolo(
                    idPartida, List.copyOf(mao), List.copyOf(baralho),
                    List.of(), List.of(), List.copyOf(animaisIniciais), estadoPreparacao.energiaInicial(), 0, pontuacaoInicial, 1, 1,
                    false, false, eventoInicial, List.copyOf(eventos), 0, 0,
                    vegetacaoAfetada, animaisAfetados
                );
            }
        );
        if (ehSerra(iniciado.idPartida()) || "missao-2".equals(missaoSerra(iniciado.idPartida()))) {
            ProgressoSerra progressoInicial = "missao-14".equals(missaoSerra(iniciado.idPartida()))
                ? progressoDaEsperaPelaCacada(0, PRIMEIRO_TURNO_CACADA)
                : ProgressoSerra.inicial();
            progressosSerra.putIfAbsent(iniciado.idPartida(), progressoInicial);
        }
        return publicarEstado(iniciado);
    }

    public synchronized Optional<EstadoJogoSolo> baixarCarta(
        Long idPartida,
        String idDaCopia,
        int posicao
    ) {
        EstadoJogoSolo estado = estadosPorPartida.get(idPartida);

        if (estado == null) {
            return Optional.empty();
        }
        exigirEventoResolvido(estado);

        if (estado.acaoPrincipalRealizada()) {
            throw new IllegalArgumentException(
                "A ação principal deste turno já foi usada."
            );
        }

        if (idDaCopia == null || idDaCopia.isBlank()) {
            throw new IllegalArgumentException("Selecione uma carta.");
        }

        List<CartaDoBaralho> mao = new ArrayList<>(estado.mao());
        CartaDoBaralho selecionada = null;

        for (CartaDoBaralho copia : mao) {
            if (copia.idDaCopia().equals(idDaCopia)) {
                selecionada = copia;
                break;
            }
        }

        if (selecionada == null) {
            throw new IllegalArgumentException(
                "A carta selecionada não está na mão."
            );
        }

        Carta carta = selecionada.carta();
        boolean acaoExtra = CARTAS_COM_COLOCACAO_BONUS.contains(carta.id());
        int custoDaColocacao = carta.custo();

        if (estado.energia() < custoDaColocacao) {
            throw new IllegalArgumentException(
                "Energia insuficiente para baixar essa carta."
            );
        }

        List<CartaEmCampo> vegetacao =
            new ArrayList<>(estado.vegetacaoEmCampo());
        List<CartaEmCampo> animais =
            new ArrayList<>(estado.animaisEmCampo());
        int cartasHabitatAntes = contarHabitatPrincipal(carta.habitatPrincipal(), vegetacao, animais);
        Map<String, Integer> combosAntes = calcularPontosCombo(vegetacao, animais, ambientalista(idPartida),
            estado.eventoClimaticoAtual(), estado.camposVegetacaoAfetados(), estado.camposAnimaisAfetados());

        if ("Vegetação".equals(carta.tipo())) {
            adicionarCartaAoCampo(vegetacao, selecionada, 2, posicao);
        } else if ("Animal".equals(carta.tipo())) {
            adicionarCartaAoCampo(animais, selecionada, 4, posicao);
        } else {
            throw new IllegalArgumentException("Tipo de carta inválido.");
        }

        mao.remove(selecionada);

        List<CartaEmCampo> campoDaCarta = "Vegetação".equals(carta.tipo())
            ? vegetacao : animais;
        CartaEmCampo cartaEmCampo = campoDaCarta.stream()
            .filter(c -> c.idCarta().equals(carta.id())).findFirst().orElseThrow();
        boolean campoAfetado = campoAfetado(carta, cartaEmCampo.posicao(),
            estado.camposVegetacaoAfetados(), estado.camposAnimaisAfetados());
        int bonusEvento = cartaEmCampo.idsDasCopias().size() == 1 && campoAfetado
            ? calcularBonusPontosEvento(carta, estado.eventoClimaticoAtual(), cartaEmCampo.pontosBase())
            : 0;
        if (bonusEvento != 0) {
            int indiceCampo = campoDaCarta.indexOf(cartaEmCampo);
            campoDaCarta.set(indiceCampo, new CartaEmCampo(
                cartaEmCampo.idCarta(), cartaEmCampo.carta(), cartaEmCampo.idsDasCopias(),
                cartaEmCampo.pontosBase(), cartaEmCampo.bonusPontos() + bonusEvento,
                cartaEmCampo.alimentacaoUsada(),
                cartaEmCampo.pontosRegistradosNoBloco() + bonusEvento,
                cartaEmCampo.alimentacoes(), cartaEmCampo.posicao()
            ));
        }

        int bonusCombo = aplicarDeltaCombosPontos(combosAntes, vegetacao, animais, ambientalista(idPartida),
            estado.eventoClimaticoAtual(), estado.camposVegetacaoAfetados(), estado.camposAnimaisAfetados());
        List<String> habitatsProximaColocacao = List.of();
        List<CartaDoBaralho> baralhoRestante = new ArrayList<>(estado.baralhoRestante());
        List<CartaDoBaralho> descarte = new ArrayList<>(estado.descarte());
        String habitatEscolhaPendente = null;
        List<CartaDoBaralho> cartasOfertaHabitat = List.of();
        int cartasHabitatDepois = contarHabitatPrincipal(carta.habitatPrincipal(), vegetacao, animais);
        boolean completaTrioHabitat = carta.habitatPrincipal() != null
            && cartasHabitatAntes < QUANTIDADE_HABITAT_OFERTA
            && cartasHabitatDepois >= QUANTIDADE_HABITAT_OFERTA;
        Set<String> habitatsUsados = habitatsComOfertaUsada.computeIfAbsent(idPartida,
            ignorado -> ConcurrentHashMap.newKeySet());
        boolean temCartaParaComprar = !baralhoRestante.isEmpty() || !descarte.isEmpty();
        boolean ofertaHabitatPodeAbrir = completaTrioHabitat
            && !habitatsUsados.contains(carta.habitatPrincipal())
            && temCartaParaComprar;
        boolean compraExtraPorCarta = CARTAS_COM_COMPRA_EXTRA_AO_BAIXAR.contains(carta.id())
            && temCartaParaComprar
            && mao.size() < 8
            && (!ofertaHabitatPodeAbrir || mao.size() < 7);
        if (compraExtraPorCarta) {
            SaqueBaralho saque = sacarDoBaralho(baralhoRestante, descarte, 1);
            baralhoRestante = new ArrayList<>(saque.baralho());
            descarte = new ArrayList<>(saque.descarte());
            mao.addAll(saque.cartas());
        }
        if (completaTrioHabitat && (!baralhoRestante.isEmpty() || !descarte.isEmpty())
            && habitatsUsados.add(carta.habitatPrincipal())) {
            SaqueBaralho saque = sacarDoBaralho(baralhoRestante, descarte, LIMITE_OFERTA_HABITAT);
            baralhoRestante = new ArrayList<>(saque.baralho());
            descarte = new ArrayList<>(saque.descarte());
            List<CartaDoBaralho> oferta = new ArrayList<>(saque.cartas());
            if (!oferta.isEmpty()) {
                habitatEscolhaPendente = carta.habitatPrincipal();
                cartasOfertaHabitat = List.copyOf(oferta);
            }
        }

        EstadoJogoSolo novoEstado = new EstadoJogoSolo(
            idPartida,
            List.copyOf(mao),
            List.copyOf(baralhoRestante),
            List.copyOf(descarte),
            List.copyOf(vegetacao),
            List.copyOf(animais),
            estado.energia() - custoDaColocacao,
            estado.pontuacaoGeral(),
            estado.pontuacaoParcial() + carta.pontosBase() + bonusEvento + bonusCombo,
            estado.blocoAtual(),
            estado.turnoNoBloco(),
            !acaoExtra,
            false,
            estado.eventoClimaticoAtual(),
            estado.eventosClimaticosRestantes(), estado.cartasTrocaClimaticaPendente(),
            estado.energiaPendente(), estado.camposVegetacaoAfetados(), estado.camposAnimaisAfetados(),
            false, habitatsProximaColocacao, estado.progressoSerra(),
            habitatEscolhaPendente, cartasOfertaHabitat
        );

        var desafios = desafiosSolo.get(idPartida);
        if (desafios != null) desafios.registrarAdicao(carta);
        if (acaoExtra) ultimoTurnoComTrocaManual.remove(idPartida);
        estadosPorPartida.put(idPartida, novoEstado);
        return Optional.of(publicarEstado(novoEstado));
    }

    public synchronized Optional<EstadoJogoSolo> baixarCarta(Long idPartida, String idDaCopia) {
        return baixarCarta(idPartida, idDaCopia, -1);
    }

    public synchronized Optional<EstadoJogoSolo> moverCartaCampo(Long idPartida, String idCarta, int posicao) {
        EstadoJogoSolo estado = estadosPorPartida.get(idPartida);
        if (estado == null) return Optional.empty();
        exigirAcaoPrincipalDisponivel(estado);
        exigirEventoResolvido(estado);
        if (estado.jogoConcluido()) throw new IllegalArgumentException("A partida já foi concluída.");
        if (idCarta == null || idCarta.isBlank()) throw new IllegalArgumentException("Selecione uma carta do ecossistema.");

        boolean vegetacao = estado.vegetacaoEmCampo().stream().anyMatch(c -> c.idCarta().equals(idCarta));
        List<CartaEmCampo> campo = new ArrayList<>(vegetacao ? estado.vegetacaoEmCampo() : estado.animaisEmCampo());
        Map<String, Integer> combosAntes = calcularPontosCombo(estado.vegetacaoEmCampo(), estado.animaisEmCampo(),
            ambientalista(idPartida), estado.eventoClimaticoAtual(), estado.camposVegetacaoAfetados(), estado.camposAnimaisAfetados());
        int limite = vegetacao ? 2 : 4;
        int indice = -1;
        for (int i = 0; i < campo.size(); i++) if (campo.get(i).idCarta().equals(idCarta)) { indice = i; break; }
        if (indice < 0) throw new IllegalArgumentException("Essa carta não está no ecossistema.");
        if (posicao < 0 || posicao >= limite) throw new IllegalArgumentException("Posição de destino inválida.");
        CartaEmCampo carta = campo.get(indice);
        int posicaoOrigem = obterPosicao(campo, indice);
        if (posicaoOrigem == posicao) throw new IllegalArgumentException("A carta já está nesse espaço.");

        int indiceDestino = -1;
        for (int i = 0; i < campo.size(); i++) {
            if (i != indice && obterPosicao(campo, i) == posicao) { indiceDestino = i; break; }
        }
        CartaEmCampo cartaDestino = indiceDestino >= 0 ? campo.get(indiceDestino) : null;
        int bonusAntes = campoAfetado(carta.carta(), posicaoOrigem, estado.camposVegetacaoAfetados(), estado.camposAnimaisAfetados())
            ? calcularBonusPontosEvento(carta.carta(), estado.eventoClimaticoAtual(), carta.pontosBase()) : 0;
        int bonusDepois = campoAfetado(carta.carta(), posicao, estado.camposVegetacaoAfetados(), estado.camposAnimaisAfetados())
            ? calcularBonusPontosEvento(carta.carta(), estado.eventoClimaticoAtual(), carta.pontosBase()) : 0;
        int deltaClima = bonusDepois - bonusAntes;
        campo.set(indice, new CartaEmCampo(carta.idCarta(), carta.carta(), carta.idsDasCopias(),
            carta.pontosBase(), carta.bonusPontos() + deltaClima, carta.alimentacaoUsada(),
            carta.pontosRegistradosNoBloco() + deltaClima, carta.alimentacoes(), posicao));

        if (cartaDestino != null) {
            int bonusDestinoAntes = campoAfetado(cartaDestino.carta(), posicao, estado.camposVegetacaoAfetados(), estado.camposAnimaisAfetados())
                ? calcularBonusPontosEvento(cartaDestino.carta(), estado.eventoClimaticoAtual(), cartaDestino.pontosBase()) : 0;
            int bonusDestinoDepois = campoAfetado(cartaDestino.carta(), posicaoOrigem, estado.camposVegetacaoAfetados(), estado.camposAnimaisAfetados())
                ? calcularBonusPontosEvento(cartaDestino.carta(), estado.eventoClimaticoAtual(), cartaDestino.pontosBase()) : 0;
            int deltaDestino = bonusDestinoDepois - bonusDestinoAntes;
            deltaClima += deltaDestino;
            campo.set(indiceDestino, new CartaEmCampo(cartaDestino.idCarta(), cartaDestino.carta(), cartaDestino.idsDasCopias(),
                cartaDestino.pontosBase(), cartaDestino.bonusPontos() + deltaDestino, cartaDestino.alimentacaoUsada(),
                cartaDestino.pontosRegistradosNoBloco() + deltaDestino, cartaDestino.alimentacoes(), posicaoOrigem));
        }
        List<CartaEmCampo> novaVegetacao = new ArrayList<>(vegetacao ? campo : estado.vegetacaoEmCampo());
        List<CartaEmCampo> novosAnimais = new ArrayList<>(vegetacao ? estado.animaisEmCampo() : campo);
        deltaClima += aplicarDeltaCombosPontos(combosAntes, novaVegetacao, novosAnimais,
            ambientalista(idPartida), estado.eventoClimaticoAtual(), estado.camposVegetacaoAfetados(), estado.camposAnimaisAfetados());
        EstadoJogoSolo novo = new EstadoJogoSolo(
            estado.idPartida(), estado.mao(), estado.baralhoRestante(), estado.descarte(),
            List.copyOf(novaVegetacao), List.copyOf(novosAnimais), estado.energia(),
            estado.pontuacaoGeral(), estado.pontuacaoParcial() + deltaClima, estado.blocoAtual(),
            estado.turnoNoBloco(), estado.acaoPrincipalRealizada(), false, estado.eventoClimaticoAtual(),
            estado.eventosClimaticosRestantes(), estado.cartasTrocaClimaticaPendente(), estado.energiaPendente(),
            estado.camposVegetacaoAfetados(), estado.camposAnimaisAfetados(), true,
            estado.habitatsColocacaoBonus(), estado.progressoSerra(), estado.habitatEscolhaPendente(), estado.cartasOfertaHabitat()
        );
        estadosPorPartida.put(idPartida, novo);
        return Optional.of(publicarEstado(novo));
    }

    int calcularBonusPontosEvento(Carta carta, EventoClimatico evento, int pontosAtuais) {
        int bonus = 0;
        int penalidade = 0;
        switch (evento) {
            case SECA_FORTE -> {
                if (carta.climas().contains("Seca")) bonus = "Vegetação".equals(carta.tipo()) ? 2 : 1;
                if (carta.climas().contains("Chuva")) penalidade = 1;
            }
            case TEMPORAL -> {
                if (carta.climas().contains("Chuva")) bonus = "Vegetação".equals(carta.tipo()) ? 2 : 1;
                if (carta.climas().contains("Seca") || carta.climas().contains("Calor")) penalidade = 1;
            }
            case VENTO_FORTE -> { if (carta.climas().contains("Seca")) bonus = 2; }
            case PRIMEIRAS_CHUVAS -> { if (carta.climas().contains("Chuva")) bonus = 2; }
            case CHEIA -> {
                if (carta.climas().contains("Chuva")) bonus = 1;
                if (carta.climas().contains("Seca") || carta.climas().contains("Calor")) penalidade = 1;
            }
            case CALOR_ESCALDANTE -> {
                if (carta.climas().contains("Calor")) bonus = 1;
                if (carta.climas().contains("Chuva")) penalidade = 1;
            }
            case CALOR -> {
                if (carta.climas().contains("Calor")) bonus = 2;
                if (carta.climas().contains("Chuva")) penalidade = 1;
            }
            case CHUVA_FORA_DE_EPOCA -> {
                if ("Vegetação".equals(carta.tipo()) && carta.marcadores().contains("Frutífera")) bonus = 2;
            }
            default -> { }
        }
        return Math.max(-pontosAtuais, bonus - penalidade);
    }

    public synchronized Optional<EstadoJogoSolo> descartarCarta(
        Long idPartida,
        String idDaCopia
    ) {
        EstadoJogoSolo estado = estadosPorPartida.get(idPartida);

        if (estado == null) {
            return Optional.empty();
        }
        exigirEventoResolvido(estado);

        if (estado.jogoConcluido()) {
            throw new IllegalArgumentException("A partida já foi concluída.");
        }
        if (estado.acaoPrincipalRealizada()) {
            throw new IllegalArgumentException("A ação principal já foi usada neste turno.");
        }

        if (idDaCopia == null || idDaCopia.isBlank()) {
            throw new IllegalArgumentException("Selecione uma carta para descartar.");
        }

        List<CartaDoBaralho> mao = new ArrayList<>(estado.mao());
        CartaDoBaralho selecionada = mao.stream()
            .filter(copia -> copia.idDaCopia().equals(idDaCopia))
            .findFirst()
            .orElseThrow(() -> new IllegalArgumentException(
                "A carta selecionada não está na mão."
            ));

        mao.remove(selecionada);
        List<CartaDoBaralho> descarte = new ArrayList<>(estado.descarte());
        descarte.add(selecionada);

        EstadoJogoSolo novoEstado = new EstadoJogoSolo(
            estado.idPartida(),
            List.copyOf(mao),
            estado.baralhoRestante(),
            List.copyOf(descarte),
            estado.vegetacaoEmCampo(),
            estado.animaisEmCampo(),
            estado.energia(),
            estado.pontuacaoGeral(),
            estado.pontuacaoParcial(),
            estado.blocoAtual(),
            estado.turnoNoBloco(),
            true,
            false,
            estado.eventoClimaticoAtual(),
            estado.eventosClimaticosRestantes(),
            estado.cartasTrocaClimaticaPendente(), estado.energiaPendente() + 1, estado.camposVegetacaoAfetados(),
            estado.camposAnimaisAfetados(), estado.movimentoDoTurno(), estado.habitatsColocacaoBonus(),
            estado.progressoSerra(), estado.habitatEscolhaPendente(), estado.cartasOfertaHabitat()
        );

        estadosPorPartida.put(idPartida, novoEstado);
        return Optional.of(publicarEstado(novoEstado));
    }

    public synchronized Optional<EstadoJogoSolo> comprarCarta(Long idPartida) {
        EstadoJogoSolo estado = estadosPorPartida.get(idPartida);

        if (estado == null) {
            return Optional.empty();
        }
        exigirAcaoPrincipalDisponivel(estado);
        exigirEventoResolvido(estado);
        if (estado.jogoConcluido()) {
            throw new IllegalArgumentException("A partida já foi concluída.");
        }
        if (estado.energia() < 1) {
            throw new IllegalArgumentException("Energia insuficiente para comprar.");
        }
        if (estado.mao().size() >= 8) {
            throw new IllegalArgumentException(
                "A mão já está no limite de oito cartas."
            );
        }
        SaqueBaralho saque = sacarDoBaralho(estado.baralhoRestante(), estado.descarte(), 1);
        if (saque.cartas().isEmpty()) throw new IllegalArgumentException("A pilha de compra está vazia.");
        CartaDoBaralho comprada = saque.cartas().getFirst();

        List<CartaDoBaralho> mao = new ArrayList<>(estado.mao());
        mao.add(comprada);

        EstadoJogoSolo novoEstado = new EstadoJogoSolo(
            estado.idPartida(),
            List.copyOf(mao),
            saque.baralho(),
            saque.descarte(),
            estado.vegetacaoEmCampo(),
            estado.animaisEmCampo(),
            estado.energia() - 1,
            estado.pontuacaoGeral(),
            estado.pontuacaoParcial(),
            estado.blocoAtual(),
            estado.turnoNoBloco(),
            estado.acaoPrincipalRealizada(),
            false,
            estado.eventoClimaticoAtual(),
            estado.eventosClimaticosRestantes(),
            estado.cartasTrocaClimaticaPendente(), estado.energiaPendente(), estado.camposVegetacaoAfetados(),
            estado.camposAnimaisAfetados(), estado.movimentoDoTurno(), estado.habitatsColocacaoBonus(),
            estado.progressoSerra(), estado.habitatEscolhaPendente(), estado.cartasOfertaHabitat()
        );

        estadosPorPartida.put(idPartida, novoEstado);
        return Optional.of(publicarEstado(novoEstado));
    }

    public synchronized Optional<EstadoJogoSolo> resolverEscolhaHabitat(Long idPartida, String idDaCopia) {
        EstadoJogoSolo estado = estadosPorPartida.get(idPartida);
        if (estado == null) return Optional.empty();
        if (estado.habitatEscolhaPendente() == null || estado.cartasOfertaHabitat().isEmpty()) {
            throw new IllegalArgumentException("Não há uma escolha de carta de habitat pendente.");
        }
        CartaDoBaralho escolhida = estado.cartasOfertaHabitat().stream()
            .filter(copia -> copia.idDaCopia().equals(idDaCopia))
            .findFirst()
            .orElseThrow(() -> new IllegalArgumentException("Escolha uma das cartas reveladas."));
        if (estado.mao().size() >= 8) {
            throw new IllegalArgumentException("A mão já está no limite de oito cartas.");
        }

        List<CartaDoBaralho> mao = new ArrayList<>(estado.mao());
        mao.add(escolhida);
        List<CartaDoBaralho> baralho = new ArrayList<>(estado.baralhoRestante());
        estado.cartasOfertaHabitat().stream()
            .filter(copia -> !copia.idDaCopia().equals(escolhida.idDaCopia()))
            .forEach(baralho::add);
        Collections.shuffle(baralho);

        EstadoJogoSolo resolvido = new EstadoJogoSolo(
            estado.idPartida(), List.copyOf(mao), List.copyOf(baralho), estado.descarte(),
            estado.vegetacaoEmCampo(), estado.animaisEmCampo(), estado.energia(),
            estado.pontuacaoGeral(), estado.pontuacaoParcial(), estado.blocoAtual(),
            estado.turnoNoBloco(), estado.acaoPrincipalRealizada(), estado.jogoConcluido(),
            estado.eventoClimaticoAtual(), estado.eventosClimaticosRestantes(),
            estado.cartasTrocaClimaticaPendente(), estado.energiaPendente(),
            estado.camposVegetacaoAfetados(), estado.camposAnimaisAfetados(),
            estado.movimentoDoTurno(), estado.habitatsColocacaoBonus(), estado.progressoSerra(),
            null, List.of()
        );
        estadosPorPartida.put(idPartida, resolvido);
        return Optional.of(publicarEstado(resolvido));
    }

    public synchronized Optional<EstadoJogoSolo> trocarCartas(Long idPartida, List<String> idsDasCopias) {
        EstadoJogoSolo estado = estadosPorPartida.get(idPartida);
        if (estado == null) return Optional.empty();
        exigirAcaoPrincipalDisponivel(estado);
        exigirEventoResolvido(estado);
        if (estado.jogoConcluido()) throw new IllegalArgumentException("A partida já foi concluída.");
        TurnoTrocaManual turnoAtual = new TurnoTrocaManual(estado.blocoAtual(), estado.turnoNoBloco());
        if (turnoAtual.equals(ultimoTurnoComTrocaManual.get(idPartida))) {
            throw new IllegalArgumentException("A troca 2 por 1 só pode ser feita uma vez por turno.");
        }
        List<String> ids = idsDasCopias == null ? List.of() : idsDasCopias;
        if (ids.size() != 2 || ids.stream().distinct().count() != 2) {
            throw new IllegalArgumentException("Selecione exatamente duas cartas diferentes da mão.");
        }
        List<CartaDoBaralho> mao = new ArrayList<>(estado.mao());
        List<CartaDoBaralho> descarte = new ArrayList<>(estado.descarte());
        for (String id : ids) {
            CartaDoBaralho selecionada = mao.stream().filter(c -> c.idDaCopia().equals(id)).findFirst()
                .orElseThrow(() -> new IllegalArgumentException("As duas cartas precisam estar na mão."));
            mao.remove(selecionada);
            descarte.add(selecionada);
        }
        SaqueBaralho saque = sacarDoBaralho(estado.baralhoRestante(), descarte, 1);
        if (saque.cartas().isEmpty()) throw new IllegalArgumentException("A pilha de compra está vazia.");
        mao.addAll(saque.cartas());
        EstadoJogoSolo novo = new EstadoJogoSolo(
            estado.idPartida(), List.copyOf(mao), saque.baralho(), saque.descarte(),
            estado.vegetacaoEmCampo(), estado.animaisEmCampo(), estado.energia(),
            estado.pontuacaoGeral(), estado.pontuacaoParcial(), estado.blocoAtual(),
            estado.turnoNoBloco(), estado.acaoPrincipalRealizada(), false, estado.eventoClimaticoAtual(),
            estado.eventosClimaticosRestantes(), estado.cartasTrocaClimaticaPendente(), estado.energiaPendente(),
            estado.camposVegetacaoAfetados(), estado.camposAnimaisAfetados(), estado.movimentoDoTurno(),
            estado.habitatsColocacaoBonus(), estado.progressoSerra(), estado.habitatEscolhaPendente(), estado.cartasOfertaHabitat()
        );
        estadosPorPartida.put(idPartida, novo);
        ultimoTurnoComTrocaManual.put(idPartida, turnoAtual);
        return Optional.of(publicarEstado(novo));
    }

    public synchronized Optional<EstadoJogoSolo> removerCartaCampo(Long idPartida, String idCarta) {
        EstadoJogoSolo estado = estadosPorPartida.get(idPartida);
        if (estado == null) return Optional.empty();
        exigirAcaoPrincipalDisponivel(estado);
        exigirEventoResolvido(estado);
        if (incendioAtivo(idPartida)) throw new IllegalArgumentException("Não é possível descartar do ecossistema durante o incêndio.");
        if (estado.jogoConcluido()) {
            throw new IllegalArgumentException("A partida já foi concluída.");
        }
        if (idCarta == null || idCarta.isBlank()) {
            throw new IllegalArgumentException("Selecione uma carta do ecossistema.");
        }

        List<CartaEmCampo> vegetacao = new ArrayList<>(estado.vegetacaoEmCampo());
        List<CartaEmCampo> animais = new ArrayList<>(estado.animaisEmCampo());
        Map<String, Integer> combosAntes = calcularPontosCombo(vegetacao, animais, ambientalista(idPartida),
            estado.eventoClimaticoAtual(), estado.camposVegetacaoAfetados(), estado.camposAnimaisAfetados());
        CartaEmCampo removida = removerCartaDoCampo(vegetacao, idCarta);
        if (removida == null) removida = removerCartaDoCampo(animais, idCarta);
        if (removida == null) {
            throw new IllegalArgumentException("Essa carta não está no ecossistema.");
        }
        int deltaCombo = aplicarDeltaCombosPontos(combosAntes, vegetacao, animais, ambientalista(idPartida),
            estado.eventoClimaticoAtual(), estado.camposVegetacaoAfetados(), estado.camposAnimaisAfetados());

        List<CartaDoBaralho> descarte = new ArrayList<>(estado.descarte());
        for (String idDaCopia : removida.idsDasCopias()) {
            descarte.add(new CartaDoBaralho(idDaCopia, removida.carta()));
        }

        EstadoJogoSolo novoEstado = new EstadoJogoSolo(
            estado.idPartida(), estado.mao(), estado.baralhoRestante(),
            List.copyOf(descarte), List.copyOf(vegetacao), List.copyOf(animais),
            estado.energia(), estado.pontuacaoGeral(),
            estado.pontuacaoParcial() - removida.pontosRegistradosNoBloco() + deltaCombo,
            estado.blocoAtual(), estado.turnoNoBloco(), estado.acaoPrincipalRealizada(), false,
            estado.eventoClimaticoAtual(), estado.eventosClimaticosRestantes(),
            estado.cartasTrocaClimaticaPendente(), estado.energiaPendente(), estado.camposVegetacaoAfetados(),
            estado.camposAnimaisAfetados(), estado.movimentoDoTurno(), estado.habitatsColocacaoBonus(),
            estado.progressoSerra(), estado.habitatEscolhaPendente(), estado.cartasOfertaHabitat()
        );
        estadosPorPartida.put(idPartida, novoEstado);
        return Optional.of(publicarEstado(novoEstado));
    }

    private CartaEmCampo removerCartaDoCampo(List<CartaEmCampo> campo, String idCarta) {
        for (int i = 0; i < campo.size(); i++) {
            if (campo.get(i).idCarta().equals(idCarta)) {
                return campo.remove(i);
            }
        }
        return null;
    }

    public synchronized Optional<EstadoJogoSolo> alimentarPredador(
        Long idPartida, String idPredador, String idPresa
    ) {
        EstadoJogoSolo estado = estadosPorPartida.get(idPartida);
        if (estado == null) return Optional.empty();
        exigirEventoResolvido(estado);
        if (estado.acaoPrincipalRealizada() || estado.jogoConcluido()) {
            throw new IllegalArgumentException("A ação principal já foi usada.");
        }

        CartaDoBaralho presa = estado.mao().stream()
            .filter(c -> c.idDaCopia().equals(idPresa))
            .findFirst().orElseThrow(() -> new IllegalArgumentException("A presa não está na mão."));
        if (!"Animal".equals(presa.carta().tipo())) {
            throw new IllegalArgumentException("Predadores só podem comer animais.");
        }

        List<CartaEmCampo> animais = new ArrayList<>(estado.animaisEmCampo());
        int indice = -1;
        for (int i = 0; i < animais.size(); i++) {
            if (animais.get(i).idCarta().equals(idPredador)) { indice = i; break; }
        }
        if (indice < 0) throw new IllegalArgumentException("Esse predador não está no ecossistema.");

        CartaEmCampo predador = animais.get(indice);
        String id = predador.idCarta();
        int pontos;
        int energia;
        int energiaPendente = estado.energiaPendente();
        RegrasPredacao.Regra regra = RegrasPredacao.obter(id);
        if (regra == null || !regra.presas().contains(presa.carta().id())) {
            throw new IllegalArgumentException("Habilidade de predação não reconhecida.");
        }
        pontos = RegrasPredacao.pontos(id, presa.carta().id());
        energia = RegrasPredacao.energia(id, presa.carta().id());
        energia += (int) animais.stream()
            .filter(animal -> List.of("mao-pelada", "urubu-rei").contains(animal.idCarta()))
            .count();
        animais.set(indice, new CartaEmCampo(
            predador.idCarta(), predador.carta(), predador.idsDasCopias(),
            predador.pontosBase(), predador.bonusPontos() + pontos,
            predador.alimentacaoUsada(),
            predador.pontosRegistradosNoBloco() + pontos,
            predador.alimentacoes() + 1, predador.posicao()
        ));

        List<CartaDoBaralho> mao = new ArrayList<>(estado.mao());
        mao.remove(presa);
        List<CartaDoBaralho> descarte = new ArrayList<>(estado.descarte());
        descarte.add(presa);
        EstadoJogoSolo novo = new EstadoJogoSolo(
            estado.idPartida(), List.copyOf(mao), estado.baralhoRestante(),
            List.copyOf(descarte), estado.vegetacaoEmCampo(), List.copyOf(animais),
            limitarEnergia(estado.energia() + energia), estado.pontuacaoGeral(),
            estado.pontuacaoParcial() + pontos, estado.blocoAtual(),
            estado.turnoNoBloco(), true, false, estado.eventoClimaticoAtual(),
            estado.eventosClimaticosRestantes(), estado.cartasTrocaClimaticaPendente(),
            energiaPendente, estado.camposVegetacaoAfetados(), estado.camposAnimaisAfetados()
        );
        var desafios = desafiosSolo.get(idPartida);
        if (desafios != null) desafios.registrarAlimentacao(predador, animais);
        estadosPorPartida.put(idPartida, novo);
        return Optional.of(publicarEstado(novo));
    }

    public synchronized Optional<EstadoJogoSolo> resolverTrocaClimatica(
        Long idPartida, List<String> idsDasCopias
    ) {
        EstadoJogoSolo estado = estadosPorPartida.get(idPartida);
        if (estado == null) return Optional.empty();
        if (estado.cartasTrocaClimaticaPendente() != 2) {
            throw new IllegalArgumentException("Não há troca climática pendente.");
        }

        List<String> ids = idsDasCopias == null ? List.of() : idsDasCopias;
        if (!ids.isEmpty() && (ids.size() != 2 || ids.stream().distinct().count() != 2)) {
            throw new IllegalArgumentException(
                "Selecione exatamente duas cartas diferentes ou escolha continuar sem trocar."
            );
        }

        if (ids.isEmpty()) {
            EstadoJogoSolo resolvido = new EstadoJogoSolo(
                estado.idPartida(), estado.mao(), estado.baralhoRestante(),
                estado.descarte(), estado.vegetacaoEmCampo(), estado.animaisEmCampo(),
                estado.energia(), estado.pontuacaoGeral(), estado.pontuacaoParcial(),
                estado.blocoAtual(), estado.turnoNoBloco(), estado.acaoPrincipalRealizada(),
                estado.jogoConcluido(), estado.eventoClimaticoAtual(),
                estado.eventosClimaticosRestantes(), 0, estado.energiaPendente(), estado.camposVegetacaoAfetados(), estado.camposAnimaisAfetados()
            );
            estadosPorPartida.put(idPartida, resolvido);
            return Optional.of(publicarEstado(resolvido));
        }

        List<CartaDoBaralho> mao = new ArrayList<>(estado.mao());
        List<CartaDoBaralho> descarte = new ArrayList<>(estado.descarte());
        for (String id : ids) {
            CartaDoBaralho carta = mao.stream()
                .filter(c -> c.idDaCopia().equals(id))
                .findFirst()
                .orElseThrow(() -> new IllegalArgumentException(
                    "As cartas da troca precisam estar na mão."
                ));
            mao.remove(carta);
            descarte.add(carta);
        }
        SaqueBaralho saque = sacarDoBaralho(estado.baralhoRestante(), descarte, 2);
        mao.addAll(saque.cartas());

        EstadoJogoSolo resolvido = new EstadoJogoSolo(
            estado.idPartida(), List.copyOf(mao), saque.baralho(),
            saque.descarte(), estado.vegetacaoEmCampo(), estado.animaisEmCampo(),
            estado.energia(), estado.pontuacaoGeral(), estado.pontuacaoParcial(),
            estado.blocoAtual(), estado.turnoNoBloco(), estado.acaoPrincipalRealizada(),
            estado.jogoConcluido(), estado.eventoClimaticoAtual(),
            estado.eventosClimaticosRestantes(), 0, estado.energiaPendente(), estado.camposVegetacaoAfetados(), estado.camposAnimaisAfetados()
        );
        estadosPorPartida.put(idPartida, resolvido);
        return Optional.of(publicarEstado(resolvido));
    }

    private void exigirAcaoPrincipalDisponivel(EstadoJogoSolo estado) {
        if (estado.acaoPrincipalRealizada()) {
            throw new IllegalArgumentException("A ação principal deste turno já foi usada. Encerre o turno para continuar.");
        }
    }

    private void exigirEventoResolvido(EstadoJogoSolo estado) {
        var desafios = desafiosSolo.get(estado.idPartida());
        if (desafios != null && desafios.temOferta()) {
            throw new IllegalArgumentException("Escolha um objetivo antes de jogar.");
        }
        ProgressoSerra p = progressosSerra.get(estado.idPartida());
        if (p != null && (p.venceu() || p.falhou())) throw new IllegalArgumentException("A missão já foi encerrada.");
        if (estado.cartasTrocaClimaticaPendente() > 0) {
            throw new IllegalArgumentException(
                "Resolva a troca da Chuva Fora de Época antes de continuar."
            );
        }
        if (estado.habitatEscolhaPendente() != null) {
            throw new IllegalArgumentException("Escolha uma carta da oferta de habitat antes de continuar.");
        }
    }

    private void adicionarCartaAoCampo(
        List<CartaEmCampo> campo,
        CartaDoBaralho copia,
        int limiteDeEspacos,
        int posicaoSolicitada
    ) {
        Carta carta = copia.carta();
        if (posicaoSolicitada < -1 || posicaoSolicitada >= limiteDeEspacos) {
            throw new IllegalArgumentException("Posição de destino inválida.");
        }
        if (posicaoSolicitada >= 0 && posicaoOcupada(campo, posicaoSolicitada, carta.id())) {
            throw new IllegalArgumentException("Esse espaço do ecossistema já está ocupado.");
        }

        for (int indice = 0; indice < campo.size(); indice++) {
            CartaEmCampo existente = campo.get(indice);

            if (existente.idCarta().equals(carta.id())) {
                List<String> idsDasCopias =
                    new ArrayList<>(existente.idsDasCopias());
                idsDasCopias.add(copia.idDaCopia());

                campo.set(indice, new CartaEmCampo(
                    existente.idCarta(),
                    existente.carta(),
                    List.copyOf(idsDasCopias),
                    existente.pontosBase() + carta.pontosBase(),
                    existente.bonusPontos(),
                    existente.alimentacaoUsada(),
                    existente.pontosRegistradosNoBloco() + carta.pontosBase(),
                    existente.alimentacoes(), existente.posicao()
                ));
                return;
            }
        }

        int posicao = posicaoSolicitada >= 0 ? posicaoSolicitada : encontrarPosicaoLivre(campo, limiteDeEspacos);
        if (posicao < 0 || posicao >= limiteDeEspacos) throw new IllegalArgumentException("Não há espaço livre para esse tipo de carta.");
        if (posicaoOcupada(campo, posicao, null)) throw new IllegalArgumentException("Esse espaço do ecossistema já está ocupado.");

        campo.add(new CartaEmCampo(
            carta.id(),
            carta,
            List.of(copia.idDaCopia()),
            carta.pontosBase(),
            0,
            false,
            carta.pontosBase(),
            0,
            posicao
        ));
    }

    private int encontrarPosicaoLivre(List<CartaEmCampo> campo, int limite) {
        for (int posicao = 0; posicao < limite; posicao++) {
            if (!posicaoOcupada(campo, posicao, null)) return posicao;
        }
        return -1;
    }

    private int obterPosicao(List<CartaEmCampo> campo, int indice) {
        int posicao = campo.get(indice).posicao();
        return posicao >= 0 ? posicao : indice;
    }

    private boolean posicaoOcupada(List<CartaEmCampo> campo, int posicao, String ignorarId) {
        for (int indice = 0; indice < campo.size(); indice++) {
            CartaEmCampo carta = campo.get(indice);
            if (ignorarId != null && ignorarId.equals(carta.idCarta())) continue;
            if (obterPosicao(campo, indice) == posicao) return true;
        }
        return false;
    }

    public synchronized Optional<EstadoJogoSolo> escolherDesafio(Long idPartida, String objetivoId) {
        EstadoJogoSolo estado = estadosPorPartida.get(idPartida);
        if (estado == null) return Optional.empty();
        var desafios = desafiosSolo.get(idPartida);
        if (desafios == null || estado.jogoConcluido() || estado.cartasTrocaClimaticaPendente() > 0) {
            throw new IllegalArgumentException("Não há objetivo disponível neste momento.");
        }
        desafios.escolher(objetivoId, pontuacaoParaDesafio(estado));
        return Optional.of(publicarEstado(estado));
    }

    private int pontuacaoParaDesafio(EstadoJogoSolo estado) {
        return estado.pontuacaoGeral() + estado.pontuacaoParcial()
            + calcularPontosHabitatNoBloco(estado.vegetacaoEmCampo(), estado.animaisEmCampo());
    }

    public synchronized Optional<EstadoJogoSolo> encerrarTurno(Long idPartida) {
    EstadoJogoSolo estado = estadosPorPartida.get(idPartida);

    if (estado == null) {
        return Optional.empty();
    }
    exigirEventoResolvido(estado);

    if (estado.jogoConcluido()) {
        throw new IllegalArgumentException("A partida já foi concluída.");
    }

    ConfiguracaoHistoria historia = configuracoesHistoria.get(idPartida);
    if (historia != null && totalTurnos(estado) >= historia.limiteTurnos()) {
        EstadoJogoSolo encerrado = new EstadoJogoSolo(
            estado.idPartida(), estado.mao(), estado.baralhoRestante(), estado.descarte(),
            estado.vegetacaoEmCampo(), estado.animaisEmCampo(),
            limitarEnergia(estado.energia() + 1 + calcularBonusEnergia(estado) + estado.energiaPendente() + bonusCientista(idPartida)),
            estado.pontuacaoGeral() + estado.pontuacaoParcial() + calcularPontosHabitatNoBloco(estado.vegetacaoEmCampo(), estado.animaisEmCampo()) + bonusTempoSeco(estado), 0,
            estado.blocoAtual(), estado.turnoNoBloco(), false, true,
            estado.eventoClimaticoAtual(), estado.eventosClimaticosRestantes(), 0, 0,
            estado.camposVegetacaoAfetados(), estado.camposAnimaisAfetados());
        estadosPorPartida.put(idPartida, encerrado);
        return Optional.of(publicarEstado(encerrado));
    }

    var desafios = desafiosSolo.get(idPartida);
    if (desafios != null) {
        desafios.finalizarTurno(estado, pontuacaoParaDesafio(estado) +
            (estado.turnoNoBloco() == TURNOS_POR_BLOCO_SOLO ? bonusTempoSeco(estado) : 0),
            estado.turnoNoBloco() == TURNOS_POR_BLOCO_SOLO);
    }
    EstadoJogoSolo novoEstado;

    if (historia != null || estado.turnoNoBloco() < TURNOS_POR_BLOCO_SOLO) {
        novoEstado = new EstadoJogoSolo(
            estado.idPartida(),
            estado.mao(),
            estado.baralhoRestante(),
            estado.descarte(),
            estado.vegetacaoEmCampo(),
            estado.animaisEmCampo(),
            limitarEnergia(estado.energia() + 1 + calcularBonusEnergia(estado) + estado.energiaPendente() + bonusCientista(idPartida)),
            estado.pontuacaoGeral(),
            estado.pontuacaoParcial(),
            estado.blocoAtual(),
            estado.turnoNoBloco() + 1,
            false,
            false,
            estado.eventoClimaticoAtual(),
            estado.eventosClimaticosRestantes(), 0, 0,
            estado.camposVegetacaoAfetados(), estado.camposAnimaisAfetados()
        );
    } else if (estado.blocoAtual() < BLOCOS_MODO_SOLO) {
        List<CartaDoBaralho> baralho = new ArrayList<>(estado.baralhoRestante());
        EventoClimatico novoEvento = proximoEvento(estado);
        List<CartaDoBaralho> novoDescarte = new ArrayList<>(estado.descarte());
        List<CartaEmCampo> novaVegetacao = estado.vegetacaoEmCampo().stream()
            .map(planta -> new CartaEmCampo(planta.idCarta(), planta.carta(), planta.idsDasCopias(),
                planta.pontosBase(), 0, planta.alimentacaoUsada(), 0, planta.alimentacoes(), planta.posicao()))
            .collect(java.util.stream.Collectors.toCollection(ArrayList::new));
        List<CartaEmCampo> novosAnimais = estado.animaisEmCampo().stream()
            .map(a -> new CartaEmCampo(a.idCarta(), a.carta(), a.idsDasCopias(),
                a.pontosBase(), 0, a.alimentacaoUsada(), 0, a.alimentacoes(), a.posicao()))
            .collect(java.util.stream.Collectors.toCollection(ArrayList::new));
        List<Integer> vegetacaoAfetada = novoEvento == estado.eventoClimaticoAtual()
            ? estado.camposVegetacaoAfetados() : sortearCampos(2, quantidadeCamposAfetados(novoEvento, true));
        List<Integer> animaisAfetados = novoEvento == estado.eventoClimaticoAtual()
            ? estado.camposAnimaisAfetados() : sortearCampos(4, quantidadeCamposAfetados(novoEvento, false));
        if (desafios != null && estado.blocoAtual() == 2) desafios.sortear();
        boolean climaMudou = novoEvento != estado.eventoClimaticoAtual();
        int bonusNovoEvento = climaMudou
            ? aplicarEventoNasCartas(novaVegetacao, novosAnimais, novoEvento, vegetacaoAfetada, animaisAfetados)
            : 0;
        bonusNovoEvento += aplicarDeltaCombosPontos(Map.of(), novaVegetacao, novosAnimais,
            ambientalista(idPartida), novoEvento, vegetacaoAfetada, animaisAfetados);
        List<CartaDoBaralho> novaMao = new ArrayList<>(estado.mao());
        int cartasTrocaPendente = 0;
        if (novoEvento == EventoClimatico.CHUVA_FORA_DE_EPOCA) {
            if (novaMao.size() >= 8) {
                cartasTrocaPendente = 2;
            } else {
                SaqueBaralho saque = sacarDoBaralho(baralho, novoDescarte,
                    Math.min(2, 8 - novaMao.size()));
                baralho = new ArrayList<>(saque.baralho());
                novoDescarte = new ArrayList<>(saque.descarte());
                novaMao.addAll(saque.cartas());
            }
        }
        novoEstado = new EstadoJogoSolo(
            estado.idPartida(),
            List.copyOf(novaMao),
            List.copyOf(baralho),
            List.copyOf(novoDescarte),
            List.copyOf(novaVegetacao),
            List.copyOf(novosAnimais),
            limitarEnergia(estado.energia() + 1 + calcularBonusEnergia(novaVegetacao, novosAnimais, novoEvento, vegetacaoAfetada, animaisAfetados) + estado.energiaPendente() + bonusCientista(idPartida)),
            estado.pontuacaoGeral() + estado.pontuacaoParcial() + calcularPontosHabitatNoBloco(estado.vegetacaoEmCampo(), estado.animaisEmCampo()) + bonusTempoSeco(estado),
            bonusNovoEvento,
            estado.blocoAtual() + 1,
            1,
            false,
            false,
            novoEvento,
            eventosDepoisDoProximo(estado),
            cartasTrocaPendente, 0, vegetacaoAfetada, animaisAfetados
        );
    } else {
        novoEstado = new EstadoJogoSolo(
            estado.idPartida(),
            estado.mao(),
            estado.baralhoRestante(),
            estado.descarte(),
            estado.vegetacaoEmCampo(),
            estado.animaisEmCampo(),
            limitarEnergia(estado.energia() + 1),
            pontuacaoParaDesafio(estado) + bonusTempoSeco(estado) + (desafios == null ? 0 : desafios.ajusteFinal()),
            0,
            estado.blocoAtual(),
            TURNOS_POR_BLOCO_SOLO,
            true,
            true,
            estado.eventoClimaticoAtual(),
            estado.eventosClimaticosRestantes(), 0, 0,
            estado.camposVegetacaoAfetados(), estado.camposAnimaisAfetados()
        );
    }

    if (ehSerra(idPartida)) novoEstado = avancarSerra(estado, novoEstado);
    estadosPorPartida.put(idPartida, novoEstado);
    return Optional.of(publicarEstado(novoEstado));
}

private boolean ehSerra(Long id) {
    ConfiguracaoHistoria c = configuracoesHistoria.get(id);
    return c != null && List.of("missao-6", "missao-7", "missao-8", "missao-9",
        "missao-10", "missao-11", "missao-12", "missao-13", "missao-14",
        "missao-15", "missao-16", "missao-17", "missao-18", "missao-19").contains(c.missaoId());
}

private String missaoSerra(Long id) {
    ConfiguracaoHistoria c = configuracoesHistoria.get(id);
    return c == null ? "" : c.missaoId();
}

private boolean incendioAtivo(Long id) {
    ProgressoSerra p = progressosSerra.get(id);
    String missao = missaoSerra(id);
    return p != null && List.of("missao-9", "missao-16").contains(missao)
        && ("AVISO".equals(p.faseIncendio()) || "FOGO".equals(p.faseIncendio()));
}

private EstadoJogoSolo comProgresso(EstadoJogoSolo e, ProgressoSerra p) {
    return new EstadoJogoSolo(e.idPartida(), e.mao(), e.baralhoRestante(), e.descarte(),
        e.vegetacaoEmCampo(), e.animaisEmCampo(), e.energia(), e.pontuacaoGeral(),
        e.pontuacaoParcial(), e.blocoAtual(), e.turnoNoBloco(), e.acaoPrincipalRealizada(),
        e.jogoConcluido(), e.eventoClimaticoAtual(), e.eventosClimaticosRestantes(),
        e.cartasTrocaClimaticaPendente(), e.energiaPendente(), e.camposVegetacaoAfetados(),
        e.camposAnimaisAfetados(), e.movimentoDoTurno(), e.habitatsColocacaoBonus(), p,
        e.habitatEscolhaPendente(), e.cartasOfertaHabitat());
}

private EstadoJogoSolo publicarEstado(EstadoJogoSolo e) {
    boolean trocaUsada = new TurnoTrocaManual(e.blocoAtual(), e.turnoNoBloco())
        .equals(ultimoTurnoComTrocaManual.get(e.idPartida()));
    if (!ehSerra(e.idPartida()) && !"missao-2".equals(missaoSerra(e.idPartida()))) {
        EstadoJogoSolo publicado = comIndicadorTrocaManual(e, trocaUsada);
        estadosPorPartida.put(e.idPartida(), publicado);
            salvarEstadoSolo(publicado);
        return publicado;
    }
    ConfiguracaoHistoria config = configuracoesHistoria.get(e.idPartida());
    ProgressoSerra p = progressosSerra.getOrDefault(e.idPartida(), ProgressoSerra.inicial());
    List<CartaEmCampo> cartas = new ArrayList<>(e.vegetacaoEmCampo());
    cartas.addAll(e.animaisEmCampo());
    int pontos = e.pontuacaoGeral() + e.pontuacaoParcial() +
        (e.jogoConcluido() ? 0 : calcularPontosHabitatNoBloco(e.vegetacaoEmCampo(), e.animaisEmCampo()));
    long rocha = cartas.stream().filter(c -> "Rocha".equals(c.carta().habitatPrincipal())).count();
    long agua = cartas.stream().filter(c -> "Água".equals(c.carta().habitatPrincipal())).count();
    long arvores = cartas.stream().filter(c -> "Árvores".equals(c.carta().habitatPrincipal())).count();
    int campos = e.vegetacaoEmCampo().size() + e.animaisEmCampo().size();
    boolean bonusDeColocacaoPendente = !e.habitatsColocacaoBonus().isEmpty();
    boolean venceu = !bonusDeColocacaoPendente && e.habitatEscolhaPendente() == null && switch (config.missaoId()) {
        case "missao-2" -> p.armazenamentosEnergia() >= 3 && pontos >= 30;
        case "missao-6" -> rocha >= 3 && pontos >= 40;
        case "missao-7" -> agua >= 2 && arvores >= 2 && pontos >= 35;
        case "missao-8" -> cumpriuSinaisDesequilibrio(p.observacoesConcluidas(), pontos);
        case "missao-9" -> cumpriuSerraEmAlerta(p.rodadasContidas(), e.vegetacaoEmCampo(), e.animaisEmCampo(),
            e.camposVegetacaoAfetados(), e.camposAnimaisAfetados());
        case "missao-14" -> cumpriuCacadaNasMargens(p.rodadasContidas(), pontos);
        case "missao-16" -> p.rodadasContidas() >= 3 && pontos >= 50;
        case "missao-19" -> p.observacoesConcluidas() >= 2 && campos == 6 && pontos >= 50;
        default -> false;
    };
    Integer conclusaoMaisCedo = "missao-14".equals(config.missaoId()) && !venceu && p.rodadasContidas() < META_CACADAS
        ? Math.max(totalTurnos(e), p.turnoProximoEvento())
            + INTERVALO_ENTRE_CACADAS * (META_CACADAS - p.rodadasContidas() - 1)
        : null;
    boolean semTempoParaCacadas = conclusaoMaisCedo != null && conclusaoMaisCedo > config.limiteTurnos();
    boolean falhou = !venceu && (p.falhou() || e.jogoConcluido() || semTempoParaCacadas);
    String motivo = venceu ? "Todos os critérios da missão foram cumpridos." :
        falhou && p.motivo().isEmpty() ? "O limite de turnos terminou." : p.motivo();
    if (semTempoParaCacadas) {
        int faltam = META_CACADAS - p.rodadasContidas();
        String pendencia = faltam == 1 ? "Falta 1 caçada." : "Faltam " + faltam + " caçadas.";
        motivo = pendencia + " A última só poderia ser concluída no turno " + conclusaoMaisCedo
            + ", depois do limite de " + config.limiteTurnos() + " turnos.";
    }
    p = new ProgressoSerra(p.observacoesConcluidas(), p.turnosObservacao(), p.rodadasContidas(),
        p.faseIncendio(), p.campoAviso(), p.focos(), p.turnoProximoEvento(), venceu, falhou, motivo,
        conclusaoMaisCedo, p.armazenamentosEnergia());
    progressosSerra.put(e.idPartida(), p);
    EstadoJogoSolo publicado = comIndicadorTrocaManual(comProgresso(e, p), trocaUsada);
    estadosPorPartida.put(e.idPartida(), publicado);
        salvarEstadoSolo(publicado);
    return publicado;
}

    private void salvarEstadoSolo(EstadoJogoSolo estado) {
        if (estadosSalvos == null || estado.desafiosSolo() == null) return;
        DesafiosDaPartidaSolo desafios = desafiosSolo.get(estado.idPartida());
        if (desafios == null) return;
        SnapshotSolo snapshot = new SnapshotSolo(estado, desafios.snapshot(),
            Set.copyOf(habitatsComOfertaUsada.getOrDefault(estado.idPartida(), Set.of())));
        try {
            estadosSalvos.save(new EstadoPartidaSalvo(estado.idPartida(), "SOLO",
                objectMapper.writeValueAsString(snapshot)));
        } catch (JacksonException erro) {
            throw new IllegalStateException("Não foi possível salvar o estado da partida Solo.", erro);
        }
    }

    private EstadoJogoSolo restaurarEstadoSolo(Long idPartida) {
        if (estadosSalvos == null) return null;
        return estadosSalvos.findById(idPartida)
            .filter(salvo -> "SOLO".equals(salvo.getTipo()))
            .map(salvo -> {
                try {
                    SnapshotSolo snapshot = objectMapper.readValue(salvo.getEstadoJson(), SnapshotSolo.class);
                    if (snapshot.desafios() != null) desafiosSolo.put(idPartida,
                        DesafiosDaPartidaSolo.restaurar(snapshot.desafios()));
                    habitatsComOfertaUsada.put(idPartida, ConcurrentHashMap.newKeySet());
                    if (snapshot.habitatsComOfertaUsada() != null) {
                        habitatsComOfertaUsada.get(idPartida).addAll(snapshot.habitatsComOfertaUsada());
                    }
                    estadosPorPartida.put(idPartida, snapshot.estado());
                    return snapshot.estado();
                } catch (JacksonException erro) {
                    throw new IllegalStateException("Não foi possível restaurar o estado da partida Solo.", erro);
                }
            }).orElse(null);
    }

    public synchronized void abandonarPartida(Long idPartida) {
        estadosPorPartida.remove(idPartida);
        desafiosSolo.remove(idPartida);
        progressosSerra.remove(idPartida);
        configuracoesHistoria.remove(idPartida);
        habitatsComOfertaUsada.remove(idPartida);
        ultimoTurnoComTrocaManual.remove(idPartida);
        if (estadosSalvos != null) estadosSalvos.deleteById(idPartida);
    }

private EstadoJogoSolo comIndicadorTrocaManual(EstadoJogoSolo e, boolean usada) {
    var desafios = desafiosSolo.get(e.idPartida());
    return new EstadoJogoSolo(e.idPartida(), e.mao(), e.baralhoRestante(), e.descarte(),
        e.vegetacaoEmCampo(), e.animaisEmCampo(), e.energia(), e.pontuacaoGeral(), e.pontuacaoParcial(),
        e.blocoAtual(), e.turnoNoBloco(), e.acaoPrincipalRealizada(), e.jogoConcluido(),
        e.eventoClimaticoAtual(), e.eventosClimaticosRestantes(), e.cartasTrocaClimaticaPendente(),
        e.energiaPendente(), e.camposVegetacaoAfetados(), e.camposAnimaisAfetados(),
        e.movimentoDoTurno(), e.habitatsColocacaoBonus(), e.progressoSerra(),
        e.habitatEscolhaPendente(), e.cartasOfertaHabitat(), usada,
        desafios == null ? null : desafios.visao(e, pontuacaoParaDesafio(e)));
}

static boolean cumpriuSinaisDesequilibrio(int observacoesConcluidas, int pontuacao) {
    return observacoesConcluidas >= 2 && pontuacao >= 35;
}

static boolean cumpriuCacadaNasMargens(int cacadasConcluidas, int pontuacao) {
    return cacadasConcluidas >= META_CACADAS && pontuacao >= 30;
}

static boolean habitatsNosCamposSecaForteAtendidos(List<CartaEmCampo> vegetacao,
    List<CartaEmCampo> animais, List<Integer> camposVegetacaoAfetados, List<Integer> camposAnimaisAfetados) {
    if (camposVegetacaoAfetados.size() != 1 || camposAnimaisAfetados.size() != 2) return false;
    boolean animaisDeRochaPresentes = camposAnimaisAfetados.stream().allMatch(posicao -> animais.stream()
        .anyMatch(carta -> carta.posicao() == posicao && carta.carta().habitats().contains("Rocha")));
    boolean vegetacaoCompativelPresente = camposVegetacaoAfetados.stream().allMatch(posicao -> vegetacao.stream()
        .anyMatch(carta -> carta.posicao() == posicao && carta.carta().habitats().stream()
            .anyMatch(habitat -> List.of("Rocha", "Arbustos").contains(habitat))));
    return animaisDeRochaPresentes && vegetacaoCompativelPresente;
}

static boolean cumpriuSerraEmAlerta(int rodadasContidas, List<CartaEmCampo> vegetacao,
    List<CartaEmCampo> animais, List<Integer> camposVegetacaoAfetados, List<Integer> camposAnimaisAfetados) {
    return rodadasContidas >= 2 && habitatsNosCamposSecaForteAtendidos(
        vegetacao, animais, camposVegetacaoAfetados, camposAnimaisAfetados);
}

private EstadoJogoSolo trocarClimaHistoria(EstadoJogoSolo e, EventoClimatico clima) {
    Map<String, Integer> combosAntes = calcularPontosCombo(e.vegetacaoEmCampo(), e.animaisEmCampo(),
        ambientalista(e.idPartida()), e.eventoClimaticoAtual(), e.camposVegetacaoAfetados(), e.camposAnimaisAfetados());
    List<Integer> veg = sortearCampos(2, quantidadeCamposAfetados(clima, true));
    List<Integer> ani = sortearCampos(4, quantidadeCamposAfetados(clima, false));
    List<CartaEmCampo> vegetacao = new ArrayList<>(e.vegetacaoEmCampo());
    List<CartaEmCampo> animais = new ArrayList<>(e.animaisEmCampo());
    int delta = 0;
    for (boolean planta : List.of(true, false)) {
        List<CartaEmCampo> campo = planta ? vegetacao : animais;
        List<Integer> antigos = planta ? e.camposVegetacaoAfetados() : e.camposAnimaisAfetados();
        List<Integer> novos = planta ? veg : ani;
        for (int i = 0; i < campo.size(); i++) {
            CartaEmCampo c = campo.get(i);
            int antes = antigos.contains(c.posicao()) ? calcularBonusPontosEvento(c.carta(), e.eventoClimaticoAtual(), c.pontosBase()) : 0;
            int depois = novos.contains(c.posicao()) ? calcularBonusPontosEvento(c.carta(), clima, c.pontosBase()) : 0;
            int diferenca = depois - antes;
            delta += diferenca;
            campo.set(i, new CartaEmCampo(c.idCarta(), c.carta(), c.idsDasCopias(), c.pontosBase(),
                c.bonusPontos() + diferenca, c.alimentacaoUsada(), c.pontosRegistradosNoBloco() + diferenca,
                c.alimentacoes(), c.posicao()));
        }
    }
    delta += aplicarDeltaCombosPontos(combosAntes, vegetacao, animais, ambientalista(e.idPartida()), clima, veg, ani);
    return new EstadoJogoSolo(e.idPartida(), e.mao(), e.baralhoRestante(), e.descarte(), List.copyOf(vegetacao),
        List.copyOf(animais), e.energia(), e.pontuacaoGeral() + bonusTempoSeco(e), e.pontuacaoParcial() + delta,
        e.blocoAtual(), e.turnoNoBloco(), e.acaoPrincipalRealizada(), e.jogoConcluido(),
        clima, e.eventosClimaticosRestantes(), 0, e.energiaPendente(), veg, ani, e.movimentoDoTurno());
}

private int cartasBeneficiadasPeloClima(EstadoJogoSolo e) {
    int total = 0;
    for (CartaEmCampo c : e.vegetacaoEmCampo()) if (e.camposVegetacaoAfetados().contains(c.posicao())
        && calcularBonusPontosEvento(c.carta(), e.eventoClimaticoAtual(), c.pontosBase()) > 0) total++;
    for (CartaEmCampo c : e.animaisEmCampo()) if (e.camposAnimaisAfetados().contains(c.posicao())
        && calcularBonusPontosEvento(c.carta(), e.eventoClimaticoAtual(), c.pontosBase()) > 0) total++;
    return total;
}

private EstadoJogoSolo avancarSerra(EstadoJogoSolo anterior, EstadoJogoSolo proximo) {
    Long id = anterior.idPartida();
    ProgressoSerra p = progressosSerra.get(id);
    if (p == null || p.venceu() || p.falhou()) return proximo;
    int turno = totalTurnos(proximo);
    String missao = missaoSerra(id);
    if ("missao-8".equals(missao) || "missao-19".equals(missao)) {
        int observacoes = p.observacoesConcluidas();
        boolean faseRegistrada = totalTurnos(anterior) <= 15 ? observacoes >= 1 : observacoes >= 2;
        int sequencia = !faseRegistrada && cartasBeneficiadasPeloClima(anterior) >= 2
            ? p.turnosObservacao() + 1 : 0;
        if (!faseRegistrada && sequencia >= 3) { observacoes++; sequencia = 0; }
        if (turno == 16) sequencia = 0;
        boolean falha = turno == 16 && observacoes == 0;
        p = new ProgressoSerra(observacoes, sequencia, 0, "INATIVO", null, List.of(), 0,
            false, falha, falha ? "A primeira observação não foi concluída antes da seca." : "");
    }
    if (turno == 16 && "missao-6".equals(missao)) proximo = trocarClimaHistoria(proximo, EventoClimatico.CALOR_ESCALDANTE);
    if (turno == 16 && ("missao-8".equals(missao) || "missao-19".equals(missao))) proximo = trocarClimaHistoria(proximo, EventoClimatico.SECA_FORTE);
    boolean serraEmAlerta = "missao-9".equals(missao);
    if (serraEmAlerta || "missao-16".equals(missao)) {
        int limiteFocos = serraEmAlerta ? 2 : 3;
        boolean iniciaRodada = serraEmAlerta
            ? turno == 4 || turno == 17
            : List.of(8, 18, 28).contains(turno) && p.rodadasContidas() < 3 && "INATIVO".equals(p.faseIncendio());
        if (iniciaRodada) {
            int campo = sortearCampoNaoAfetado(serraEmAlerta ? List.of() : p.focos());
            p = new ProgressoSerra(0, 0, p.rodadasContidas(), "AVISO", campo,
                serraEmAlerta ? List.of() : List.of(campo), turno + 3, false, false, "");
        } else if ("AVISO".equals(p.faseIncendio()) && turno == p.turnoProximoEvento()) {
            int campo = p.campoAviso();
            proximo = queimarCampo(proximo, campo);
            p = agendarAvancoDoFogo(p, List.of(campo), turno, limiteFocos);
        } else if ("FOGO".equals(p.faseIncendio()) && turno == p.turnoProximoEvento()) {
            if (p.focos().size() >= limiteFocos) {
                p = new ProgressoSerra(0, 0, p.rodadasContidas(), "FOGO", null, p.focos(), turno,
                    false, true, "O incêndio consumiu completamente um campo.");
            } else {
                int campo = p.campoAviso() != null ? p.campoAviso() : sortearCampoNaoAfetado(p.focos());
                List<Integer> focos = new ArrayList<>(p.focos());
                focos.add(campo);
                proximo = queimarCampo(proximo, campo);
                p = agendarAvancoDoFogo(p, focos, turno, limiteFocos);
            }
        }
    }
    if ("missao-14".equals(missao) && "INATIVO".equals(p.faseIncendio())
        && p.turnoProximoEvento() > 0 && turno >= p.turnoProximoEvento()) {
        p = new ProgressoSerra(0, 0, p.rodadasContidas(), "AVISO", null, List.of(1), 0, false, false, "");
    }
    progressosSerra.put(id, p);
    return proximo;
}

private ProgressoSerra progressoDaEsperaPelaCacada(int cacadasConcluidas, int proximoTurno) {
    boolean venceu = cacadasConcluidas >= META_CACADAS;
    return new ProgressoSerra(0, 0, cacadasConcluidas, "INATIVO", null, List.of(),
        venceu ? 0 : proximoTurno, venceu, false, "");
}

private ProgressoSerra agendarAvancoDoFogo(ProgressoSerra progresso, List<Integer> focos, int turno, int limiteFocos) {
    Integer campoAviso = focos.size() < limiteFocos ? sortearCampoNaoAfetado(focos) : null;
    return new ProgressoSerra(0, 0, progresso.rodadasContidas(), "FOGO", campoAviso, List.copyOf(focos),
        turno + 3, false, false, "");
}

private int sortearCampoNaoAfetado(List<Integer> focosAtuais) {
    List<Integer> candidatos = new ArrayList<>(List.of(0, 1, 2, 3, 4, 5));
    candidatos.removeAll(focosAtuais);
    if (candidatos.isEmpty()) return 0;
    Collections.shuffle(candidatos);
    return candidatos.get(0);
}

private EstadoJogoSolo queimarCampo(EstadoJogoSolo e, int posicao) {
    List<CartaEmCampo> vegetacao = new ArrayList<>(e.vegetacaoEmCampo());
    List<CartaEmCampo> animais = new ArrayList<>(e.animaisEmCampo());
    Map<String, Integer> combos = calcularPontosCombo(vegetacao, animais, ambientalista(e.idPartida()),
        e.eventoClimaticoAtual(), e.camposVegetacaoAfetados(), e.camposAnimaisAfetados());
    List<CartaDoBaralho> descarte = new ArrayList<>(e.descarte());
    List<CartaEmCampo> campo = posicao < 2 ? vegetacao : animais;
    int local = posicao < 2 ? posicao : posicao - 2;
    int delta = 0;
    for (int i = campo.size() - 1; i >= 0; i--) {
        CartaEmCampo c = campo.get(i);
        if (c.posicao() != local) continue;
        campo.remove(i);
        delta -= c.pontosRegistradosNoBloco();
        for (String copia : c.idsDasCopias()) descarte.add(new CartaDoBaralho(copia, c.carta()));
    }
    delta += aplicarDeltaCombosPontos(combos, vegetacao, animais, ambientalista(e.idPartida()),
        e.eventoClimaticoAtual(), e.camposVegetacaoAfetados(), e.camposAnimaisAfetados());
    return new EstadoJogoSolo(e.idPartida(), e.mao(), e.baralhoRestante(), List.copyOf(descarte),
        List.copyOf(vegetacao), List.copyOf(animais), e.energia(), e.pontuacaoGeral(), e.pontuacaoParcial() + delta,
        e.blocoAtual(), e.turnoNoBloco(), e.acaoPrincipalRealizada(), e.jogoConcluido(),
        e.eventoClimaticoAtual(), e.eventosClimaticosRestantes(), e.cartasTrocaClimaticaPendente(),
        e.energiaPendente(), e.camposVegetacaoAfetados(), e.camposAnimaisAfetados(), e.movimentoDoTurno());
}

public synchronized Optional<EstadoJogoSolo> conterIncendio(Long id) {
    EstadoJogoSolo e = estadosPorPartida.get(id);
    if (e == null) return Optional.empty();
    exigirAcaoPrincipalDisponivel(e);
    exigirEventoResolvido(e);
    ProgressoSerra p = progressosSerra.get(id);
    boolean missaoCacada = "missao-14".equals(missaoSerra(id));
    if (p == null || !(missaoCacada ? "AVISO".equals(p.faseIncendio()) : incendioAtivo(id))) {
        throw new IllegalArgumentException("Não há evento ativo.");
    }
    if (missaoCacada) {
        CartaEmCampo carcara = e.animaisEmCampo().stream().filter(c -> "carcara".equals(c.idCarta())).findFirst()
            .orElseThrow(() -> new IllegalArgumentException("O Carcará precisa estar no ecossistema para caçar."));
        int custoCacada = Math.max(1, 5 - carcara.alimentacoes());
        if (e.energia() < custoCacada) throw new IllegalArgumentException("Energia insuficiente.");
        int cacadas = p.rodadasContidas() + 1;
        int turno = totalTurnos(e);
        progressosSerra.put(id, progressoDaEsperaPelaCacada(cacadas, turno + INTERVALO_ENTRE_CACADAS));
        EstadoJogoSolo cacada = new EstadoJogoSolo(e.idPartida(), e.mao(), e.baralhoRestante(), e.descarte(),
            e.vegetacaoEmCampo(), e.animaisEmCampo(), e.energia() - custoCacada, e.pontuacaoGeral(), e.pontuacaoParcial(),
            e.blocoAtual(), e.turnoNoBloco(), e.acaoPrincipalRealizada(), e.jogoConcluido(), e.eventoClimaticoAtual(),
            e.eventosClimaticosRestantes(), e.cartasTrocaClimaticaPendente(), e.energiaPendente(),
            e.camposVegetacaoAfetados(), e.camposAnimaisAfetados(), e.movimentoDoTurno());
        return Optional.of(publicarEstado(cacada));
    }
    int custo = "AVISO".equals(p.faseIncendio()) ? 5 : 5 + 2 * (p.focos().size() - 1);
    if (e.energia() < custo) throw new IllegalArgumentException("Energia insuficiente.");
    int contidas = p.rodadasContidas() + 1;
    boolean venceuAoConter = "missao-9".equals(missaoSerra(id)) && contidas >= 2;
    progressosSerra.put(id, new ProgressoSerra(0, 0, contidas, "INATIVO", null, List.of(), 0, venceuAoConter, false, ""));
    EstadoJogoSolo novo = new EstadoJogoSolo(e.idPartida(), e.mao(), e.baralhoRestante(), e.descarte(),
        e.vegetacaoEmCampo(), e.animaisEmCampo(), e.energia() - custo, e.pontuacaoGeral(), e.pontuacaoParcial(),
        e.blocoAtual(), e.turnoNoBloco(), e.acaoPrincipalRealizada(), e.jogoConcluido(), e.eventoClimaticoAtual(),
        e.eventosClimaticosRestantes(), e.cartasTrocaClimaticaPendente(), e.energiaPendente(),
        e.camposVegetacaoAfetados(), e.camposAnimaisAfetados(), e.movimentoDoTurno());
    return Optional.of(publicarEstado(novo));
}

public synchronized Optional<EstadoJogoSolo> armazenarEnergiaRenovavel(Long id) {
    EstadoJogoSolo e = estadosPorPartida.get(id);
    if (e == null) return Optional.empty();
    exigirAcaoPrincipalDisponivel(e);
    if (!"missao-2".equals(missaoSerra(id))) throw new IllegalArgumentException("A ação não está disponível nesta missão.");
    if (e.jogoConcluido()) throw new IllegalArgumentException("A partida já foi concluída.");
    ProgressoSerra p = progressosSerra.getOrDefault(id, ProgressoSerra.inicial());
    if (p.armazenamentosEnergia() >= 3) throw new IllegalArgumentException("O armazenamento já foi concluído três vezes.");
    if (e.energia() < 4) throw new IllegalArgumentException("São necessárias 4 energias para armazenar.");
    ProgressoSerra atualizado = new ProgressoSerra(p.observacoesConcluidas(), p.turnosObservacao(), p.rodadasContidas(),
        p.faseIncendio(), p.campoAviso(), p.focos(), p.turnoProximoEvento(), p.venceu(), p.falhou(), p.motivo(),
        p.turnoMinimoParaConcluirCacadas(), p.armazenamentosEnergia() + 1);
    progressosSerra.put(id, atualizado);
    EstadoJogoSolo novo = new EstadoJogoSolo(e.idPartida(), e.mao(), e.baralhoRestante(), e.descarte(),
        e.vegetacaoEmCampo(), e.animaisEmCampo(), e.energia() - 4, e.pontuacaoGeral(), e.pontuacaoParcial(),
        e.blocoAtual(), e.turnoNoBloco(), e.acaoPrincipalRealizada(), e.jogoConcluido(), e.eventoClimaticoAtual(),
        e.eventosClimaticosRestantes(), e.cartasTrocaClimaticaPendente(), e.energiaPendente(),
        e.camposVegetacaoAfetados(), e.camposAnimaisAfetados(), e.movimentoDoTurno());
    return Optional.of(publicarEstado(novo));
}

private int totalTurnos(EstadoJogoSolo estado) {
    int total = estado.turnoNoBloco();
    for (int bloco = 1; bloco < estado.blocoAtual(); bloco++) total += bloco == 1 || bloco == 4 ? 8 : 7;
    return total;
}

private int bonusCientista(Long idPartida) {
    ConfiguracaoHistoria config = configuracoesHistoria.get(idPartida);
    return config != null && ("helena".equals(config.personagemId()) || "antonio".equals(config.personagemId())) ? 1 : 0;
}

private record ConfiguracaoHistoria(String missaoId, int limiteTurnos, String personagemId,
    EventoClimatico climaFixo) { }

private record TurnoTrocaManual(int bloco, int turno) { }

private record SaqueBaralho(List<CartaDoBaralho> cartas,
    List<CartaDoBaralho> baralho, List<CartaDoBaralho> descarte) { }

private SaqueBaralho sacarDoBaralho(List<CartaDoBaralho> baralhoAtual,
    List<CartaDoBaralho> descarteAtual, int quantidade) {
    List<CartaDoBaralho> baralho = new ArrayList<>(baralhoAtual);
    List<CartaDoBaralho> descarte = new ArrayList<>(descarteAtual);
    List<CartaDoBaralho> cartas = new ArrayList<>();
    while (cartas.size() < quantidade) {
        if (baralho.isEmpty() && !descarte.isEmpty()) {
            baralho.addAll(descarte);
            descarte.clear();
            Collections.shuffle(baralho);
        }
        if (baralho.isEmpty()) break;
        cartas.add(baralho.remove(0));
    }
    return new SaqueBaralho(List.copyOf(cartas), List.copyOf(baralho), List.copyOf(descarte));
}

private EventoClimatico proximoEvento(EstadoJogoSolo estado) {
    return estado.eventosClimaticosRestantes().isEmpty()
        ? estado.eventoClimaticoAtual()
        : estado.eventosClimaticosRestantes().get(0);
}

private List<EventoClimatico> eventosDepoisDoProximo(EstadoJogoSolo estado) {
    if (estado.eventosClimaticosRestantes().isEmpty()) {
        return List.of();
    }
    return List.copyOf(estado.eventosClimaticosRestantes().subList(
        1, estado.eventosClimaticosRestantes().size()
    ));
}

private boolean temComboAtivo(
    CartaEmCampo planta,
    List<CartaEmCampo> vegetacao,
    List<CartaEmCampo> animais
) {
    if ("licuri".equals(planta.idCarta()) && animais.stream()
        .anyMatch(a -> "arara-azul-de-lear".equals(a.idCarta()))) return true;
    return vegetacao.stream().anyMatch(outra -> !outra.idCarta().equals(planta.idCarta()) &&
        java.util.Objects.equals(planta.carta().habitatPrincipal(), outra.carta().habitatPrincipal()));
}

private int aplicarEventoNasCartas(
    List<CartaEmCampo> vegetacao,
    List<CartaEmCampo> animais,
    EventoClimatico evento,
    List<Integer> vegetacaoAfetada,
    List<Integer> animaisAfetados
) {
    int total = 0;
    for (int i = 0; i < vegetacao.size(); i++) {
        CartaEmCampo c = vegetacao.get(i);
        int bonus = vegetacaoAfetada.contains(c.posicao()) ? calcularBonusPontosEvento(c.carta(), evento, c.pontosBase()) : 0;
        total += bonus;
        vegetacao.set(i, new CartaEmCampo(c.idCarta(), c.carta(), c.idsDasCopias(),
            c.pontosBase(), bonus, c.alimentacaoUsada(), bonus, c.alimentacoes(), c.posicao()));
    }
    for (int i = 0; i < animais.size(); i++) {
        CartaEmCampo c = animais.get(i);
        int bonus = animaisAfetados.contains(c.posicao()) ? calcularBonusPontosEvento(c.carta(), evento, c.pontosBase()) : 0;
        total += bonus;
        animais.set(i, new CartaEmCampo(c.idCarta(), c.carta(), c.idsDasCopias(),
            c.pontosBase(), bonus, c.alimentacaoUsada(), bonus, c.alimentacoes(), c.posicao()));
    }
    return total;
}

private boolean temComboMandacaruMorcego(
    List<CartaEmCampo> vegetacao,
    List<CartaEmCampo> animais
) {
    return vegetacao.stream().anyMatch(c -> "mandacaru".equals(c.idCarta())) &&
        animais.stream().anyMatch(c -> "morcego-beija-flor".equals(c.idCarta()));
}

private int concederBonusMandacaruMorcego(List<CartaEmCampo> animais) {
    for (int i = 0; i < animais.size(); i++) {
        CartaEmCampo morcego = animais.get(i);
        if ("morcego-beija-flor".equals(morcego.idCarta())) {
            int bonus = 2;
            animais.set(i, new CartaEmCampo(
                morcego.idCarta(), morcego.carta(), morcego.idsDasCopias(),
                morcego.pontosBase(), morcego.bonusPontos() + bonus,
                morcego.alimentacaoUsada(), morcego.pontosRegistradosNoBloco() + bonus,
                morcego.alimentacoes(), morcego.posicao()
            ));
            return bonus;
        }
    }
    return 0;
}

private int calcularBonusEnergia(EstadoJogoSolo estado) {
    return calcularBonusEnergia(estado.vegetacaoEmCampo(), estado.animaisEmCampo(), estado.eventoClimaticoAtual(),
        estado.camposVegetacaoAfetados(), estado.camposAnimaisAfetados());
}

private int quantidadeCamposAfetados(EventoClimatico evento, boolean vegetacao) {
    return switch (evento) {
        case SECA_FORTE, TEMPORAL -> vegetacao ? 1 : 2;
        case CHEIA, CALOR_ESCALDANTE -> 2;
        case PRIMEIRAS_CHUVAS, VENTO_FORTE, CALOR -> 1;
        case TEMPO_SECO -> vegetacao ? 0 : 1;
        case CHUVA_FORA_DE_EPOCA -> vegetacao ? 1 : 0;
        default -> 0;
    };
}

static int bonusTempoSeco(EstadoJogoSolo estado) {
    if (estado.eventoClimaticoAtual() != EventoClimatico.TEMPO_SECO) return 0;
    return estado.animaisEmCampo().stream().anyMatch(animal ->
        estado.camposAnimaisAfetados().contains(animal.posicao()) && RegrasPredacao.obter(animal.idCarta()) != null
    ) ? 2 : 0;
}

private List<Integer> sortearCampos(int total, int quantidade) {
    List<Integer> posicoes = new ArrayList<>();
    for (int i = 0; i < total; i++) posicoes.add(i);
    Collections.shuffle(posicoes);
    return List.copyOf(posicoes.subList(0, Math.min(total, quantidade)));
}

private boolean campoAfetado(Carta carta, int posicao, List<Integer> vegetacao, List<Integer> animais) {
    return "Vegetação".equals(carta.tipo()) ? vegetacao.contains(posicao) : animais.contains(posicao);
}

private Map<String, Integer> calcularPontosCombo(
    List<CartaEmCampo> vegetacao, List<CartaEmCampo> animais, boolean ambientalista,
    EventoClimatico evento, List<Integer> camposVegetacaoAfetados, List<Integer> camposAnimaisAfetados
) {
    Map<String, Integer> bonus = new ConcurrentHashMap<>();
    List<String> ids = new ArrayList<>();
    vegetacao.forEach(c -> ids.add(c.idCarta()));
    animais.forEach(c -> ids.add(c.idCarta()));
    Map<String, Set<String>> paresAtivos = new java.util.LinkedHashMap<>();
    for (Map.Entry<String, List<String>> entry : CombosPontuacao.parceiros().entrySet().stream()
        .sorted(Map.Entry.comparingByKey()).toList()) {
        for (String parceiro : entry.getValue()) {
            if (ids.contains(entry.getKey()) && ids.contains(parceiro)) {
                CombosPontuacao.adicionarPar(paresAtivos, entry.getKey(), parceiro);
            }
        }
    }
    bonus.putAll(CombosPontuacao.pontuar(paresAtivos));
    for (CartaEmCampo animal : animais) for (CartaEmCampo planta : vegetacao) {
        if (animal.carta().marcadores().contains("Consumidor de frutos") &&
            planta.carta().marcadores().contains("Frutífera") &&
            !Collections.disjoint(animal.carta().habitats(), planta.carta().habitats()) &&
            paresAtivos.getOrDefault(animal.idCarta(), Set.of()).contains(planta.idCarta()) &&
            camposAnimaisAfetados.contains(animal.posicao()) && camposVegetacaoAfetados.contains(planta.posicao())) {
                bonus.merge(animal.idCarta(), 1, Integer::sum);
                bonus.merge(planta.idCarta(), 1, Integer::sum);
        }
    }
    if (ambientalista && vegetacao.size() == 2) {
        CartaEmCampo primeira = vegetacao.get(0);
        CartaEmCampo segunda = vegetacao.get(1);
        boolean comboVegetalAtivo = java.util.Objects.equals(primeira.carta().habitatPrincipal(), segunda.carta().habitatPrincipal()) ||
            (List.of(primeira.idCarta(), segunda.idCarta()).containsAll(List.of("pereiro", "faveleira")));
        if (comboVegetalAtivo) {
            bonus.merge(primeira.idCarta(), 2, Integer::sum);
        }
    }
    return bonus;
}

private int aplicarDeltaCombosPontos(Map<String,Integer> antes, List<CartaEmCampo> vegetacao, List<CartaEmCampo> animais,
    boolean ambientalista, EventoClimatico evento, List<Integer> camposVegetacaoAfetados, List<Integer> camposAnimaisAfetados) {
    Map<String,Integer> depois=calcularPontosCombo(vegetacao,animais,ambientalista,evento,camposVegetacaoAfetados,camposAnimaisAfetados); int total=0;
    for (List<CartaEmCampo> campo : List.of(vegetacao,animais)) for (int i=0;i<campo.size();i++) {
        CartaEmCampo c=campo.get(i); int delta=depois.getOrDefault(c.idCarta(),0)-antes.getOrDefault(c.idCarta(),0);
        if(delta!=0){ total+=delta; campo.set(i,new CartaEmCampo(c.idCarta(),c.carta(),c.idsDasCopias(),c.pontosBase(),c.bonusPontos()+delta,c.alimentacaoUsada(),c.pontosRegistradosNoBloco()+delta,c.alimentacoes(),c.posicao())); }
    }
    return total;
}

private boolean ambientalista(Long idPartida) {
    ConfiguracaoHistoria config = configuracoesHistoria.get(idPartida);
    return config != null && "potira".equals(config.personagemId());
}

private int aplicarBonusVegetacaoAmbientalista(List<CartaEmCampo> vegetacao, Long idPartida) {
    if (!ambientalista(idPartida) || vegetacao.size() != 2) return 0;
    CartaEmCampo a = vegetacao.get(0);
    CartaEmCampo b = vegetacao.get(1);
    boolean comboAtivo = java.util.Objects.equals(a.carta().habitatPrincipal(), b.carta().habitatPrincipal()) ||
        (List.of(a.idCarta(), b.idCarta()).containsAll(List.of("pereiro", "faveleira")));
    if (!comboAtivo) return 0;
    CartaEmCampo carta = vegetacao.get(0);
    vegetacao.set(0, new CartaEmCampo(carta.idCarta(), carta.carta(), carta.idsDasCopias(),
        carta.pontosBase(), carta.bonusPontos() + 2, carta.alimentacaoUsada(),
        carta.pontosRegistradosNoBloco() + 2, carta.alimentacoes(), carta.posicao()));
    return 2;
}

private int calcularBonusEnergia(
    List<CartaEmCampo> vegetacaoEmCampo,
    List<CartaEmCampo> animaisEmCampo,
    EventoClimatico eventoClimatico,
    List<Integer> camposVegetacaoAfetados,
    List<Integer> camposAnimaisAfetados
) {
    int bonus = 0;

    boolean juazeiroNoCampo = vegetacaoEmCampo.stream().anyMatch(c -> "juazeiro".equals(c.idCarta()));
    boolean plantaCompanheiraDoJuazeiro = vegetacaoEmCampo.stream()
        .anyMatch(c -> "barauna".equals(c.idCarta()));
    if (juazeiroNoCampo && plantaCompanheiraDoJuazeiro) bonus++;

    boolean comboMarmeleiroJurema = vegetacaoEmCampo.stream().anyMatch(c -> "marmeleiro-preto".equals(c.idCarta())) &&
        vegetacaoEmCampo.stream().anyMatch(c -> "jurema-preta".equals(c.idCarta()));
    if (comboMarmeleiroJurema) bonus++;

    if (vegetacaoEmCampo.size() == 2) {
        Carta primeira =
            vegetacaoEmCampo.get(0).carta();
        Carta segunda =
            vegetacaoEmCampo.get(1).carta();

        boolean comboForteDeVegetacao =
            ("pereiro".equals(primeira.id()) &&
                "faveleira".equals(segunda.id())) ||
            ("faveleira".equals(primeira.id()) &&
                "pereiro".equals(segunda.id()));

        if (comboForteDeVegetacao) {
            bonus += 2;
        }
    }

    boolean lontraNoCampo = animaisEmCampo.stream()
        .anyMatch(c -> "lontra-neotropical".equals(c.idCarta()));
    boolean peixeNoCampo = animaisEmCampo.stream().anyMatch(c -> List.of(
        "curimata-pacu", "piau", "traira", "pira-tamandua"
    ).contains(c.idCarta()));
    if (lontraNoCampo && peixeNoCampo) bonus++;

    bonus += calcularBonusEnergiaHabitat(vegetacaoEmCampo, animaisEmCampo);

    return bonus;
}

int calcularPontosHabitatNoBloco(List<CartaEmCampo> vegetacao, List<CartaEmCampo> animais) {
    // A sinergia genérica usa somente habitatPrincipal, que corresponde ao primeiro habitat da carta.
    Map<String, Long> grupos = java.util.stream.Stream.concat(vegetacao.stream(), animais.stream())
        .map(c -> c.carta().habitatPrincipal()).filter(java.util.Objects::nonNull)
        .collect(java.util.stream.Collectors.groupingBy(h -> h, java.util.stream.Collectors.counting()));
    return grupos.values().stream().mapToInt(n -> n < 4 ? 0 : (int) (n * (n >= 6 ? 2 : 1))).sum();
}

int calcularBonusEnergiaHabitat(List<CartaEmCampo> vegetacao, List<CartaEmCampo> animais) {
    // Tags secundárias não entram no grupo de habitat; efeitos climáticos têm regras próprias.
    Map<String, Long> grupos = java.util.stream.Stream.concat(vegetacao.stream(), animais.stream())
        .map(c -> c.carta().habitatPrincipal()).filter(java.util.Objects::nonNull)
        .collect(java.util.stream.Collectors.groupingBy(h -> h, java.util.stream.Collectors.counting()));
    return grupos.values().stream().mapToInt(n -> n >= 5 ? 2 : n >= 2 ? 1 : 0).sum();
}

private int contarHabitatPrincipal(String habitatPrincipal, List<CartaEmCampo> vegetacao, List<CartaEmCampo> animais) {
    if (habitatPrincipal == null) return 0;
    return (int) java.util.stream.Stream.concat(vegetacao.stream(), animais.stream())
        .filter(carta -> habitatPrincipal.equals(carta.carta().habitatPrincipal()))
        .count();
}

    public synchronized Optional<EstadoJogoSolo> buscarEstado(Long idPartida) {
        EstadoJogoSolo estado = estadosPorPartida.get(idPartida);
        if (estado == null) estado = restaurarEstadoSolo(idPartida);
        return estado == null ? Optional.empty() : Optional.of(publicarEstado(estado));
    }
}
