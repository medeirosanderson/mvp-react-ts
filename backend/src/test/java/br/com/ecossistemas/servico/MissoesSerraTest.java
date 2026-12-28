package br.com.ecossistemas.servico;

import br.com.ecossistemas.catalogo.CatalogoCaatinga;
import br.com.ecossistemas.modelo.*;
import java.util.List;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class MissoesSerraTest {
    @Test
    void cacadaNasMargensExigeQuatroCapturasETrintaPontos() {
        assertFalse(JogoSoloServico.cumpriuCacadaNasMargens(4, 29));
        assertFalse(JogoSoloServico.cumpriuCacadaNasMargens(3, 30));
        assertTrue(JogoSoloServico.cumpriuCacadaNasMargens(4, 30));
    }

    private CartaEmCampo cartaEmCampo(String id, int posicao) {
        Carta carta = new Carta(id, id, "Animal", "Caatinga", List.of("Rocha"), "Rocha",
            List.of("Seca"), 1, 1, 2, "", 50);
        return new CartaEmCampo(id, carta, List.of(id), 1, 0, false, 1, 0, posicao);
    }

    @Test
    void secaForteExigeAnimaisDeRochaNosDoisCamposEVegetacaoDeRochaOuArbustos() {
        var animais = List.of(cartaEmCampo("animal-1", 0), cartaEmCampo("animal-2", 2));
        Carta plantaArbustiva = new Carta("planta", "Planta", "Vegetação", "Caatinga",
            List.of("Arbustos"), "Arbustos", List.of("Seca"), 1, 1, 2, "", 80);
        var vegetacao = List.of(new CartaEmCampo("planta", plantaArbustiva, List.of("planta"),
            1, 0, false, 1, 0, 1));

        assertFalse(JogoSoloServico.habitatsNosCamposSecaForteAtendidos(
            List.of(), List.of(), List.of(1), List.of(0, 2)));
        assertFalse(JogoSoloServico.habitatsNosCamposSecaForteAtendidos(
            vegetacao, animais.subList(0, 1), List.of(1), List.of(0, 2)));
        assertTrue(JogoSoloServico.habitatsNosCamposSecaForteAtendidos(
            vegetacao, animais, List.of(1), List.of(0, 2)));
        assertFalse(JogoSoloServico.cumpriuSerraEmAlerta(1, vegetacao, animais, List.of(1), List.of(0, 2)));
        assertTrue(JogoSoloServico.cumpriuSerraEmAlerta(2, vegetacao, animais, List.of(1), List.of(0, 2)));
        assertFalse(JogoSoloServico.cumpriuSerraEmAlerta(2, vegetacao, List.of(), List.of(1), List.of(0, 2)));
    }

    @Test
    void sinaisDeDesequilibrioExigeDuasObservacoesETrintaECincoPontos() {
        assertFalse(JogoSoloServico.cumpriuSinaisDesequilibrio(2, 34));
        assertFalse(JogoSoloServico.cumpriuSinaisDesequilibrio(1, 40));
        assertTrue(JogoSoloServico.cumpriuSinaisDesequilibrio(2, 35));
        assertTrue(JogoSoloServico.cumpriuSinaisDesequilibrio(3, 40));
    }

    private CartaDoBaralho copia(String id) {
        Carta carta = new CatalogoCaatinga().listarCartas().stream()
            .filter(c -> c.id().equals(id)).findFirst().orElseThrow();
        return new CartaDoBaralho(id + "-1", carta);
    }

    private EstadoJogoSolo iniciar(JogoSoloServico jogo, String missao, EventoClimatico clima,
                                   List<CartaDoBaralho> mao) {
        return jogo.iniciarPartida(new EstadoPreparacaoPartida(90L, mao, List.of(), List.of(),
            true, 5, 3, clima, "joana", missao, 30));
    }

    private EstadoJogoSolo avancarAte(JogoSoloServico jogo, EstadoJogoSolo estado, int turno) {
        while (estado.turnoNoBloco() < turno) estado = jogo.encerrarTurno(90L).orElseThrow();
        return estado;
    }

    private int turnoTotal(EstadoJogoSolo estado) {
        int total = estado.turnoNoBloco();
        for (int bloco = 1; bloco < estado.blocoAtual(); bloco++) total += bloco == 1 || bloco == 4 ? 8 : 7;
        return total;
    }

    private EstadoJogoSolo avancarAteTotal(JogoSoloServico jogo, EstadoJogoSolo estado, int turno) {
        while (turnoTotal(estado) < turno) estado = jogo.encerrarTurno(90L).orElseThrow();
        return estado;
    }

    @Test
    void vidaEntreRochasTrocaClimaNoTurnoDezesseis() {
        var jogo = new JogoSoloServico();
        var estado = iniciar(jogo, "missao-6", EventoClimatico.TEMPORAL, List.of(copia("moco")));
        jogo.baixarCarta(90L, "moco-1", 0).orElseThrow();
        estado = avancarAte(jogo, estado, 15);
        assertEquals(EventoClimatico.TEMPORAL, estado.eventoClimaticoAtual());
        estado = jogo.encerrarTurno(90L).orElseThrow();
        assertEquals(EventoClimatico.CALOR_ESCALDANTE, estado.eventoClimaticoAtual());
        assertEquals(1, estado.animaisEmCampo().size());
        assertEquals(1, estado.blocoAtual());
    }

    @Test
    void observacaoIncompletaFalhaNoInicioDoTurnoDezesseis() {
        var jogo = new JogoSoloServico();
        var estado = iniciar(jogo, "missao-8", EventoClimatico.PRIMEIRAS_CHUVAS, List.of());
        estado = avancarAte(jogo, estado, 16);
        assertTrue(estado.progressoSerra().falhou());
        assertEquals(EventoClimatico.SECA_FORTE, estado.eventoClimaticoAtual());
        assertThrows(IllegalArgumentException.class, () -> jogo.encerrarTurno(90L));
    }

    @Test
    void observacaoExigeTresTurnosConsecutivosEmCamposBeneficiados() {
        var jogo = new JogoSoloServico();
        var estado = iniciar(jogo, "missao-8", EventoClimatico.PRIMEIRAS_CHUVAS,
            List.of(copia("mandacaru"), copia("asa-branca")));
        jogo.baixarCarta(90L, "mandacaru-1", estado.camposVegetacaoAfetados().getFirst()).orElseThrow();
        estado = jogo.encerrarTurno(90L).orElseThrow();
        jogo.baixarCarta(90L, "asa-branca-1", estado.camposAnimaisAfetados().getFirst()).orElseThrow();
        estado = jogo.encerrarTurno(90L).orElseThrow();
        assertEquals(1, estado.progressoSerra().turnosObservacao());
        estado = jogo.encerrarTurno(90L).orElseThrow();
        assertEquals(0, estado.progressoSerra().observacoesConcluidas());
        estado = jogo.encerrarTurno(90L).orElseThrow();
        assertEquals(1, estado.progressoSerra().observacoesConcluidas());
        estado = jogo.encerrarTurno(90L).orElseThrow();
        assertEquals(0, estado.progressoSerra().turnosObservacao());
        assertEquals(1, estado.progressoSerra().observacoesConcluidas());
        estado = avancarAte(jogo, estado, 16);
        assertEquals(EventoClimatico.SECA_FORTE, estado.eventoClimaticoAtual());
        assertEquals(0, estado.progressoSerra().turnosObservacao());
        assertEquals(1, estado.progressoSerra().observacoesConcluidas());
    }

    @Test
    void acaoPrincipalBloqueiaArmazenamentoAteOTurnoSeguinte() {
        var jogo = new JogoSoloServico();
        iniciar(jogo, "missao-2", EventoClimatico.TEMPO_SECO, List.of(copia("teiu")));
        var aposDescarte = jogo.descartarCarta(90L, "teiu-1").orElseThrow();

        assertThrows(IllegalArgumentException.class, () -> jogo.armazenarEnergiaRenovavel(90L));
        assertEquals(aposDescarte, jogo.buscarEstado(90L).orElseThrow());

        jogo.encerrarTurno(90L).orElseThrow();
        var aposArmazenamento = jogo.armazenarEnergiaRenovavel(90L).orElseThrow();
        assertFalse(aposArmazenamento.acaoPrincipalRealizada());
        assertEquals(1, aposArmazenamento.progressoSerra().armazenamentosEnergia());
    }

    @Test
    void protegerDuranteAvisoContaUmaRodadaMasNaoVenceSemOsHabitatsExigidos() {
        var jogo = new JogoSoloServico();
        var estado = iniciar(jogo, "missao-9", EventoClimatico.SECA_FORTE, List.of());
        estado = avancarAte(jogo, estado, 4);
        assertEquals("AVISO", estado.progressoSerra().faseIncendio());
        assertNotNull(estado.progressoSerra().campoAviso());
        int energia = estado.energia();
        estado = jogo.conterIncendio(90L).orElseThrow();
        assertEquals(energia - 5, estado.energia());
        assertFalse(estado.acaoPrincipalRealizada());
        assertEquals(1, estado.progressoSerra().rodadasContidas());
        estado = avancarAte(jogo, estado, 17);
        assertEquals("AVISO", estado.progressoSerra().faseIncendio());
        estado = jogo.conterIncendio(90L).orElseThrow();
        assertFalse(estado.progressoSerra().venceu());
        assertDoesNotThrow(() -> jogo.encerrarTurno(90L));
    }

    @Test
    void fogoQueimaCartaPropagaSemRepetirCampoEFalhaNoConsumo() {
        var jogo = new JogoSoloServico();
        var estado = iniciar(jogo, "missao-9", EventoClimatico.SECA_FORTE,
            List.of(copia("mandacaru"), copia("moco")));
        estado = avancarAte(jogo, estado, 4);
        int campo = estado.progressoSerra().campoAviso();
        String carta = campo < 2 ? "mandacaru" : "moco";
        jogo.baixarCarta(90L, carta + "-1", campo < 2 ? campo : campo - 2).orElseThrow();
        String idCarta = carta;
        assertThrows(IllegalArgumentException.class, () -> jogo.removerCartaCampo(90L, idCarta));
        estado = avancarAte(jogo, estado, 7);
        assertTrue(estado.vegetacaoEmCampo().isEmpty() && estado.animaisEmCampo().isEmpty());
        assertEquals(1, estado.descarte().size());
        Integer campoPrevisto = estado.progressoSerra().campoAviso();
        assertNotNull(campoPrevisto);
        assertNotEquals(campo, campoPrevisto);
        estado = avancarAte(jogo, estado, 9);
        assertEquals(campoPrevisto, estado.progressoSerra().campoAviso());
        estado = avancarAte(jogo, estado, 10);
        assertEquals(2, estado.progressoSerra().focos().size());
        assertEquals(campoPrevisto, estado.progressoSerra().focos().get(1));
        assertNull(estado.progressoSerra().campoAviso(), "o próximo prazo é de consumo, sem novo foco");
        estado = avancarAte(jogo, estado, 13);
        assertTrue(estado.progressoSerra().falhou());
        assertFalse(estado.progressoSerra().venceu());
    }

    @Test
    void conterDoisFocosCustaSeteELiberaImediatamente() {
        var jogo = new JogoSoloServico();
        var estado = iniciar(jogo, "missao-9", EventoClimatico.SECA_FORTE, List.of());
        estado = avancarAte(jogo, estado, 10);
        assertEquals(2, estado.progressoSerra().focos().size());
        int energia = estado.energia();
        estado = jogo.conterIncendio(90L).orElseThrow();
        assertEquals(energia - 7, estado.energia());
        assertEquals("INATIVO", estado.progressoSerra().faseIncendio());
        assertTrue(estado.progressoSerra().focos().isEmpty());
        assertNull(estado.progressoSerra().campoAviso());
    }

    @Test
    void fogoNoHorizonteAnunciaCadaPropagacaoEConterLimpaOProximoCampo() {
        var jogo = new JogoSoloServico();
        var estado = iniciar(jogo, "missao-16", EventoClimatico.SECA_FORTE, List.of());
        estado = avancarAteTotal(jogo, estado, 11);
        var primeiro = estado.progressoSerra();
        assertNotNull(primeiro.campoAviso());
        assertFalse(primeiro.focos().contains(primeiro.campoAviso()));
        estado = avancarAteTotal(jogo, estado, 14);
        var segundo = estado.progressoSerra();
        assertEquals(primeiro.campoAviso(), segundo.focos().get(1));
        assertNotNull(segundo.campoAviso());
        assertFalse(segundo.focos().contains(segundo.campoAviso()));
        estado = jogo.conterIncendio(90L).orElseThrow();
        assertEquals("INATIVO", estado.progressoSerra().faseIncendio());
        assertNull(estado.progressoSerra().campoAviso());
        assertTrue(estado.progressoSerra().focos().isEmpty());
    }

    @Test
    void cacadaNasMargensExigeCarcaraEAbreAvisoNoTurnoOito() {
        var jogo = new JogoSoloServico();
        var estado = jogo.iniciarPartida(new EstadoPreparacaoPartida(90L, List.of(), List.of(), List.of(),
            true, 12, 3, EventoClimatico.TEMPO_SECO, "helena", "missao-14", 40));
        estado = avancarAteTotal(jogo, estado, 8);
        assertEquals("AVISO", estado.progressoSerra().faseIncendio());
        assertThrows(IllegalArgumentException.class, () -> jogo.conterIncendio(90L));
    }

    @Test
    void cacadaMantemUmaSerpenteEEsperaCincoTurnosDepoisDaCaca() {
        var jogo = new JogoSoloServico();
        var estado = avancarAteTotal(jogo, iniciarCacadaComCarcara(jogo), 18);
        assertFalse(estado.progressoSerra().falhou());
        assertEquals("AVISO", estado.progressoSerra().faseIncendio());
        assertEquals(1, estado.progressoSerra().focos().size());
        assertEquals(33, estado.progressoSerra().turnoMinimoParaConcluirCacadas());
        int energia = estado.energia();
        estado = jogo.conterIncendio(90L).orElseThrow();
        assertEquals(energia - 5, estado.energia());
        assertEquals("INATIVO", estado.progressoSerra().faseIncendio());
        assertEquals(23, estado.progressoSerra().turnoProximoEvento());
        assertEquals(33, estado.progressoSerra().turnoMinimoParaConcluirCacadas());
        assertThrows(IllegalArgumentException.class, () -> jogo.conterIncendio(90L));
        estado = avancarAteTotal(jogo, estado, 22);
        assertEquals("INATIVO", estado.progressoSerra().faseIncendio());
        estado = avancarAteTotal(jogo, estado, 23);
        assertEquals("AVISO", estado.progressoSerra().faseIncendio());
        assertEquals(1, estado.progressoSerra().focos().size());
    }

    private EstadoJogoSolo iniciarCacadaComCarcara(JogoSoloServico jogo) {
        jogo.iniciarPartida(new EstadoPreparacaoPartida(90L, List.of(copia("carcara")),
            List.of(), List.of(), true, 12, 3, EventoClimatico.TEMPO_SECO, "helena", "missao-14", 40));
        return jogo.baixarCarta(90L, "carcara-1", 0).orElseThrow();
    }

    @Test
    void cacadaAceitaAQuartaCapturaExatamenteNoTurnoQuarenta() {
        var jogo = new JogoSoloServico();
        var estado = iniciarCacadaComCarcara(jogo);
        for (int turno : List.of(25, 30, 35, 40)) {
            estado = avancarAteTotal(jogo, estado, turno);
            assertFalse(estado.progressoSerra().falhou());
            estado = jogo.conterIncendio(90L).orElseThrow();
        }
        assertEquals(4, estado.progressoSerra().rodadasContidas());
        assertFalse(estado.progressoSerra().venceu());
        assertFalse(estado.progressoSerra().falhou());
        assertEquals(0, estado.progressoSerra().turnoProximoEvento());
        assertNull(estado.progressoSerra().turnoMinimoParaConcluirCacadas());
        estado = jogo.encerrarTurno(90L).orElseThrow();
        assertTrue(estado.progressoSerra().falhou());
    }

    @Test
    void cacadaFalhaNoTurnoVinteESeisQuandoQuatroCapturasJaNaoCabem() {
        var jogo = new JogoSoloServico();
        var estado = avancarAteTotal(jogo, iniciarCacadaComCarcara(jogo), 25);
        assertFalse(estado.progressoSerra().falhou());
        assertEquals(40, estado.progressoSerra().turnoMinimoParaConcluirCacadas());
        estado = avancarAteTotal(jogo, estado, 26);
        assertTrue(estado.progressoSerra().falhou());
        assertEquals(41, estado.progressoSerra().turnoMinimoParaConcluirCacadas());
        assertTrue(estado.progressoSerra().motivo().contains("turno 41"));
        assertThrows(IllegalArgumentException.class, () -> jogo.conterIncendio(90L));
    }

    @Test
    void cacadaFalhaNoTurnoTrintaESeisSeDuasCapturasAindaForemNecessarias() {
        var jogo = new JogoSoloServico();
        var estado = avancarAteTotal(jogo, iniciarCacadaComCarcara(jogo), 8);
        estado = jogo.conterIncendio(90L).orElseThrow();
        estado = avancarAteTotal(jogo, estado, 13);
        estado = jogo.conterIncendio(90L).orElseThrow();
        estado = avancarAteTotal(jogo, estado, 35);
        assertEquals(2, estado.progressoSerra().rodadasContidas());
        assertFalse(estado.progressoSerra().falhou());
        estado = avancarAteTotal(jogo, estado, 36);
        assertTrue(estado.progressoSerra().falhou());
        assertTrue(estado.progressoSerra().motivo().contains("turno 41"));
    }

    @Test
    void pulsoDeCaatingaAbertaEntregaTresFocosEmDatasProgramadas() {
        var jogo = new JogoSoloServico();
        var estado = iniciar(jogo, "missao-16", EventoClimatico.SECA_FORTE, List.of());
        estado = avancarAteTotal(jogo, estado, 8);
        assertEquals("AVISO", estado.progressoSerra().faseIncendio());
        estado = avancarAteTotal(jogo, estado, 11);
        assertEquals("FOGO", estado.progressoSerra().faseIncendio());
        estado = jogo.conterIncendio(90L).orElseThrow();
        assertEquals(1, estado.progressoSerra().rodadasContidas());
        assertEquals("INATIVO", estado.progressoSerra().faseIncendio());
        estado = avancarAteTotal(jogo, estado, 18);
        assertEquals("AVISO", estado.progressoSerra().faseIncendio());
    }

    @Test
    void cadeiaDoRioComecaComTrairaNoEcossistemaSemAlterarAEscolhaInicial() {
        var jogo = new JogoSoloServico();
        var preparacao = new EstadoPreparacaoPartida(90L,
            List.of(copia("traira"), copia("moco")), List.of(), List.of(), true,
            5, 2, EventoClimatico.TEMPO_SECO, "renato", "missao-13", 40);

        var estado = jogo.iniciarPartida(preparacao);

        assertEquals(1, estado.animaisEmCampo().size());
        assertEquals("traira", estado.animaisEmCampo().getFirst().idCarta());
        assertEquals(0, estado.animaisEmCampo().getFirst().posicao());
        assertEquals(0, estado.animaisEmCampo().getFirst().alimentacoes());
        assertFalse(estado.mao().stream().anyMatch(copia -> "traira".equals(copia.carta().id())));
        assertEquals(3, estado.pontuacaoParcial());
        assertFalse(estado.acaoPrincipalRealizada());
    }

    @Test
    void fogoNoHorizontePodeSerProtegidoNoAvisoSemGastarAcaoPrincipal() {
        var jogo = new JogoSoloServico();
        var estado = jogo.iniciarPartida(new EstadoPreparacaoPartida(90L, List.of(), List.of(), List.of(),
            true, 12, 3, EventoClimatico.SECA_FORTE, "joana", "missao-16", 40));
        estado = avancarAteTotal(jogo, estado, 8);
        assertEquals("AVISO", estado.progressoSerra().faseIncendio());
        int energia = estado.energia();
        estado = jogo.conterIncendio(90L).orElseThrow();
        assertEquals(energia - 5, estado.energia());
        assertFalse(estado.acaoPrincipalRealizada());
        assertEquals(1, estado.progressoSerra().rodadasContidas());
    }

    @Test
    void fogoNoHorizonteNaoVenceComDuasRodadasNemSemCinquentaPontos() {
        var jogo = new JogoSoloServico();
        var estado = jogo.iniciarPartida(new EstadoPreparacaoPartida(90L, List.of(), List.of(), List.of(),
            true, 12, 3, EventoClimatico.SECA_FORTE, "joana", "missao-16", 40));
        estado = avancarAteTotal(jogo, estado, 8);
        estado = jogo.conterIncendio(90L).orElseThrow();
        estado = avancarAteTotal(jogo, estado, 18);
        estado = jogo.conterIncendio(90L).orElseThrow();

        assertEquals(2, estado.progressoSerra().rodadasContidas());
        assertFalse(estado.progressoSerra().venceu());

        estado = avancarAteTotal(jogo, estado, 28);
        estado = jogo.conterIncendio(90L).orElseThrow();
        assertEquals(3, estado.progressoSerra().rodadasContidas());
        assertFalse(estado.progressoSerra().venceu(), "três focos sem 50 pontos não concluem a missão");
    }

    @Test
    void pulsoDaCaatingaMudaParaSecaNoTurnoTotalDezesseis() {
        var jogo = new JogoSoloServico();
        var estado = jogo.iniciarPartida(new EstadoPreparacaoPartida(90L, List.of(), List.of(), List.of(),
            true, 5, 2, EventoClimatico.PRIMEIRAS_CHUVAS, "helena", "missao-19", 40));
        for (int turno = 1; turno < 16; turno++) estado = jogo.encerrarTurno(90L).orElseThrow();
        assertEquals(EventoClimatico.SECA_FORTE, estado.eventoClimaticoAtual());
        assertEquals(0, estado.progressoSerra().observacoesConcluidas());
    }
}
