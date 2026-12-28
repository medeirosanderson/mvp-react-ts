package br.com.ecossistemas.servico;

import br.com.ecossistemas.catalogo.CatalogoCaatinga;
import br.com.ecossistemas.modelo.*;
import java.util.List;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class PredacaoClimaTest {
    private CartaDoBaralho copia(String id) {
        var carta = new CatalogoCaatinga().listarCartas().stream()
            .filter(c -> c.id().equals(id)).findFirst().orElseThrow();
        return new CartaDoBaralho(id + "-1", carta);
    }

    @Test
    void alimentarCoralPreservaOsCamposSorteadosEAguardaEncerramentoManual() {
        var jogo = new JogoSoloServico();
        var inicio = jogo.iniciarPartida(new EstadoPreparacaoPartida(1L,
            List.of(copia("cobra-coral"), copia("calango")), List.of(), List.of(), true,
            8, 2, EventoClimatico.SECA_FORTE, "joana", "missao-3", 20));
        assertEquals(1, inicio.camposVegetacaoAfetados().size());
        assertEquals(2, inicio.camposAnimaisAfetados().size());
        jogo.baixarCarta(1L, "cobra-coral-1", 0).orElseThrow();
        var antes = jogo.encerrarTurno(1L).orElseThrow();
        var depois = jogo.alimentarPredador(1L, "cobra-coral", "calango-1").orElseThrow();
        assertEquals(1, depois.animaisEmCampo().getFirst().alimentacoes());
        assertEquals(inicio.camposVegetacaoAfetados(), depois.camposVegetacaoAfetados());
        assertEquals(inicio.camposAnimaisAfetados(), depois.camposAnimaisAfetados());
        assertEquals(antes.turnoNoBloco(), depois.turnoNoBloco());
        assertTrue(depois.acaoPrincipalRealizada());
    }

    @Test
    void habitatNaoAcumulaPontosACadaTurno() {
        var jogo = new JogoSoloServico();
        jogo.iniciarPartida(new EstadoPreparacaoPartida(2L,
            List.of(copia("prea"), copia("teiu")), List.of(), List.of(), true,
            8, 2, EventoClimatico.TEMPO_SECO, null, null, 0));
        BlocosModoSoloTest.escolherPrimeiroSeOfertado(jogo, 2L);
        jogo.baixarCarta(2L, "prea-1", 0).orElseThrow();
        jogo.encerrarTurno(2L).orElseThrow();
        var segunda = jogo.baixarCarta(2L, "teiu-1", 1).orElseThrow();
        var aposTurno = jogo.encerrarTurno(2L).orElseThrow();
        assertEquals(segunda.pontuacaoParcial(), aposTurno.pontuacaoParcial());
        assertEquals(2, aposTurno.animaisEmCampo().size());
    }

    @Test
    void cascavelRecebeUmPontoSemEnergiaPropriaAoPredar() {
        var jogo = new JogoSoloServico();
        jogo.iniciarPartida(new EstadoPreparacaoPartida(23L,
            List.of(copia("cascavel"), copia("prea")), List.of(), List.of(), true,
            10, 2, EventoClimatico.CALOR_ESCALDANTE, "joana", "missao-4", 20));

        jogo.baixarCarta(23L, "cascavel-1", 0).orElseThrow();
        var antesDaPredacao = jogo.encerrarTurno(23L).orElseThrow();
        var depoisDaPredacao = jogo.alimentarPredador(23L, "cascavel", "prea-1").orElseThrow();

        assertEquals(antesDaPredacao.pontuacaoParcial() + 1, depoisDaPredacao.pontuacaoParcial());
        assertEquals(antesDaPredacao.energia(), depoisDaPredacao.energia());
        assertEquals(1, depoisDaPredacao.animaisEmCampo().getFirst().alimentacoes());
    }

    @Test
    void tempoSecoNaoAdicionaPontoPorPredacao() {
        var jogo = new JogoSoloServico();
        jogo.iniciarPartida(new EstadoPreparacaoPartida(24L,
            List.of(copia("traira"), copia("piau")), List.of(), List.of(), true,
            8, 2, EventoClimatico.TEMPO_SECO, "renato", "missao-13", 40));

        var antesDaPredacao = jogo.encerrarTurno(24L).orElseThrow();
        var depoisDaPredacao = jogo.alimentarPredador(24L, "traira", "piau-1").orElseThrow();

        assertEquals(antesDaPredacao.pontuacaoParcial() + 2, depoisDaPredacao.pontuacaoParcial(),
            "a Traíra recebe dois pontos por predação; Tempo Seco pontua no fechamento");
        assertEquals(antesDaPredacao.energia(), depoisDaPredacao.energia());
        assertEquals(1, depoisDaPredacao.animaisEmCampo().getFirst().alimentacoes());
    }

    @Test
    void tempoSecoDaDoisPontosGeraisUmaVezSePredadorPermaneceNoCampoAfetado() {
        var traira = copia("traira").carta();
        var predador = new CartaEmCampo("traira", traira, List.of("traira-1"), 3, 0,
            false, 3, 0, 0);
        var estado = new EstadoJogoSolo(32L, List.of(), List.of(), List.of(), List.of(),
            List.of(predador), 5, 0, 0, 1, 12, true, false, EventoClimatico.TEMPO_SECO,
            List.of(), 0, 0, List.of(), List.of(0), false, List.of(), null, null, List.of(), false, null);

        assertEquals(2, JogoSoloServico.bonusTempoSeco(estado));
        var foraDoCampo = new EstadoJogoSolo(32L, List.of(), List.of(), List.of(), List.of(),
            List.of(predador), 5, 0, 0, 1, 12, true, false, EventoClimatico.TEMPO_SECO,
            List.of(), 0, 0, List.of(), List.of(1), false, List.of(), null, null, List.of(), false, null);
        assertEquals(0, JogoSoloServico.bonusTempoSeco(foraDoCampo));
    }

    @Test
    void eventosNovosEAprovadosSorteiamAQuantidadeCorretaDeCampos() {
        var catalogo = new CatalogoCaatinga();
        for (var evento : EventoClimatico.values()) {
            var inicio = new JogoSoloServico().iniciarPartida(new EstadoPreparacaoPartida(1000L + evento.ordinal(),
                List.of(), List.of(), List.of(), true, 5, 3, evento, "teste", "regression-clima", 100));
            int vegetacao = switch (evento) {
                case SECA_FORTE, TEMPORAL, PRIMEIRAS_CHUVAS, VENTO_FORTE, CALOR, CHUVA_FORA_DE_EPOCA -> 1;
                case CHEIA, CALOR_ESCALDANTE -> 2;
                default -> 0;
            };
            int animais = switch (evento) {
                case SECA_FORTE, TEMPORAL -> 2;
                case TEMPO_SECO, PRIMEIRAS_CHUVAS, VENTO_FORTE, CALOR -> 1;
                case CHEIA, CALOR_ESCALDANTE -> 2;
                default -> 0;
            };
            assertEquals(vegetacao, inicio.camposVegetacaoAfetados().size(), evento.toString());
            assertEquals(animais, inicio.camposAnimaisAfetados().size(), evento.toString());
        }
        assertEquals(100, catalogo.listarCartas().size());
    }

    @Test
    void eventosClimaticosSomamBonusEpenalidadeDeAfinidadesDiferentes() {
        var jogo = new JogoSoloServico();
        var sapo = copia("sapo-cururu").carta(); // Chuva + Seca
        var iguana = copia("iguana").carta(); // Calor + Seca
        var chapeu = copia("chapeu-de-couro").carta(); // Chuva + Calor

        assertEquals(0, jogo.calcularBonusPontosEvento(sapo, EventoClimatico.SECA_FORTE, sapo.pontosBase()),
            "a afinidade Seca dá +1 ao animal e Chuva aplica -1");
        assertEquals(0, jogo.calcularBonusPontosEvento(sapo, EventoClimatico.TEMPORAL, sapo.pontosBase()),
            "a afinidade Chuva dá +1 ao animal e Seca aplica -1");
        assertEquals(0, jogo.calcularBonusPontosEvento(sapo, EventoClimatico.CHEIA, sapo.pontosBase()),
            "o bônus de Chuva e a penalidade de Seca se somam");
        assertEquals(-1, jogo.calcularBonusPontosEvento(sapo, EventoClimatico.CALOR_ESCALDANTE, sapo.pontosBase()));
        assertEquals(-1, jogo.calcularBonusPontosEvento(sapo, EventoClimatico.CALOR, sapo.pontosBase()));
        assertEquals(-1, jogo.calcularBonusPontosEvento(iguana, EventoClimatico.TEMPORAL, iguana.pontosBase()));
        assertEquals(-1, jogo.calcularBonusPontosEvento(iguana, EventoClimatico.CHEIA, iguana.pontosBase()));
        assertEquals(1, jogo.calcularBonusPontosEvento(chapeu, EventoClimatico.TEMPORAL, chapeu.pontosBase()),
            "a vegetação recebe +2 por Chuva e -1 por Calor");
        assertEquals(0, jogo.calcularBonusPontosEvento(chapeu, EventoClimatico.CHEIA, chapeu.pontosBase()));
        assertEquals(-1, jogo.calcularBonusPontosEvento(chapeu, EventoClimatico.SECA_FORTE, chapeu.pontosBase()));
    }

    @Test
    void maoPeladaEUrubuReiAcumulamEnergiaPorPredacao() {
        var jogo = new JogoSoloServico();
        jogo.iniciarPartida(new EstadoPreparacaoPartida(29L,
            List.of(copia("mao-pelada"), copia("urubu-rei"), copia("carcara"), copia("calango")),
            List.of(), List.of(), true, 20, 2, EventoClimatico.CALOR_ESCALDANTE, "teste", "regression-clima", 100));
        BlocosModoSoloTest.escolherPrimeiroSeOfertado(jogo, 29L);

        jogo.baixarCarta(29L, "mao-pelada-1", 0).orElseThrow();
        jogo.encerrarTurno(29L).orElseThrow();
        jogo.baixarCarta(29L, "urubu-rei-1", 1).orElseThrow();
        jogo.encerrarTurno(29L).orElseThrow();
        jogo.baixarCarta(29L, "carcara-1", 2).orElseThrow();
        var antesDaPredacao = jogo.encerrarTurno(29L).orElseThrow();

        var depoisDaPredacao = jogo.alimentarPredador(29L, "carcara", "calango-1").orElseThrow();
        assertEquals(antesDaPredacao.energia() + 2, depoisDaPredacao.energia());
    }

    @Test
    void desafioPredadorAproveitadorExigeDuasPredacoesComAproveitadorPresente() {
        var jogo = new JogoSoloServico();
        long partida = 400L;
        var carcara = copia("carcara");
        var urubu = copia("urubu-rei");
        var calango1 = copia("calango");
        var calango2 = new CartaDoBaralho("calango-2", calango1.carta());
        EstadoJogoSolo inicio;
        do {
            jogo.iniciarPartida(new EstadoPreparacaoPartida(partida,
                List.of(carcara, urubu, calango1, calango2), List.of(), List.of(), true,
                12, 2, EventoClimatico.TEMPO_SECO, null, null, 0));
            inicio = jogo.buscarEstado(partida).orElseThrow();
            if (inicio.desafiosSolo().oferta().stream().noneMatch(c -> c.id().equals("PREDADOR_APROVEITADOR"))) partida++;
        } while (inicio.desafiosSolo().oferta().stream().noneMatch(c -> c.id().equals("PREDADOR_APROVEITADOR")));

        jogo.escolherDesafio(partida, "PREDADOR_APROVEITADOR").orElseThrow();
        jogo.baixarCarta(partida, "urubu-rei-1", 1).orElseThrow();
        jogo.encerrarTurno(partida).orElseThrow();
        jogo.baixarCarta(partida, "carcara-1", 0).orElseThrow();
        jogo.encerrarTurno(partida).orElseThrow();
        var primeiraPredacao = jogo.alimentarPredador(partida, "carcara", "calango-1").orElseThrow();
        var aposPrimeira = jogo.encerrarTurno(partida).orElseThrow();
        assertFalse(aposPrimeira.desafiosSolo().cumprido());
        jogo.alimentarPredador(partida, "carcara", "calango-2").orElseThrow();
        var aposSegunda = jogo.encerrarTurno(partida).orElseThrow();
        assertTrue(aposSegunda.desafiosSolo().cumprido());
    }

    @Test
    void saguiRecebeDoisPontosPeloSeuUnicoComboFrutifero() {
        var jogo = new JogoSoloServico();
        jogo.iniciarPartida(new EstadoPreparacaoPartida(30L,
            List.of(copia("carnauba"), copia("sagui")), List.of(), List.of(), true,
            20, 2, EventoClimatico.TEMPO_SECO, "teste", "regression-clima", 100));
        BlocosModoSoloTest.escolherPrimeiroSeOfertado(jogo, 30L);

        jogo.baixarCarta(30L, "carnauba-1", 0).orElseThrow();
        jogo.encerrarTurno(30L).orElseThrow();
        var estado = jogo.baixarCarta(30L, "sagui-1", 0).orElseThrow();

        var sagui = estado.animaisEmCampo().stream().filter(c -> c.idCarta().equals("sagui")).findFirst().orElseThrow();
        assertEquals(2, sagui.bonusPontos());
        assertEquals(List.of("Consumidor de frutos"), sagui.carta().marcadores());
        assertTrue(estado.vegetacaoEmCampo().stream().allMatch(c -> c.carta().marcadores().contains("Frutífera")));
    }

    @Test
    void combinacaoFrutiferaAfetadaPeloClimaPontuaAsDuasCartas() {
        var jogo = new JogoSoloServico();
        var inicio = jogo.iniciarPartida(new EstadoPreparacaoPartida(31L,
            List.of(copia("licuri"), copia("ararinha-azul")), List.of(), List.of(), true,
            20, 2, EventoClimatico.CHEIA, "teste", "regression-clima", 100));
        BlocosModoSoloTest.escolherPrimeiroSeOfertado(jogo, 31L);
        int posicaoVegetacaoAfetada = inicio.camposVegetacaoAfetados().getFirst();
        int posicaoAnimalAfetado = inicio.camposAnimaisAfetados().getFirst();

        jogo.baixarCarta(31L, "licuri-1", posicaoVegetacaoAfetada).orElseThrow();
        jogo.encerrarTurno(31L).orElseThrow();
        var estado = jogo.baixarCarta(31L, "ararinha-azul-1", posicaoAnimalAfetado).orElseThrow();

        var licuri = estado.vegetacaoEmCampo().getFirst();
        var ararinha = estado.animaisEmCampo().getFirst();
        assertEquals(1, licuri.bonusPontos(), "Cheia penaliza Seca; o combo definido e o clima sobre o par seguem ativos");
        assertEquals(3, ararinha.bonusPontos(), "a afinidade Chuva, o combo definido e o clima sobre o par se somam");
    }

    @Test
    void ararinhaComMandacaruEFacheiroNaoGanhaFrutosDeOutroHabitat() {
        var jogo = new JogoSoloServico();
        jogo.iniciarPartida(new EstadoPreparacaoPartida(301L,
            List.of(copia("mandacaru"), copia("facheiro"), copia("ararinha-azul")), List.of(), List.of(), true,
            20, 2, EventoClimatico.TEMPO_SECO, "teste", "regression-clima", 100));
        BlocosModoSoloTest.escolherPrimeiroSeOfertado(jogo, 301L);
        jogo.baixarCarta(301L, "mandacaru-1", 0).orElseThrow();
        jogo.encerrarTurno(301L).orElseThrow();
        jogo.baixarCarta(301L, "facheiro-1", 1).orElseThrow();
        jogo.encerrarTurno(301L).orElseThrow();
        var estado = jogo.baixarCarta(301L, "ararinha-azul-1", 0).orElseThrow();
        var ararinha = estado.animaisEmCampo().getFirst();
        assertTrue(ararinha.carta().marcadores().contains("Consumidor de frutos"));
        assertEquals("Árvores", ararinha.carta().habitatPrincipal());
        assertTrue(estado.vegetacaoEmCampo().stream().allMatch(c -> c.carta().marcadores().contains("Frutífera")));
        assertTrue(estado.vegetacaoEmCampo().stream().allMatch(c -> "Rocha".equals(c.carta().habitatPrincipal())));
        assertEquals(0, ararinha.bonusPontos());
    }

    @Test
    void ararinhaComLicuriEQuixabeiraGanhaUmPontoPorCadaComboFrutifero() {
        var jogo = new JogoSoloServico();
        jogo.iniciarPartida(new EstadoPreparacaoPartida(302L,
            List.of(copia("licuri"), copia("quixabeira"), copia("ararinha-azul")), List.of(), List.of(), true,
            20, 2, EventoClimatico.TEMPO_SECO, "teste", "regression-clima", 100));
        BlocosModoSoloTest.escolherPrimeiroSeOfertado(jogo, 302L);
        jogo.baixarCarta(302L, "licuri-1", 0).orElseThrow();
        jogo.encerrarTurno(302L).orElseThrow();
        jogo.baixarCarta(302L, "quixabeira-1", 1).orElseThrow();
        jogo.encerrarTurno(302L).orElseThrow();
        var estado = jogo.baixarCarta(302L, "ararinha-azul-1", 0).orElseThrow();
        assertEquals(2, estado.animaisEmCampo().getFirst().bonusPontos());
    }

    @Test
    void chuvaForaDeEpocaConcedeDoisPontosSomenteAPlantaFrutiferaAfetada() {
        var jogo = new JogoSoloServico();
        var inicio = jogo.iniciarPartida(new EstadoPreparacaoPartida(33L,
            List.of(copia("licuri"), copia("juazeiro")), List.of(), List.of(), true,
            20, 2, EventoClimatico.CHUVA_FORA_DE_EPOCA, "teste", "regression-clima", 100));
        BlocosModoSoloTest.escolherPrimeiroSeOfertado(jogo, 33L);

        var licuri = jogo.baixarCarta(33L, "licuri-1", inicio.camposVegetacaoAfetados().getFirst()).orElseThrow();
        assertEquals(2, licuri.vegetacaoEmCampo().getFirst().bonusPontos());
        assertEquals(1, licuri.camposVegetacaoAfetados().size());
        assertTrue(licuri.camposAnimaisAfetados().isEmpty());
    }

    @Test
    void juazeiroComBaraunaConcedeUmaEnergiaPorTurno() {
        for (String companheira : List.of("barauna")) {
            long idPartida = 26L;
            var jogo = new JogoSoloServico();
            jogo.iniciarPartida(new EstadoPreparacaoPartida(idPartida,
                List.of(copia("juazeiro"), copia(companheira), copia("traira")), List.of(), List.of(), true,
                12, 2, EventoClimatico.TEMPO_SECO, "renato", "missao-13", 40));

            jogo.baixarCarta(idPartida, "juazeiro-1", 0).orElseThrow();
            jogo.encerrarTurno(idPartida).orElseThrow();
            var comCompanheira = jogo.baixarCarta(idPartida, companheira + "-1", 1).orElseThrow();
            int energiaAntesDoFechamento = comCompanheira.energia();
            var depoisDoCombo = jogo.encerrarTurno(idPartida).orElseThrow();

            assertEquals(energiaAntesDoFechamento + 3, depoisDoCombo.energia(),
                "o turno deve conceder energia-base, energia de habitat e uma energia do combo com " + companheira);
        }
    }

    @Test
    void tempoSecoNaoAplicaPenalidadeDePontosAoFacheiro() {
        var jogo = new JogoSoloServico();
        jogo.iniciarPartida(new EstadoPreparacaoPartida(27L,
            List.of(copia("facheiro"), copia("traira")), List.of(), List.of(), true,
            8, 2, EventoClimatico.TEMPO_SECO, "renato", "missao-13", 40));

        var estado = jogo.baixarCarta(27L, "facheiro-1", 0).orElseThrow();

        assertEquals(3, estado.vegetacaoEmCampo().getFirst().carta().pontosBase());
        assertEquals(0, estado.vegetacaoEmCampo().getFirst().bonusPontos());
        assertEquals(6, estado.pontuacaoParcial(), "3 pontos da Traíra inicial + 3 do Facheiro, sem penalidade climática");
    }

    @Test
    void comboMarmeleiroJuremaConcedeUmaEnergiaPorTurno() {
        var jogo = new JogoSoloServico();
        var inicio = jogo.iniciarPartida(new EstadoPreparacaoPartida(22L,
            List.of(copia("marmeleiro-preto"), copia("jurema-preta"), copia("traira")),
            List.of(), List.of(), true, 5, 2, EventoClimatico.TEMPO_SECO,
            "renato", "missao-13", 40));
        assertEquals("traira", inicio.animaisEmCampo().getFirst().idCarta());

        var comMarmeleiro = jogo.baixarCarta(22L, "marmeleiro-preto-1", 0).orElseThrow();
        assertEquals(1, comMarmeleiro.vegetacaoEmCampo().size());
        var depoisDoPrimeiro = jogo.encerrarTurno(22L).orElseThrow();
        assertEquals(3, depoisDoPrimeiro.energia());
        jogo.baixarCarta(22L, "jurema-preta-1", 1).orElseThrow();
        var depoisDoCombo = jogo.encerrarTurno(22L).orElseThrow();

        assertEquals(2, depoisDoCombo.energia());
        assertEquals(2, depoisDoCombo.vegetacaoEmCampo().size());
    }

    @Test
    void climaDaHistoriaNaoReiniciaNoOitavoTurnoNemConcedeCartasNovamente() {
        var jogo = new JogoSoloServico();
        var inicio = jogo.iniciarPartida(new EstadoPreparacaoPartida(3L,
            List.of(), List.of(), List.of(copia("prea"), copia("teiu"), copia("calango"), copia("prea")), true,
            3, 2, EventoClimatico.CHUVA_FORA_DE_EPOCA, "joana", "missao-5", 20));
        assertEquals(2, inicio.mao().size());
        var estado = inicio;
        for (int turno = 1; turno <= 8; turno++) estado = jogo.encerrarTurno(3L).orElseThrow();
        assertEquals(1, estado.blocoAtual());
        assertEquals(9, estado.turnoNoBloco());
        assertEquals(EventoClimatico.CHUVA_FORA_DE_EPOCA, estado.eventoClimaticoAtual());
        assertEquals(2, estado.mao().size());
        assertEquals(2, estado.baralhoRestante().size());
        for (int turno = 9; turno < 20; turno++) estado = jogo.encerrarTurno(3L).orElseThrow();
        assertEquals(20, estado.turnoNoBloco());
        assertFalse(estado.jogoConcluido());
        assertEquals(2, estado.mao().size());
        estado = jogo.encerrarTurno(3L).orElseThrow();
        assertTrue(estado.jogoConcluido());
        assertEquals(EventoClimatico.CHUVA_FORA_DE_EPOCA, estado.eventoClimaticoAtual());
    }

    @Test
    void bonusClimaticoDaHistoriaPermaneceAteOLimiteDaMissao() {
        var jogo = new JogoSoloServico();
        var inicio = jogo.iniciarPartida(new EstadoPreparacaoPartida(4L,
            List.of(copia("teiu")), List.of(), List.of(), true,
            8, 2, EventoClimatico.CALOR_ESCALDANTE, "joana", "missao-1", 20));
        var comCarta = jogo.baixarCarta(4L, "teiu-1", inicio.camposAnimaisAfetados().getFirst()).orElseThrow();
        int bonus = comCarta.animaisEmCampo().getFirst().bonusPontos();
        assertTrue(bonus > 0);
        var estado = comCarta;
        for (int turno = 1; turno <= 8; turno++) estado = jogo.encerrarTurno(4L).orElseThrow();
        assertEquals(bonus, estado.animaisEmCampo().getFirst().bonusPontos());
        assertEquals(inicio.camposAnimaisAfetados(), estado.camposAnimaisAfetados());
        assertEquals(1, estado.blocoAtual());
    }

    @Test
    void calangoDevolveAcaoSemCobrarEnergiaAdicional() {
        var jogo = new JogoSoloServico();
        jogo.iniciarPartida(new EstadoPreparacaoPartida(5L,
            List.of(copia("calango"), copia("cascavel"), copia("moco")), List.of(), List.of(), true,
            7, 2, EventoClimatico.TEMPO_SECO, "teste", "regression-clima", 100));
        BlocosModoSoloTest.escolherPrimeiroSeOfertado(jogo, 5L);

        var comCalango = jogo.baixarCarta(5L, "calango-1", 0).orElseThrow();
        var comPredador = jogo.baixarCarta(5L, "cascavel-1", 1).orElseThrow();

        assertFalse(comCalango.acaoPrincipalRealizada());
        assertEquals(5, comCalango.energia());
        assertEquals(0, comPredador.energia());
        assertEquals(2, comPredador.animaisEmCampo().size());
        assertThrows(IllegalArgumentException.class,
            () -> jogo.baixarCarta(5L, "moco-1", 2));
    }

    @Test
    void asSeteCartasDevolvemAcaoPeloCustoNormal() {
        var pares = List.of(
            List.of("calango", "cascavel"),
            List.of("macambira", "moco"),
            List.of("piau", "traira"),
            List.of("cancao", "iguana"),
            List.of("junco", "cagado"),
            List.of("pau-ferro", "quati"),
            List.of("capim-de-raiz", "prea")
        );

        for (int indice = 0; indice < pares.size(); indice++) {
            String habilitadora = pares.get(indice).getFirst();
            String compativel = pares.get(indice).getLast();
            Carta cartaHabilitadora = copia(habilitadora).carta();
            Carta cartaCompativel = copia(compativel).carta();
            var jogo = new JogoSoloServico();
            long idPartida = 10L + indice;
            jogo.iniciarPartida(new EstadoPreparacaoPartida(idPartida,
                List.of(copia(habilitadora), copia(compativel)), List.of(), List.of(), true,
                10, 2, EventoClimatico.TEMPO_SECO, null, null, 0));
            BlocosModoSoloTest.escolherPrimeiroSeOfertado(jogo, idPartida);

            var primeiro = jogo.baixarCarta(idPartida, habilitadora + "-1", 0).orElseThrow();
            assertFalse(primeiro.acaoPrincipalRealizada());
            assertTrue(primeiro.habitatsColocacaoBonus().isEmpty());
            int posicaoSegunda = cartaHabilitadora.tipo().equals(cartaCompativel.tipo()) ? 1 : 0;
            var segundo = jogo.baixarCarta(idPartida, compativel + "-1", posicaoSegunda).orElseThrow();

            assertTrue(segundo.habitatsColocacaoBonus().isEmpty());
            assertEquals(10 - cartaHabilitadora.custo() - cartaCompativel.custo(), segundo.energia());
        }
    }

    @Test
    void tentativaEmEspacoOcupadoPreservaAcaoParaOutraCarta() {
        var jogo = new JogoSoloServico();
        jogo.iniciarPartida(new EstadoPreparacaoPartida(20L,
            List.of(copia("calango"), copia("cobra-coral"), copia("cascavel")), List.of(), List.of(), true,
            7, 2, EventoClimatico.TEMPO_SECO, "teste", "regression-clima", 100));
        BlocosModoSoloTest.escolherPrimeiroSeOfertado(jogo, 20L);
        jogo.baixarCarta(20L, "calango-1", 0).orElseThrow();

        assertThrows(IllegalArgumentException.class,
            () -> jogo.baixarCarta(20L, "cobra-coral-1", 0));
        var comCartaCompativel = jogo.baixarCarta(20L, "cascavel-1", 1).orElseThrow();
        assertEquals(0, comCartaCompativel.energia());
        assertTrue(comCartaCompativel.habitatsColocacaoBonus().isEmpty());
    }

    @Test
    void acaoExtraAceitaOutroHabitatERenovaTrocaJaUsada() {
        var jogo = new JogoSoloServico();
        jogo.iniciarPartida(new EstadoPreparacaoPartida(91L,
            List.of(copia("calango"), copia("prea"), copia("moco"), copia("iguana"), copia("cutia"), copia("mandacaru")),
            List.of(), List.of(copia("taboa"), copia("cagado")), true,
            12, 2, EventoClimatico.TEMPO_SECO, "teste", "regression-clima", 100));
        BlocosModoSoloTest.escolherPrimeiroSeOfertado(jogo, 91L);
        jogo.trocarCartas(91L, List.of("prea-1", "moco-1")).orElseThrow();
        assertThrows(IllegalArgumentException.class,
            () -> jogo.trocarCartas(91L, List.of("iguana-1", "cutia-1")));
        var bonus = jogo.baixarCarta(91L, "calango-1", 0).orElseThrow();
        assertFalse(bonus.acaoPrincipalRealizada());
        assertFalse(bonus.trocaManualUsadaNoTurno());
        jogo.trocarCartas(91L, List.of("iguana-1", "cutia-1")).orElseThrow();
        assertThrows(IllegalArgumentException.class,
            () -> jogo.trocarCartas(91L, List.of("mandacaru-1", "taboa-1")));
        var baixada = jogo.baixarCarta(91L, "taboa-1", 0).orElseThrow();
        assertTrue(baixada.acaoPrincipalRealizada());
        assertEquals(12 - copia("calango").carta().custo() - copia("taboa").carta().custo(), baixada.energia());
        assertThrows(IllegalArgumentException.class,
            () -> jogo.baixarCarta(91L, "mandacaru-1", 1));
    }
}
