package br.com.ecossistemas.servico;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.Test;

class PoliticaSenhaContaTest {
    @Test
    void aceitaSenhaMinimaComMaiusculaNumeroESimbolo() {
        assertTrue(PoliticaSenhaConta.atende("Bioma#24"));
    }

    @Test
    void rejeitaSenhaQueNaoCumpreTamanhoOuComposicao() {
        assertFalse(PoliticaSenhaConta.atende("Bioma#2"));
        assertFalse(PoliticaSenhaConta.atende("bioma#24"));
        assertFalse(PoliticaSenhaConta.atende("Bioma#xy"));
        assertFalse(PoliticaSenhaConta.atende("Bioma2024"));
        assertFalse(PoliticaSenhaConta.atende("B" + "a".repeat(126) + "#2"));
        assertFalse(PoliticaSenhaConta.atende(null));
    }
}
