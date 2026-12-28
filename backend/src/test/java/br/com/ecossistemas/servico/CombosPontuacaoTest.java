package br.com.ecossistemas.servico;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.Set;
import org.junit.jupiter.api.Test;

class CombosPontuacaoTest {
    @Test
    void nenhumaCartaTemMaisDeDoisParceirosDeComboEspecifico() {
        CombosPontuacao.parceiros().forEach((carta, parceiros) ->
            assertTrue(parceiros.size() <= 2, carta + " excede o limite de dois parceiros"));
        CombosPontuacao.parceiros().forEach((carta, parceiros) -> parceiros.forEach(parceiro ->
            assertTrue(CombosPontuacao.parceiros().getOrDefault(parceiro, java.util.List.of()).contains(carta),
                "o par " + carta + " + " + parceiro + " precisa ser recíproco")));
    }

    @Test
    void umaCartaNaoPodeAtivarMaisDeDoisParesNoEcossistema() {
        var pares = new java.util.LinkedHashMap<String, java.util.Set<String>>();

        assertTrue(CombosPontuacao.adicionarPar(pares, "moco", "xique-xique"));
        assertTrue(CombosPontuacao.adicionarPar(pares, "moco", "facheiro"));
        assertFalse(CombosPontuacao.adicionarPar(pares, "moco", "catingueira"));
        assertEquals(2, pares.get("moco").size());
    }

    @Test
    void cartaComDoisParceirosRecebeUmPontoPorCadaParAtivo() {
        var bonus = CombosPontuacao.calcular(Set.of("jacucaca", "juazeiro", "mandacaru"));

        assertEquals(2, bonus.get("jacucaca"));
        assertEquals(1, bonus.get("juazeiro"));
        assertEquals(1, bonus.get("mandacaru"));
    }

    @Test
    void cartaComUmParceiroRecebeDoisPontos() {
        var bonus = CombosPontuacao.calcular(Set.of("quati", "umbuzeiro"));

        assertEquals(2, bonus.get("quati"));
        assertEquals(1, bonus.get("umbuzeiro"));
    }

    @Test
    void maoPeladaEAbelhaNaoMantemOsParesRemovidos() {
        assertTrue(CombosPontuacao.parceiros().getOrDefault("mao-pelada", java.util.List.of()).isEmpty());
        assertTrue(CombosPontuacao.parceiros().getOrDefault("abelha-jandaira", java.util.List.of()).stream()
            .noneMatch("morcego-beija-flor"::equals));
        assertFalse(CombosPontuacao.parceiros().getOrDefault("morcego-beija-flor", java.util.List.of())
            .contains("abelha-jandaira"));
    }
}
