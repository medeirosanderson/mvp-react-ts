package br.com.ecossistemas.servico;

import br.com.ecossistemas.controlador.JogoSoloControlador;
import br.com.ecossistemas.modelo.Carta;
import br.com.ecossistemas.modelo.CartaDoBaralho;
import br.com.ecossistemas.modelo.EstadoPreparacaoPartida;
import br.com.ecossistemas.modelo.EventoClimatico;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.json.JsonMapper;
import static org.junit.jupiter.api.Assertions.*;

class BlocosModoSoloTest {
    @Test
    void apiPublicaOMesmoLimiteQueUsaParaTrocarOBloco() {
        var jogo = new JogoSoloServico();
        var controlador = new JogoSoloControlador(jogo);
        var json = JsonMapper.builder().build();
        long partida = 42L;
        jogo.iniciarPartida(new EstadoPreparacaoPartida(partida, List.of(), List.of(), List.of(), true));

        escolherPrimeiroSeOfertado(jogo, partida);
        var inicio = json.valueToTree(controlador.buscarEstado(partida).getBody());
        assertEquals(12, inicio.path("limiteTurnosBlocoSolo").asInt());
        for (int turno = 1; turno < 12; turno++) {
            var resposta = json.valueToTree(controlador.encerrarTurno(partida).getBody());
            assertEquals(1, resposta.path("blocoAtual").asInt());
            assertEquals(turno + 1, resposta.path("turnoNoBloco").asInt());
            assertEquals(12, resposta.path("limiteTurnosBlocoSolo").asInt());
        }

        var proximo = json.valueToTree(controlador.encerrarTurno(partida).getBody());
        assertEquals(2, proximo.path("blocoAtual").asInt());
        assertEquals(1, proximo.path("turnoNoBloco").asInt());
    }

    @Test
    void soloCompletaTresBlocosDeDozeTurnosComUmClimaPorBloco() {
        var jogo = new JogoSoloServico();
        long partida = 41L;
        var estado = jogo.iniciarPartida(new EstadoPreparacaoPartida(partida, List.of(), List.of(), List.of(), true));
        assertThrows(IllegalArgumentException.class, () -> jogo.encerrarTurno(partida));
        Set<EventoClimatico> climas = new HashSet<>();

        for (int bloco = 1; bloco <= 3; bloco++) {
            if (estado.cartasTrocaClimaticaPendente() > 0) {
                estado = jogo.resolverTrocaClimatica(partida, List.of()).orElseThrow();
            }
            if (bloco == 2) {
                assertTrue(estado.desafiosSolo().oferta().isEmpty());
                assertNull(estado.desafiosSolo().escolhido());
                assertEquals(1, estado.desafiosSolo().resultados().size());
                assertEquals(0, estado.pontuacaoGeral());
            } else {
                assertEquals(List.of(5, 10, 15), estado.desafiosSolo().oferta().stream().map(c -> c.valor()).toList());
                var resultados = estado.desafiosSolo().resultados();
                assertTrue(estado.desafiosSolo().oferta().stream()
                    .noneMatch(c -> resultados.stream().anyMatch(r -> r.carta().id().equals(c.id()))));
                estado = escolherPrimeiroSeOfertado(jogo, partida);
            }
            EventoClimatico clima = estado.eventoClimaticoAtual();
            assertTrue(climas.add(clima), "o clima de um bloco não pode se repetir");
            for (int turno = 1; turno <= 12; turno++) {
                assertEquals(bloco, estado.blocoAtual());
                assertEquals(turno, estado.turnoNoBloco());
                assertEquals(clima, estado.eventoClimaticoAtual());
                assertFalse(estado.jogoConcluido());
                estado = jogo.encerrarTurno(partida).orElseThrow();
            }
        }

        assertTrue(estado.jogoConcluido());
        assertEquals(-10, estado.pontuacaoGeral());
        assertEquals(List.of(1, 3), estado.desafiosSolo().resultados().stream().map(r -> r.bloco()).toList());
        assertEquals(3, estado.blocoAtual());
        assertEquals(12, estado.turnoNoBloco());
        assertThrows(IllegalArgumentException.class, () -> jogo.encerrarTurno(partida));
    }

