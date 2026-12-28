package br.com.ecossistemas.servico;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import br.com.ecossistemas.catalogo.CatalogoCaatinga;
import br.com.ecossistemas.modelo.CartaDoBaralho;
import br.com.ecossistemas.modelo.EstadoPreparacaoPartida;
import br.com.ecossistemas.modelo.EventoClimatico;
import java.util.List;
import org.junit.jupiter.api.Test;

class ReciclagemBaralhoTest {
    private CartaDoBaralho copia(CatalogoCaatinga catalogo, String id, String copia) {
        var carta = catalogo.listarCartas().stream()
            .filter(item -> item.id().equals(id)).findFirst().orElseThrow();
        return new CartaDoBaralho(copia, carta);
    }

    @Test
    void descarteSoERecicladoQuandoPilhaPrincipalEsgotaNoSoloENaHistoria() {
        for (boolean historia : List.of(false, true)) {
            long idPartida = historia ? 761L : 760L;
            var catalogo = new CatalogoCaatinga();
            var jogo = new JogoSoloServico();
            var preparacao = new EstadoPreparacaoPartida(idPartida,
                List.of(copia(catalogo, "prea", "prea-mao"), copia(catalogo, "moco", "moco-mao")),
                List.of(),
                List.of(copia(catalogo, "cascavel", "cascavel-compra"),
                    copia(catalogo, "calango", "calango-compra"),
                    copia(catalogo, "cagado", "cagado-compra")),
                true, 8, 2, EventoClimatico.TEMPO_SECO, "renato",
                historia ? "missao-1" : null, historia ? 40 : 0);

            var inicio = jogo.iniciarPartida(preparacao);

            BlocosModoSoloTest.escolherPrimeiroSeOfertado(jogo, idPartida);
            assertFalse(inicio.baralhoRestante().isEmpty());
            String primeiraCartaDaPilha = inicio.baralhoRestante().getFirst().idDaCopia();

            var descartada = jogo.descartarCarta(idPartida, "prea-mao").orElseThrow();
            assertEquals(1, descartada.descarte().size());
            assertFalse(descartada.baralhoRestante().isEmpty());

            var aposTurno = jogo.encerrarTurno(idPartida).orElseThrow();
            var estado = aposTurno;
            boolean primeiraCompraVerificada = false;
            while (!estado.baralhoRestante().isEmpty()) {
                String proxima = estado.baralhoRestante().getFirst().idDaCopia();
                estado = jogo.comprarCarta(idPartida).orElseThrow();
                assertTrue(estado.mao().stream().anyMatch(carta -> carta.idDaCopia().equals(proxima)));
                assertEquals(1, estado.descarte().size(), "o descarte não volta enquanto há cartas na pilha principal");
                if (!primeiraCompraVerificada) {
                    assertEquals(primeiraCartaDaPilha, proxima);
                    primeiraCompraVerificada = true;
                }
            }
            var segundaCompra = jogo.comprarCarta(idPartida).orElseThrow();
            assertTrue(segundaCompra.mao().stream()
                .anyMatch(carta -> carta.idDaCopia().equals("prea-mao")), "a compra recicla o descarte depois de esgotar a pilha principal");
            assertTrue(segundaCompra.descarte().isEmpty());
            assertTrue(aposTurno.turnoNoBloco() > 1);
        }
    }

    @Test
    void cartasTrocadasEntramNoDescarteEPodemSerRecicladasSeCompraEstiverVazia() {
        var catalogo = new CatalogoCaatinga();
        var jogo = new JogoSoloServico();
        long idPartida = 762L;
        var inicio = jogo.iniciarPartida(new EstadoPreparacaoPartida(idPartida,
            List.of(copia(catalogo, "prea", "prea-trocado"), copia(catalogo, "moco", "moco-trocado")),
            List.of(), List.of(), true, 5, 2, EventoClimatico.TEMPO_SECO,
            "renato", "missao-1", 40));
        assertTrue(inicio.baralhoRestante().isEmpty());

        var trocada = jogo.trocarCartas(idPartida, List.of("prea-trocado", "moco-trocado")).orElseThrow();
        assertEquals(1, trocada.mao().size());
        assertTrue(List.of("prea-trocado", "moco-trocado").contains(trocada.mao().getFirst().idDaCopia()));
        assertEquals(1, trocada.baralhoRestante().size());
        assertTrue(trocada.descarte().isEmpty());
    }

    @Test
    void descarteNaoVoltaAoBaralhoNaViradaDoBlocoEnquantoHaCartasNaPilha() {
        var catalogo = new CatalogoCaatinga();
        var jogo = new JogoSoloServico();
        long idPartida = 763L;
        var baralho = java.util.stream.IntStream.range(0, 20)
            .mapToObj(indice -> copia(catalogo, "calango", "calango-compra-" + indice))
            .toList();
        var estado = jogo.iniciarPartida(new EstadoPreparacaoPartida(idPartida,
            List.of(copia(catalogo, "prea", "prea-descartado"), copia(catalogo, "moco", "moco-mao")),
            List.of(), baralho, true, 8, 2, null, null, null, 0));
        BlocosModoSoloTest.escolherPrimeiroSeOfertado(jogo, idPartida);
        estado = jogo.descartarCarta(idPartida, "prea-descartado").orElseThrow();
        String idDescartado = estado.descarte().getFirst().idDaCopia();

        while (estado.blocoAtual() == 1) {
            estado = jogo.encerrarTurno(idPartida).orElseThrow();
        }

        assertTrue(estado.descarte().stream().anyMatch(copia -> copia.idDaCopia().equals(idDescartado)));
        assertFalse(estado.baralhoRestante().stream().anyMatch(copia -> copia.idDaCopia().equals(idDescartado)));
    }
}
