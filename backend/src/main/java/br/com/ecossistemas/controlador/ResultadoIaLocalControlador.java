package br.com.ecossistemas.controlador;

import br.com.ecossistemas.modelo.ResultadoIaLocal;
import br.com.ecossistemas.repositorio.ResultadoIaLocalRepositorio;
import br.com.ecossistemas.repositorio.ContaJogadorRepositorio;
import jakarta.servlet.http.HttpServletRequest;
import java.util.Set;
import java.util.UUID;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/conta/resultados-ia")
public class ResultadoIaLocalControlador {
    private final ResultadoIaLocalRepositorio resultados;
    private final ContaJogadorRepositorio contas;
    public ResultadoIaLocalControlador(ResultadoIaLocalRepositorio resultados, ContaJogadorRepositorio contas) {
        this.resultados = resultados; this.contas = contas;
    }
    public record Resultado(String contaId, String id, String vencedor, Integer pontosJogador, Integer pontosIa, Integer versao) {}
    @PostMapping
    public ResponseEntity<Void> registrar(@RequestBody Resultado dados, HttpServletRequest request) {
        var sessao = request.getSession(false);
        if (sessao == null || !(sessao.getAttribute("biosdeck.conta.id") instanceof String contaId)
            || !contas.existsById(contaId)) return ResponseEntity.status(401).build();
        if (dados != null && !contaId.equals(dados.contaId())) return ResponseEntity.status(403).build();
        if (!valido(dados)) return ResponseEntity.badRequest().build();
        String id = contaId + ":" + dados.id();
        // A chave composta torna as tentativas de reenvio idempotentes. Sem recompensas ou ranking.
        if (!resultados.existsById(id)) resultados.save(new ResultadoIaLocal(contaId, dados.id(), dados.vencedor(),
            dados.pontosJogador(), dados.pontosIa(), dados.versao()));
        return ResponseEntity.noContent().build();
    }
    public static boolean valido(Resultado dados) {
        if (dados == null || dados.id() == null || dados.vencedor() == null || dados.pontosJogador() == null
            || dados.pontosIa() == null || dados.versao() == null) return false;
        try { if (!UUID.fromString(dados.id()).toString().equals(dados.id())) return false; }
        catch (IllegalArgumentException ex) { return false; }
        return dados.versao() == 1 && Set.of("jogador", "ia", "empate").contains(dados.vencedor())
            && Math.abs((long) dados.pontosJogador()) <= 1000000 && Math.abs((long) dados.pontosIa()) <= 1000000;
    }
}
