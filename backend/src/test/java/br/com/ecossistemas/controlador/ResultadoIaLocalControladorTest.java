package br.com.ecossistemas.controlador;

import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class ResultadoIaLocalControladorTest {
    @Test void aceitaEstatisticaSemTratarComoPontuacaoCompetitiva() {
        assertTrue(ResultadoIaLocalControlador.valido(new ResultadoIaLocalControlador.Resultado(
            "conta", "123e4567-e89b-12d3-a456-426614174000", null, "dificil", "jogador", 100, 90, 1)));
    }
    @Test void rejeitaResultadoIncompletoOuVersaoDesconhecida() {
        assertFalse(ResultadoIaLocalControlador.valido(null));
        assertFalse(ResultadoIaLocalControlador.valido(new ResultadoIaLocalControlador.Resultado(
            "conta", "invalido", null, "dificil", "jogador", 100, 90, 1)));
        assertFalse(ResultadoIaLocalControlador.valido(new ResultadoIaLocalControlador.Resultado(
            "conta", "123e4567-e89b-12d3-a456-426614174000", null, "dificil", "jogador", 100, 90, 2)));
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
        var autorizacoes = proxy(br.com.ecossistemas.repositorio.AutorizacaoDueloIaRepositorio.class, (p,m,a) -> null);
        var controlador = new ResultadoIaLocalControlador(resultados, contas, autorizacoes);
        var semSessao = proxy(jakarta.servlet.http.HttpServletRequest.class, (p,m,a) -> null);
        var dados = new ResultadoIaLocalControlador.Resultado("B", "123e4567-e89b-12d3-a456-426614174000", null, "dificil", "jogador", 20, 10, 1);
        assertEquals(401, controlador.registrar(dados, semSessao).getStatusCode().value());
        var sessao = proxy(jakarta.servlet.http.HttpSession.class, (p,m,a) -> "A");
        var request = proxy(jakarta.servlet.http.HttpServletRequest.class, (p,m,a) -> sessao);
        assertEquals(403, controlador.registrar(dados, request).getStatusCode().value());
    }
    @Test void reenvioDaMesmaPartidaNaoSalvaNovamente() {
        var contas = proxy(br.com.ecossistemas.repositorio.ContaJogadorRepositorio.class, (p,m,a) -> true);
        var salvo = new java.util.concurrent.atomic.AtomicBoolean(false);
        var gravacoes = new java.util.concurrent.atomic.AtomicInteger();
        var resultadoSalvo = new java.util.concurrent.atomic.AtomicReference<br.com.ecossistemas.modelo.ResultadoIaLocal>();
        var resultados = proxy(br.com.ecossistemas.repositorio.ResultadoIaLocalRepositorio.class, (p,m,a) -> {
            if (m.getName().equals("existsById")) return salvo.get();
            if (m.getName().equals("findById")) return java.util.Optional.ofNullable(resultadoSalvo.get());
            if (m.getName().equals("save")) { salvo.set(true); gravacoes.incrementAndGet(); resultadoSalvo.set((br.com.ecossistemas.modelo.ResultadoIaLocal)a[0]); return a[0]; }
            throw new AssertionError(m.getName());
        });
        var autorizacoes = proxy(br.com.ecossistemas.repositorio.AutorizacaoDueloIaRepositorio.class, (p,m,a) -> null);
        var controlador = new ResultadoIaLocalControlador(resultados, contas, autorizacoes);
        var sessao = proxy(jakarta.servlet.http.HttpSession.class, (p,m,a) -> "A");
        var request = proxy(jakarta.servlet.http.HttpServletRequest.class, (p,m,a) -> sessao);
        var dados = new ResultadoIaLocalControlador.Resultado("A", "123e4567-e89b-12d3-a456-426614174000", null, "dificil", "jogador", 20, 10, 1);
        assertEquals(200, controlador.registrar(dados, request).getStatusCode().value());
        assertEquals(200, controlador.registrar(dados, request).getStatusCode().value());
        assertEquals(1, gravacoes.get());
    }

    @Test void bonusApenasComPasseOnlineEUnicaVez() {
        var contas = proxy(br.com.ecossistemas.repositorio.ContaJogadorRepositorio.class, (p,m,a) -> true);
        var id = "123e4567-e89b-12d3-a456-426614174000";
        var passe = new br.com.ecossistemas.modelo.AutorizacaoDueloIa("passe", "A", "medio", id);
        var autorizacoes = proxy(br.com.ecossistemas.repositorio.AutorizacaoDueloIaRepositorio.class, (p,m,a) -> {
            if (m.getName().equals("findById")) return java.util.Optional.of(passe);
            if (m.getName().equals("save")) return a[0];
            return null;
        });
        var salvo = new java.util.concurrent.atomic.AtomicReference<br.com.ecossistemas.modelo.ResultadoIaLocal>();
        var resultados = proxy(br.com.ecossistemas.repositorio.ResultadoIaLocalRepositorio.class, (p,m,a) -> {
            if (m.getName().equals("existsById")) return false;
            if (m.getName().equals("save")) { salvo.set((br.com.ecossistemas.modelo.ResultadoIaLocal)a[0]); return a[0]; }
            return null;
        });
        var controlador = new ResultadoIaLocalControlador(resultados, contas, autorizacoes);
        var sessao = proxy(jakarta.servlet.http.HttpSession.class, (p,m,a) -> "A");
        var request = proxy(jakarta.servlet.http.HttpServletRequest.class, (p,m,a) -> sessao);
        var dados = new ResultadoIaLocalControlador.Resultado("A", id, "passe", "medio", "jogador", 81, 54, 1);
        var resposta = controlador.registrar(dados, request).getBody();
        assertTrue(resposta.bonusValidado());
        assertEquals(65, resposta.xpGanho());
        assertEquals(44, resposta.moedasGanhas());
        assertEquals(40, resposta.xpPorPontuacao());
        assertEquals(32, resposta.moedasPorPontuacao());
        assertEquals(25, resposta.bonusVitoriaXp());
        assertEquals(12, resposta.bonusVitoriaMoedas());
        assertTrue(passe.isUsada());

        var semPasse = new ResultadoIaLocalControlador.Resultado("A", "123e4567-e89b-12d3-a456-426614174001", null, "divindade", "jogador", 80, 20, 1);
        var offline = controlador.registrar(semPasse, request).getBody();
        assertFalse(offline.bonusValidado());
        assertEquals(0, offline.xpGanho());
        assertEquals(0, offline.moedasGanhas());
    }

    @Test void bonusDeVitoriaUsaOsValoresAprovadosEmCadaDificuldade() {
        int[][] esperados = {{13, 6}, {25, 12}, {43, 18}, {60, 30}};
        String[] dificuldades = {"facil", "medio", "dificil", "divindade"};
        for (int i = 0; i < dificuldades.length; i++) {
            var resposta = registrarVitoriaComPasse(dificuldades[i], i);
            assertTrue(resposta.bonusValidado());
            assertEquals(esperados[i][0], resposta.xpGanho(), dificuldades[i]);
            assertEquals(esperados[i][1], resposta.moedasGanhas(), dificuldades[i]);
            assertEquals(esperados[i][0], resposta.bonusVitoriaXp(), dificuldades[i]);
            assertEquals(esperados[i][1], resposta.bonusVitoriaMoedas(), dificuldades[i]);
            assertEquals(0, resposta.xpPorPontuacao());
            assertEquals(0, resposta.moedasPorPontuacao());
        }
    }

    @Test void derrotaOnlineRecebeRecompensaBaseSemBonusDeVitoria() {
        var contas = proxy(br.com.ecossistemas.repositorio.ContaJogadorRepositorio.class, (p,m,a) -> true);
        var id = "123e4567-e89b-12d3-a456-426614174000";
        var passe = new br.com.ecossistemas.modelo.AutorizacaoDueloIa("passe-derrota", "A", "medio", id);
        var autorizacoes = proxy(br.com.ecossistemas.repositorio.AutorizacaoDueloIaRepositorio.class, (p,m,a) -> {
            if (m.getName().equals("findById")) return java.util.Optional.of(passe);
            return a == null || a.length == 0 ? null : a[0];
        });
        var resultados = proxy(br.com.ecossistemas.repositorio.ResultadoIaLocalRepositorio.class, (p,m,a) ->
            m.getName().equals("save") ? a[0] : false);
        var controlador = new ResultadoIaLocalControlador(resultados, contas, autorizacoes);
        var sessao = proxy(jakarta.servlet.http.HttpSession.class, (p,m,a) -> "A");
        var request = proxy(jakarta.servlet.http.HttpServletRequest.class, (p,m,a) -> sessao);
        var dados = new ResultadoIaLocalControlador.Resultado("A", id, "passe-derrota", "medio", "ia", 20, 40, 1);
        var resposta = controlador.registrar(dados, request).getBody();
        assertFalse(resposta.bonusValidado());
        assertEquals(10, resposta.xpGanho());
        assertEquals(8, resposta.moedasGanhas());
        assertEquals(10, resposta.xpPorPontuacao());
        assertEquals(8, resposta.moedasPorPontuacao());
        assertEquals(0, resposta.bonusVitoriaXp());
        assertEquals(0, resposta.bonusVitoriaMoedas());
    }

    private static ResultadoIaLocalControlador.Recompensa registrarVitoriaComPasse(String nivel, int indice) {
        var contas = proxy(br.com.ecossistemas.repositorio.ContaJogadorRepositorio.class, (p,m,a) -> true);
        var id = "123e4567-e89b-12d3-a456-42661417400" + indice;
        var passe = new br.com.ecossistemas.modelo.AutorizacaoDueloIa("passe-" + nivel, "A", nivel, id);
        var autorizacoes = proxy(br.com.ecossistemas.repositorio.AutorizacaoDueloIaRepositorio.class, (p,m,a) -> {
            if (m.getName().equals("findById")) return java.util.Optional.of(passe);
            return a == null || a.length == 0 ? null : a[0];
        });
        var resultados = proxy(br.com.ecossistemas.repositorio.ResultadoIaLocalRepositorio.class, (p,m,a) ->
            m.getName().equals("save") ? a[0] : false);
        var controlador = new ResultadoIaLocalControlador(resultados, contas, autorizacoes);
        var sessao = proxy(jakarta.servlet.http.HttpSession.class, (p,m,a) -> "A");
        var request = proxy(jakarta.servlet.http.HttpServletRequest.class, (p,m,a) -> sessao);
        return controlador.registrar(new ResultadoIaLocalControlador.Resultado("A", id, "passe-" + nivel, nivel,
            "jogador", 0, 0, 1), request).getBody();
    }
}
