package br.com.ecossistemas.controlador;

import br.com.ecossistemas.modelo.ResultadoIaLocal;
import br.com.ecossistemas.modelo.AutorizacaoDueloIa;
import br.com.ecossistemas.repositorio.ResultadoIaLocalRepositorio;
import br.com.ecossistemas.repositorio.AutorizacaoDueloIaRepositorio;
import br.com.ecossistemas.repositorio.ContaJogadorRepositorio;
import jakarta.servlet.http.HttpServletRequest;
import java.util.Set;
import java.util.UUID;
import java.time.Duration;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/conta/resultados-ia")
public class ResultadoIaLocalControlador {
    private final ResultadoIaLocalRepositorio resultados;
    private final ContaJogadorRepositorio contas;
    private final AutorizacaoDueloIaRepositorio autorizacoes;
    public ResultadoIaLocalControlador(ResultadoIaLocalRepositorio resultados, ContaJogadorRepositorio contas,
            AutorizacaoDueloIaRepositorio autorizacoes) {
        this.resultados = resultados; this.contas = contas; this.autorizacoes = autorizacoes;
    }
    public record Resultado(String contaId, String id, String autorizacaoId, String dificuldade, String vencedor,
            Integer pontosJogador, Integer pontosIa, Integer versao) {}
    public record Autorizacao(String dificuldade, String partidaId) {}
    public record Passe(String id) {}
    public record Recompensa(String partidaId, String dificuldade, String vencedor, int pontosJogador, int pontosIa,
            boolean bonusValidado, int xpGanho, int moedasGanhas, int xpPorPontuacao, int moedasPorPontuacao,
            int bonusVitoriaXp, int bonusVitoriaMoedas, java.time.Instant recebidoEm) {}
    @PostMapping("/autorizacoes")
    public ResponseEntity<Passe> autorizar(@RequestBody Autorizacao dados, HttpServletRequest request) {
        String contaId = contaAutenticada(request);
        if (contaId == null) return ResponseEntity.status(401).build();
        if (dados == null || !dificuldadeValida(dados.dificuldade()) || !uuidValido(dados.partidaId())) return ResponseEntity.badRequest().build();
        var passe = new AutorizacaoDueloIa(UUID.randomUUID().toString(), contaId, dados.dificuldade(), dados.partidaId());
        autorizacoes.save(passe);
        return ResponseEntity.ok(new Passe(passe.getId()));
    }
    @PostMapping
    @Transactional
    public ResponseEntity<Recompensa> registrar(@RequestBody Resultado dados, HttpServletRequest request) {
        String contaId = contaAutenticada(request);
        if (contaId == null) return ResponseEntity.status(401).build();
        if (dados != null && !contaId.equals(dados.contaId())) return ResponseEntity.status(403).build();
        if (!valido(dados)) return ResponseEntity.badRequest().build();
        String id = contaId + ":" + dados.id();
        if (resultados.existsById(id)) return ResponseEntity.ok(resposta(resultados.findById(id).orElseThrow()));
        boolean passeValido = false;
        AutorizacaoDueloIa passe = null;
        if (dados.autorizacaoId() != null) {
            passe = autorizacoes.findById(dados.autorizacaoId()).orElse(null);
            passeValido = passe != null && passe.getContaId().equals(contaId) && !passe.isUsada()
                && passe.getDificuldade().equals(dados.dificuldade()) && passe.getPartidaId().equals(dados.id())
                && !Duration.between(passe.getCriadaEm(), java.time.Instant.now()).isNegative()
                && Duration.between(passe.getCriadaEm(), java.time.Instant.now()).toDays() <= 30;
        }
        boolean bonusValidado = passeValido && dados.vencedor().equals("jogador");
        int xpPorPontuacao = passeValido ? (Math.max(0, dados.pontosJogador()) / 10) * 5 : 0;
        int moedasPorPontuacao = passeValido ? (Math.max(0, dados.pontosJogador()) / 5) * 2 : 0;
        int bonusVitoriaXp = bonusValidado ? xp(dados.dificuldade()) : 0;
        int bonusVitoriaMoedas = bonusValidado ? moedas(dados.dificuldade()) : 0;
        int xp = xpPorPontuacao + bonusVitoriaXp;
        int moedas = moedasPorPontuacao + bonusVitoriaMoedas;
        var salvo = resultados.save(new ResultadoIaLocal(contaId, dados.id(), dados.vencedor(), dados.pontosJogador(),
            dados.pontosIa(), dados.versao(), dados.dificuldade(), bonusValidado, xp, moedas,
            xpPorPontuacao, moedasPorPontuacao, bonusVitoriaXp, bonusVitoriaMoedas));
        if (passeValido) { passe.marcarUsada(); autorizacoes.save(passe); }
        return ResponseEntity.ok(resposta(salvo));
    }
    @GetMapping
    public ResponseEntity<java.util.List<Recompensa>> listar(HttpServletRequest request) {
        String contaId = contaAutenticada(request);
        if (contaId == null) return ResponseEntity.status(401).build();
        var lista = resultados.findByContaIdOrderByRecebidoEmDesc(contaId).stream().limit(10).map(this::resposta).toList();
        return ResponseEntity.ok(lista);
    }
    private Recompensa resposta(ResultadoIaLocal r) {
        return new Recompensa(r.getPartidaId(), r.getDificuldade(), r.getVencedor(), r.getPontosJogador(),
            r.getPontosIa(), r.isBonusValidado(), r.getXpGanho(), r.getMoedasGanhas(), r.getXpPorPontuacao(),
            r.getMoedasPorPontuacao(), r.getBonusVitoriaXp(), r.getBonusVitoriaMoedas(), r.getRecebidoEm());
    }
    private String contaAutenticada(HttpServletRequest request) {
        var sessao = request.getSession(false);
        if (sessao == null || !(sessao.getAttribute("biosdeck.conta.id") instanceof String contaId)
            || !contas.existsById(contaId)) return null;
        return contaId;
    }
    public static boolean dificuldadeValida(String nivel) {
        return nivel != null && Set.of("facil", "medio", "dificil", "divindade").contains(nivel);
    }
    private static int xp(String nivel) { return switch (nivel) { case "facil" -> 13; case "medio" -> 25; case "dificil" -> 43; default -> 60; }; }
    private static int moedas(String nivel) { return switch (nivel) { case "facil" -> 6; case "medio" -> 12; case "dificil" -> 18; default -> 30; }; }
    public static boolean valido(Resultado dados) {
        if (dados == null || dados.id() == null || dados.vencedor() == null || dados.dificuldade() == null || dados.pontosJogador() == null
            || dados.pontosIa() == null || dados.versao() == null) return false;
        if (!uuidValido(dados.id())) return false;
        return dados.versao() == 1 && dificuldadeValida(dados.dificuldade()) && Set.of("jogador", "ia", "empate").contains(dados.vencedor())
            && Math.abs((long) dados.pontosJogador()) <= 1000000 && Math.abs((long) dados.pontosIa()) <= 1000000;
    }
    private static boolean uuidValido(String id) {
        try { return id != null && UUID.fromString(id).toString().equals(id); }
        catch (IllegalArgumentException ex) { return false; }
    }
}
