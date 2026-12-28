package br.com.ecossistemas.controlador;

import br.com.ecossistemas.dto.EscolhaCartasIniciaisRequest;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.GetMapping;
import br.com.ecossistemas.dto.VisaoPreparacaoJogador;
import br.com.ecossistemas.servico.PartidaServico;
import br.com.ecossistemas.servico.PreparacaoPartidaServico;

@RestController
@RequestMapping("/api/partidas")
public class PreparacaoPartidaControlador {

    private final PartidaServico partidaServico;
    private final PreparacaoPartidaServico preparacaoPartidaServico;

    public PreparacaoPartidaControlador(
        PartidaServico partidaServico,
        PreparacaoPartidaServico preparacaoPartidaServico
    ) {
        this.partidaServico = partidaServico;
        this.preparacaoPartidaServico = preparacaoPartidaServico;
    }

    @PostMapping("/{idPartida}/preparacao")
    public ResponseEntity<Void> iniciarPreparacao(
        @PathVariable Long idPartida
    ) {
        if (partidaServico.buscarPorId(idPartida).isEmpty()) {
            return ResponseEntity.notFound().build();
        }

        preparacaoPartidaServico.iniciarPreparacao(idPartida);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/{idPartida}/preparacao/jogador/{numeroJogador}")
    public ResponseEntity<VisaoPreparacaoJogador> buscarVisaoJogador(
        @PathVariable Long idPartida,
        @PathVariable int numeroJogador
    ) {
        return ResponseEntity.of(
            preparacaoPartidaServico.buscarVisaoJogador(
                idPartida,
                numeroJogador
            )
        );
    }

    @PostMapping("/{idPartida}/preparacao/escolha-inicial")
    public ResponseEntity<VisaoPreparacaoJogador> confirmarEscolhaInicial(
        @PathVariable Long idPartida,
        @RequestBody EscolhaCartasIniciaisRequest requisicao
    ) {
        try {
            return ResponseEntity.of(
                preparacaoPartidaServico.confirmarEscolhaInicial(
                    idPartida,
                    requisicao.idsCartasSelecionadas()
                )
            );
        } catch (IllegalArgumentException erro) {
            return ResponseEntity.badRequest().build();
        }
    }
}