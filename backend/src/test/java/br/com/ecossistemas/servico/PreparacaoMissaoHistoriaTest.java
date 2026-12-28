package br.com.ecossistemas.servico;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import br.com.ecossistemas.catalogo.CatalogoCaatinga;
import br.com.ecossistemas.modelo.EventoClimatico;
import java.util.Map;
import org.junit.jupiter.api.Test;
import br.com.ecossistemas.modelo.EstadoPreparacaoPartida;
import java.util.List;

class PreparacaoMissaoHistoriaTest {
    @Test
    void preparacaoSoloIniciaComCincoEnergiasEDireitoAEscolherTresCartas() {
        var catalogo = new CatalogoCaatinga();
        var cartas = catalogo.listarCartas().stream().limit(30)
            .map(carta -> new br.com.ecossistemas.modelo.CartaDoBaralho(carta.id() + "-1", carta)).toList();
        var preparacao = new PreparacaoPartidaServico(null, new JogoSoloServico(), catalogo);

        var estado = preparacao.iniciarPreparacaoSolo(903L, cartas);

        assertEquals(5, estado.energiaInicial());
        assertEquals(3, estado.quantidadeEscolhas());
        assertEquals(2, estado.maoInicial().size());
        assertEquals(5, estado.fileira().size());
    }

    @Test
    void cadeiaDoRioGaranteTrairaNaMaoMesmoSeFoiRemovidaDoBaralho() {
        var preparacao = new PreparacaoPartidaServico(null, new JogoSoloServico(), new CatalogoCaatinga());
        var estado = preparacao.iniciarPreparacaoHistoria(901L,
            Map.of("mandacaru", 2, "moco", 2, "calango", 2, "prea", 1,
                "piau", 1, "curimata-pacu", 1),
            "renato", 5, 2, EventoClimatico.TEMPO_SECO, "missao-13", 40);

        assertTrue(estado.maoInicial().stream().anyMatch(copia -> "traira".equals(copia.carta().id())));
        assertEquals(2, estado.maoInicial().size());
        assertEquals(5, estado.fileira().size());
        assertEquals(40, estado.limiteTurnosMissao());
        assertEquals(2, contarCarta(estado, "piau"));
        assertEquals(2, contarCarta(estado, "curimata-pacu"));

        var outraMissao = preparacao.iniciarPreparacaoHistoria(902L,
            Map.of("mandacaru", 2, "moco", 2, "calango", 2, "prea", 1,
                "piau", 1, "curimata-pacu", 1),
            "potira", 5, 2, EventoClimatico.TEMPO_SECO, "missao-12", 30);
        assertEquals(1, contarCarta(outraMissao, "piau"));
        assertEquals(1, contarCarta(outraMissao, "curimata-pacu"));
    }

    private long contarCarta(EstadoPreparacaoPartida estado, String idCarta) {
        return List.of(estado.maoInicial(), estado.fileira(), estado.baralhoRestante()).stream()
            .flatMap(List::stream)
            .filter(copia -> idCarta.equals(copia.carta().id()))
            .count();
    }

}
