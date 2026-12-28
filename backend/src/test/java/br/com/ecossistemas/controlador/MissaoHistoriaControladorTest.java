package br.com.ecossistemas.controlador;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.Test;

class MissaoHistoriaControladorTest {
    @Test
    void mantemConfiguracaoDeTodasAsMissoesDaCampanha() {
        assertEquals(19, MissaoHistoriaControlador.quantidadeMissoesConfiguradas());
        for (int numero = 1; numero <= 19; numero++) {
            assertTrue(MissaoHistoriaControlador.possuiConfiguracao("missao-" + numero),
                "missao-" + numero + " deve ter configuração");
        }
        assertEquals(40, MissaoHistoriaControlador.limiteTurnosConfigurado("missao-13"));
        assertEquals(30, MissaoHistoriaControlador.limiteTurnosConfigurado("missao-2"));
        assertEquals(30, MissaoHistoriaControlador.limiteTurnosConfigurado("missao-3"));
        assertEquals(30, MissaoHistoriaControlador.limiteTurnosConfigurado("missao-5"));
        assertEquals(30, MissaoHistoriaControlador.limiteTurnosConfigurado("missao-10"));
    }
}
