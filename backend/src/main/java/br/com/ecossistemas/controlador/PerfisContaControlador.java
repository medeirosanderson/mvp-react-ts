package br.com.ecossistemas.controlador;

import br.com.ecossistemas.modelo.PerfisConta;
import br.com.ecossistemas.repositorio.ContaJogadorRepositorio;
import br.com.ecossistemas.repositorio.PerfisContaRepositorio;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;
import jakarta.servlet.http.HttpServletRequest;
import java.util.HashSet;
import java.util.Locale;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/conta/perfis")
public class PerfisContaControlador {
    private static final String CHAVE_CONTA_SESSAO = "biosdeck.conta.id";
    private static final int MAX_BYTES = 1_000_000;
    private final PerfisContaRepositorio perfis;
    private final ContaJogadorRepositorio contas;
    private final JsonMapper json;

    public PerfisContaControlador(PerfisContaRepositorio perfis, ContaJogadorRepositorio contas,
            JsonMapper json) {
        this.perfis = perfis; this.contas = contas; this.json = json;
    }

    @GetMapping
    public ResponseEntity<JsonNode> listar(HttpServletRequest request) {
        String contaId = contaAutenticada(request);
        if (contaId == null) return ResponseEntity.status(401).build();
        var guardados = perfis.findById(contaId);
        if (guardados.isEmpty()) {
            var vazio = json.createObjectNode();
            vazio.set("perfis", json.createArrayNode());
            vazio.set("idsExcluidos", json.createArrayNode());
            return ResponseEntity.ok(vazio);
        }
        try {
            JsonNode raiz = json.readTree(guardados.get().getDadosJson());
            if (raiz.isArray()) {
                var legado = json.createObjectNode();
                legado.set("perfis", raiz);
                legado.set("idsExcluidos", json.createArrayNode());
                return ResponseEntity.ok(legado);
            }
            if (!raiz.isObject() || !raiz.path("perfis").isArray() || !raiz.path("idsExcluidos").isArray())
                return ResponseEntity.internalServerError().build();
            return ResponseEntity.ok(raiz);
        } catch (Exception ex) { return ResponseEntity.internalServerError().build(); }
    }

    @PutMapping
    public ResponseEntity<Void> salvar(@RequestBody JsonNode dados, HttpServletRequest request) {
        String contaId = contaAutenticada(request);
        if (contaId == null) return ResponseEntity.status(401).build();
        JsonNode lista = dados != null && dados.isArray() ? dados : dados == null ? null : dados.get("perfis");
        JsonNode idsRecebidos = dados != null && dados.isObject() ? dados.get("idsExcluidos") : null;
        if (dados == null || dados.toString().length() > MAX_BYTES || !valido(lista) || !idsExcluidosValidos(idsRecebidos))
            return ResponseEntity.badRequest().build();
        var idsExcluidos = new HashSet<String>();
        if (idsRecebidos != null) idsRecebidos.forEach(id -> idsExcluidos.add(id.asText()));
        var perfisAtivos = json.createArrayNode();
        lista.forEach(perfil -> { if (!idsExcluidos.contains(texto(perfil, "id"))) perfisAtivos.add(perfil); });
        var snapshot = json.createObjectNode();
        snapshot.set("perfis", perfisAtivos);
        var ids = json.createArrayNode();
        idsExcluidos.forEach(ids::add);
        snapshot.set("idsExcluidos", ids);
        var atual = perfis.findById(contaId).orElse(null);
        String conteudo = json.writeValueAsString(snapshot);
        if (atual == null) perfis.save(new PerfisConta(contaId, conteudo));
        else { atual.atualizar(conteudo); perfis.save(atual); }
        return ResponseEntity.noContent().build();
    }

    private boolean valido(JsonNode dados) {
        if (dados == null || !dados.isArray() || dados.size() > 5 || dados.toString().length() > MAX_BYTES) return false;
        var ids = new HashSet<String>();
        var nomes = new HashSet<String>();
        for (JsonNode perfil : dados) {
            if (!perfil.isObject()) return false;
            String id = texto(perfil, "id"), nome = texto(perfil, "nome");
            if (id == null || id.length() > 80 || nome == null || nome.length() < 3 || nome.length() > 24) return false;
            if (!ids.add(id) || !nomes.add(nome.trim().toLowerCase(Locale.ROOT))) return false;
            if (!perfil.path("avatar").canConvertToInt() || perfil.path("avatar").asInt() < 0 || perfil.path("avatar").asInt() > 24) return false;
            if (!perfil.path("xp").canConvertToLong() || perfil.path("xp").asLong() < 0) return false;
            if (perfil.has("moedas") && (!perfil.path("moedas").canConvertToLong() || perfil.path("moedas").asLong() < 0)) return false;
        }
        return true;
    }
    private boolean idsExcluidosValidos(JsonNode ids) {
        if (ids == null) return true;
        if (!ids.isArray() || ids.size() > 5000) return false;
        var unicos = new HashSet<String>();
        for (JsonNode id : ids) {
            if (!id.isTextual() || id.asText().isBlank() || id.asText().length() > 80 || !unicos.add(id.asText())) return false;
        }
        return true;
    }
    private String texto(JsonNode n, String campo) {
        JsonNode valor = n.get(campo);
        return valor != null && valor.isTextual() ? valor.asText().trim() : null;
    }
    private String contaAutenticada(HttpServletRequest request) {
        var sessao = request.getSession(false);
        if (sessao == null || !(sessao.getAttribute(CHAVE_CONTA_SESSAO) instanceof String contaId)
                || !contas.existsById(contaId)) return null;
        return contaId;
    }
}
