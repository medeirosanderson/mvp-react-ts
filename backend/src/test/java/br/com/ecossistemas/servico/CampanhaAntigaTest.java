package br.com.ecossistemas.servico;

import br.com.ecossistemas.catalogo.CatalogoCaatinga;
import br.com.ecossistemas.modelo.CampanhaSalva;
import br.com.ecossistemas.repositorio.CampanhaSalvaRepositorio;
import java.time.Instant;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;
import java.lang.reflect.Proxy;

class CampanhaAntigaTest {
    @Test
    void campanhaComCincoMissoesConcluidasLiberaASerraAoCarregar() {
        var ids = Set.of("missao-1", "missao-2", "missao-3", "missao-4", "missao-5");
        var antiga = new CampanhaSalva(1, "Campanha antiga", Instant.now(), 150,
            ids, ids, Set.of(), Set.of(), Map.of(), Map.of());
        var repositorio = (CampanhaSalvaRepositorio) Proxy.newProxyInstance(
            CampanhaSalvaRepositorio.class.getClassLoader(), new Class<?>[]{CampanhaSalvaRepositorio.class},
            (proxy, metodo, argumentos) -> {
                if (metodo.getName().equals("findById")) return Optional.of(antiga);
                throw new UnsupportedOperationException(metodo.getName());
            });
        var resposta = new CampanhaSalvaServico(repositorio, new CatalogoCaatinga()).buscar(1);
        assertTrue(resposta.missoesLiberadas().contains("missao-6"));
        assertFalse(resposta.missoesLiberadas().contains("missao-7"));
        assertEquals(150, resposta.pontosPesquisa());
    }
}
