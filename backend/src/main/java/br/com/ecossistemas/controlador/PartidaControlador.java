package br.com.ecossistemas.controlador;

import br.com.ecossistemas.dto.CriarPartidaRequest;
import br.com.ecossistemas.modelo.Partida;
import br.com.ecossistemas.servico.PartidaServico;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.DeleteMapping;
import br.com.ecossistemas.servico.JogoSoloServico;

@RestController
@RequestMapping("/api/partidas")
public class PartidaControlador {

    private final PartidaServico partidaServico;
    private final br.com.ecossistemas.servico.PreparacaoPartidaServico preparacao;
    private final JogoSoloServico jogoSoloServico;

    public PartidaControlador(PartidaServico partidaServico, br.com.ecossistemas.servico.PreparacaoPartidaServico preparacao,
        JogoSoloServico jogoSoloServico) {
        this.partidaServico = partidaServico;
        this.preparacao = preparacao;
        this.jogoSoloServico = jogoSoloServico;
    }

    @PostMapping
    public Partida criar(@RequestBody CriarPartidaRequest requisicao) {
        if (requisicao == null || requisicao.nomeJogador() == null || requisicao.nomeJogador().isBlank())
            throw new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.BAD_REQUEST, "Informe o nome do jogador.");
        try {
            var cartas = requisicao.cartasPresetSolo() == null ? null : preparacao.montarPresetSolo(requisicao.cartasPresetSolo());
            Partida partida = partidaServico.criarPartida(requisicao.nomeJogador());
            if (cartas != null) preparacao.iniciarPreparacaoSolo(partida.getId(), cartas);
            return partida;
        } catch (IllegalArgumentException erro) {
            throw new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.BAD_REQUEST, erro.getMessage());
        }
    }

    @GetMapping("/{id}")
    public ResponseEntity<Partida> buscarPorId(@PathVariable Long id) {
        return ResponseEntity.of(partidaServico.buscarPorId(id));
    }

    @DeleteMapping("/{id}/solo")
    public ResponseEntity<Void> abandonarSolo(@PathVariable Long id) {
        if (partidaServico.buscarPorId(id).isEmpty()) return ResponseEntity.notFound().build();
        preparacao.abandonarPartida(id);
        jogoSoloServico.abandonarPartida(id);
        partidaServico.excluir(id);
        return ResponseEntity.noContent().build();
    }
}
