package br.com.ecossistemas.controlador;

import br.com.ecossistemas.modelo.PerfisConta;
import br.com.ecossistemas.repositorio.ContaJogadorRepositorio;
import br.com.ecossistemas.repositorio.PerfisContaRepositorio;
import tools.jackson.databind.json.JsonMapper;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import java.util.HashMap;
import java.util.Map;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class PerfisContaControladorTest {
    @SuppressWarnings("unchecked")
    private static <T> T proxy(Class<T> tipo, java.lang.reflect.InvocationHandler handler) {
        return (T) java.lang.reflect.Proxy.newProxyInstance(tipo.getClassLoader(), new Class<?>[]{tipo}, handler);
    }

    private static HttpServletRequest request(String contaId) {
        HttpSession sessao = proxy(HttpSession.class, (p, m, a) -> m.getName().equals("getAttribute") ? contaId : null);
        return proxy(HttpServletRequest.class, (p, m, a) -> m.getName().equals("getSession") ? sessao : null);
    }

    @Test void exigeUmaSessaoAutenticadaParaLerOuGravar() {
        var contas = proxy(ContaJogadorRepositorio.class, (p, m, a) -> true);
        var perfis = proxy(PerfisContaRepositorio.class, (p, m, a) -> { fail("Repositório não deve ser acessado sem sessão"); return null; });
        var controlador = new PerfisContaControlador(perfis, contas, JsonMapper.builder().build());
        var semSessao = proxy(HttpServletRequest.class, (p, m, a) -> null);
        assertEquals(401, controlador.listar(semSessao).getStatusCode().value());
        assertEquals(401, controlador.salvar(JsonMapper.builder().build().createArrayNode(), semSessao).getStatusCode().value());
    }

    @Test void gravaEDevolveOsPerfisIsoladosPeloIdDaConta() throws Exception {
        Map<String, PerfisConta> banco = new HashMap<>();
        var perfis = proxy(PerfisContaRepositorio.class, (p, m, a) -> switch (m.getName()) {
            case "findById" -> Optional.ofNullable(banco.get((String) a[0]));
            case "save" -> { PerfisConta registro = (PerfisConta) a[0]; banco.put(registro.getContaId(), registro); yield registro; }
            default -> throw new AssertionError(m.getName());
        });
        ContaJogadorRepositorio contas = proxy(ContaJogadorRepositorio.class, (p, m, a) -> true);
        var controlador = new PerfisContaControlador(perfis, contas, JsonMapper.builder().build());
        var dados = JsonMapper.builder().build().readTree("[{\"id\":\"perfil-a\",\"nome\":\"Carcará\",\"avatar\":0,\"xp\":42,\"baralho\":\"Bosque\"}]");
        assertEquals(204, controlador.salvar(dados, request("conta-a")).getStatusCode().value());
        assertEquals(1, controlador.listar(request("conta-a")).getBody().get("perfis").size());
        assertTrue(controlador.listar(request("conta-b")).getBody().get("perfis").isEmpty());
    }

    @Test void rejeitaListaAcimaDoLimiteEPerfisDuplicados() throws Exception {
        var perfis = proxy(PerfisContaRepositorio.class, (p, m, a) -> Optional.empty());
        var contas = proxy(ContaJogadorRepositorio.class, (p, m, a) -> true);
        var controlador = new PerfisContaControlador(perfis, contas, JsonMapper.builder().build());
        var json = JsonMapper.builder().build();
        var seis = json.readTree("[{\"id\":\"1\",\"nome\":\"Perfil 1\",\"avatar\":0,\"xp\":0},{\"id\":\"2\",\"nome\":\"Perfil 2\",\"avatar\":0,\"xp\":0},{\"id\":\"3\",\"nome\":\"Perfil 3\",\"avatar\":0,\"xp\":0},{\"id\":\"4\",\"nome\":\"Perfil 4\",\"avatar\":0,\"xp\":0},{\"id\":\"5\",\"nome\":\"Perfil 5\",\"avatar\":0,\"xp\":0},{\"id\":\"6\",\"nome\":\"Perfil 6\",\"avatar\":0,\"xp\":0}]");
        var duplicado = json.readTree("[{\"id\":\"x\",\"nome\":\"Carcará\",\"avatar\":0,\"xp\":0},{\"id\":\"y\",\"nome\":\"carcará\",\"avatar\":0,\"xp\":0}]");
        assertEquals(400, controlador.salvar(seis, request("conta-a")).getStatusCode().value());
        assertEquals(400, controlador.salvar(duplicado, request("conta-a")).getStatusCode().value());
    }

    @Test void memorizaExclusoesParaNaoRestaurarPerfilRemovidoEmOutroDispositivo() throws Exception {
        Map<String, PerfisConta> banco = new HashMap<>();
        var perfis = proxy(PerfisContaRepositorio.class, (p, m, a) -> switch (m.getName()) {
            case "findById" -> Optional.ofNullable(banco.get((String) a[0]));
            case "save" -> { PerfisConta registro = (PerfisConta) a[0]; banco.put(registro.getContaId(), registro); yield registro; }
            default -> throw new AssertionError(m.getName());
        });
        var controlador = new PerfisContaControlador(perfis, proxy(ContaJogadorRepositorio.class, (p, m, a) -> true), JsonMapper.builder().build());
        var dados = JsonMapper.builder().build().readTree("{\"perfis\":[{\"id\":\"perfil-a\",\"nome\":\"Carcará\",\"avatar\":0,\"xp\":42}],\"idsExcluidos\":[\"perfil-a\"]}");
        assertEquals(204, controlador.salvar(dados, request("conta-a")).getStatusCode().value());
        var salvo = controlador.listar(request("conta-a")).getBody();
        assertTrue(salvo.get("perfis").isEmpty());
        assertEquals("perfil-a", salvo.get("idsExcluidos").get(0).asText());
    }
}