    static br.com.ecossistemas.modelo.EstadoJogoSolo escolherPrimeiroSeOfertado(JogoSoloServico jogo, long id) {
        var estado = jogo.buscarEstado(id).orElseThrow();
        if (estado.desafiosSolo() == null || estado.desafiosSolo().oferta().isEmpty()) return estado;
        return jogo.escolherDesafio(id, estado.desafiosSolo().oferta().getFirst().id()).orElseThrow();
    }

    @Test
    void confirmaObjetivoAoEncerrarTurnoEAplicaBonusSomenteNoResultado() {
        var jogo = new JogoSoloServico();
        long id = 43L;
        var fauna = List.of("animal-a", "animal-b").stream().map(nome ->
            new CartaDoBaralho(nome, new Carta(nome, nome, "Animal", "Caatinga",
                List.of("Rocha"), "Rocha", List.of("Seca", "Calor", "Chuva"),
                1, nome.equals("animal-a") ? 3 : 13, 1, "", 10))
        ).toList();
        br.com.ecossistemas.modelo.EstadoJogoSolo inicio;
        Set<String> objetivosViaveis = Set.of("PONTOS_10", "DOIS_ANIMAIS", "HABITAT_COMUM", "CLIMA_ATIVO");
        do {
            jogo.iniciarPartida(new EstadoPreparacaoPartida(id, fauna, List.of(), List.of(), true));
            inicio = jogo.buscarEstado(id).orElseThrow();
            if (inicio.desafiosSolo().oferta().stream().noneMatch(c -> objetivosViaveis.contains(c.id()))) id++;
        } while (inicio.desafiosSolo().oferta().stream().noneMatch(c -> objetivosViaveis.contains(c.id())));
        long partidaValida = id;
        var objetivo = inicio.desafiosSolo().oferta().stream().filter(c -> objetivosViaveis.contains(c.id())).findFirst().orElseThrow();
        jogo.escolherDesafio(partidaValida, objetivo.id()).orElseThrow();

        jogo.baixarCarta(partidaValida, "animal-a", 0).orElseThrow();
        jogo.encerrarTurno(partidaValida).orElseThrow();
        var antesDeEncerrar = jogo.baixarCarta(partidaValida, "animal-b", 1).orElseThrow();
        assertEquals(objetivo.meta(), antesDeEncerrar.desafiosSolo().progresso(),
            "O progresso deve aparecer no painel assim que a carta entra no campo.");
        assertFalse(antesDeEncerrar.desafiosSolo().cumprido());
        var depoisDeEncerrar = jogo.encerrarTurno(partidaValida).orElseThrow();
        assertTrue(depoisDeEncerrar.desafiosSolo().cumprido());
        assertEquals(0, depoisDeEncerrar.pontuacaoGeral());

        for (int turno = 3; turno <= 12; turno++) {
            depoisDeEncerrar = jogo.encerrarTurno(partidaValida).orElseThrow();
        }
        var resultado = depoisDeEncerrar.desafiosSolo().resultados().getFirst();
        assertEquals(5, resultado.ajuste());
        assertTrue(resultado.cumprido());
        assertEquals(2, depoisDeEncerrar.blocoAtual());

        for (int turno = 1; turno <= 12; turno++) {
            depoisDeEncerrar = jogo.encerrarTurno(partidaValida).orElseThrow();
        }
        var dificil = depoisDeEncerrar.desafiosSolo().oferta().getLast();
        jogo.escolherDesafio(partidaValida, dificil.id()).orElseThrow();
        for (int turno = 1; turno < 12; turno++) {
            depoisDeEncerrar = jogo.encerrarTurno(partidaValida).orElseThrow();
        }
        int base = depoisDeEncerrar.pontuacaoGeral() + depoisDeEncerrar.pontuacaoParcial()
            + jogo.calcularPontosHabitatNoBloco(depoisDeEncerrar.vegetacaoEmCampo(), depoisDeEncerrar.animaisEmCampo());
        var finalizado = jogo.encerrarTurno(partidaValida).orElseThrow();
        assertEquals(-15, finalizado.desafiosSolo().resultados().getLast().ajuste());
        assertEquals(base + 5 - 15, finalizado.pontuacaoGeral());
    }
}
