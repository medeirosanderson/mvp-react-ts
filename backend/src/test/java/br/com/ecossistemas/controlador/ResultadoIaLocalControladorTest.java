package br.com.ecossistemas.controlador;

import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class ResultadoIaLocalControladorTest {
    @Test void aceitaEstatisticaSemTratarComoPontuacaoCompetitiva() {
        assertTrue(ResultadoIaLocalControlador.valido(new ResultadoIaLocalControlador.Resultado(
            "conta", "123e4567-e89b-12d3-a456-426614174000", "jogador", 100, 90, 1)));
    }
    @Test void rejeitaResultadoIncompletoOuVersaoDesconhecida() {
        assertFalse(ResultadoIaLocalControlador.valido(null));
        assertFalse(ResultadoIaLocalControlador.valido(new ResultadoIaLocalControlador.Resultado(
            "conta", "invalido", "jogador", 100, 90, 1)));
        assertFalse(ResultadoIaLocalControlador.valido(new ResultadoIaLocalControlador.Resultado(
            "conta", "123e4567-e89b-12d3-a456-426614174000", "jogador", 100, 90, 2)));
    }

    @SuppressWarnings("unchecked")
    private static <T> T proxy(Class<T> tipo, java.lang.reflect.InvocationHandler handler) {
        return (T) java.lang.reflect.Proxy.newProxyInstance(tipo.getClassLoader(), new Class<?>[]{tipo}, handler);
    }
    @Test void exigeSessaoEImpedeEnviarResultadoDeOutraConta() {
        var contas = proxy(br.com.ecossistemas.repositorio.ContaJogadorRepositorio.class, (p,m,a) -> true);
        var resultados = proxy(br.com.ecossistemas.repositorio.ResultadoIaLocalRepositorio.class, (p,m,a) -> {
            fail("Não deve acessar os resultados sem autorização"); return null;
        });
        var controlador = new ResultadoIaLocalControlador(resultados, contas);
        var semSessao = proxy(jakarta.servlet.http.HttpServletRequest.class, (p,m,a) -> null);
        var dados = new ResultadoIaLocalControlador.Resultado("B", "123e4567-e89b-12d3-a456-426614174000", "jogador", 20, 10, 1);
        assertEquals(401, controlador.registrar(dados, semSessao).getStatusCode().value());
        var sessao = proxy(jakarta.servlet.http.HttpSession.class, (p,m,a) -> "A");
        var request = proxy(jakarta.servlet.http.HttpServletRequest.class, (p,m,a) -> sessao);
        assertEquals(403, controlador.registrar(dados, request).getStatusCode().value());
    }
    @Test void reenvioDaMesmaPartidaNaoSalvaNovamente() {
        var contas = proxy(br.com.ecossistemas.repositorio.ContaJogadorRepositorio.class, (p,m,a) -> true);
        var salvo = new java.util.concurrent.atomic.AtomicBoolean(false);
        var gravacoes = new java.util.concurrent.atomic.AtomicInteger();
        var resultados = proxy(br.com.ecossistemas.repositorio.ResultadoIaLocalRepositorio.class, (p,m,a) -> {
            if (m.getName().equals("existsById")) return salvo.get();
            if (m.getName().equals("save")) { salvo.set(true); gravacoes.incrementAndGet(); return a[0]; }
            throw new AssertionError(m.getName());
        });
        var controlador = new ResultadoIaLocalControlador(resultados, contas);
        var sessao = proxy(jakarta.servlet.http.HttpSession.class, (p,m,a) -> "A");
        var request = proxy(jakarta.servlet.http.HttpServletRequest.class, (p,m,a) -> sessao);
        var dados = new ResultadoIaLocalControlador.Resultado("A", "123e4567-e89b-12d3-a456-426614174000", "jogador", 20, 10, 1);
        assertEquals(204, controlador.registrar(dados, request).getStatusCode().value());
        assertEquals(204, controlador.registrar(dados, request).getStatusCode().value());
        assertEquals(1, gravacoes.get());
    }
}
