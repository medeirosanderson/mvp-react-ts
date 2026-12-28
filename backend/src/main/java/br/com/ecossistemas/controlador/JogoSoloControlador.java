package br.com.ecossistemas.controlador;

import br.com.ecossistemas.dto.BaixarCartaRequest;
import br.com.ecossistemas.dto.DescartarCartaRequest;
import br.com.ecossistemas.dto.AlimentarPredadorRequest;
import br.com.ecossistemas.dto.ResolverTrocaClimaticaRequest;
import br.com.ecossistemas.dto.RemoverCartaCampoRequest;
import br.com.ecossistemas.dto.MoverCartaCampoRequest;
import br.com.ecossistemas.modelo.EstadoJogoSolo;
import br.com.ecossistemas.servico.JogoSoloServico;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/partidas")
public class JogoSoloControlador {

    private final JogoSoloServico jogoSoloServico;

    public JogoSoloControlador(JogoSoloServico jogoSoloServico) {
        this.jogoSoloServico = jogoSoloServico;
    }

    @GetMapping("/{idPartida}/jogo-solo")
    public ResponseEntity<EstadoJogoSolo> buscarEstado(
        @PathVariable Long idPartida
    ) {
        return ResponseEntity.of(
            jogoSoloServico.buscarEstado(idPartida)
        );
    }

    public record EscolhaObjetivo(String objetivoId) {}

    @PostMapping("/{idPartida}/jogo-solo/escolher-objetivo")
    public ResponseEntity<EstadoJogoSolo> escolherObjetivo(
        @PathVariable Long idPartida, @RequestBody EscolhaObjetivo requisicao
    ) {
        try {
            return ResponseEntity.of(jogoSoloServico.escolherDesafio(idPartida, requisicao.objetivoId()));
        } catch (IllegalArgumentException erro) {
            return ResponseEntity.badRequest().build();
        }
    }

    @PostMapping("/{idPartida}/jogo-solo/baixar-carta")
    public ResponseEntity<EstadoJogoSolo> baixarCarta(
        @PathVariable Long idPartida,
        @RequestBody BaixarCartaRequest requisicao
    ) {
        try {
            return ResponseEntity.of(
                jogoSoloServico.baixarCarta(
                    idPartida,
                    requisicao.idDaCopia(), requisicao.posicao()
                )
            );
        } catch (IllegalArgumentException erro) {
            return ResponseEntity.badRequest().build();
        }
    }

    @PostMapping("/{idPartida}/jogo-solo/mover-carta-campo")
    public ResponseEntity<EstadoJogoSolo> moverCartaCampo(
        @PathVariable Long idPartida, @RequestBody MoverCartaCampoRequest requisicao
    ) {
        try {
            return ResponseEntity.of(jogoSoloServico.moverCartaCampo(
                idPartida, requisicao.idCarta(), requisicao.posicao()
            ));
        } catch (IllegalArgumentException erro) {
            return ResponseEntity.badRequest().build();
        }
    }

    @PostMapping("/{idPartida}/jogo-solo/descartar-carta")
    public ResponseEntity<EstadoJogoSolo> descartarCarta(
        @PathVariable Long idPartida,
        @RequestBody DescartarCartaRequest requisicao
    ) {
        try {
            return ResponseEntity.of(
                jogoSoloServico.descartarCarta(
                    idPartida,
                    requisicao.idDaCopia()
                )
            );
        } catch (IllegalArgumentException erro) {
            return ResponseEntity.badRequest().build();
        }
    }

    @PostMapping("/{idPartida}/jogo-solo/remover-carta-campo")
    public ResponseEntity<EstadoJogoSolo> removerCartaCampo(
        @PathVariable Long idPartida,
        @RequestBody RemoverCartaCampoRequest requisicao
    ) {
        try {
            return ResponseEntity.of(
                jogoSoloServico.removerCartaCampo(idPartida, requisicao.idCarta())
            );
        } catch (IllegalArgumentException erro) {
            return ResponseEntity.badRequest().build();
        }
    }

    @PostMapping("/{idPartida}/jogo-solo/comprar-carta")
    public ResponseEntity<EstadoJogoSolo> comprarCarta(
        @PathVariable Long idPartida
    ) {
        try {
            return ResponseEntity.of(
                jogoSoloServico.comprarCarta(idPartida)
            );
        } catch (IllegalArgumentException erro) {
            return ResponseEntity.badRequest().build();
        }
    }

    @PostMapping("/{idPartida}/jogo-solo/escolher-carta-habitat")
    public ResponseEntity<EstadoJogoSolo> escolherCartaHabitat(
        @PathVariable Long idPartida,
        @RequestBody DescartarCartaRequest requisicao
    ) {
        try {
            return ResponseEntity.of(jogoSoloServico.resolverEscolhaHabitat(
                idPartida, requisicao.idDaCopia()
            ));
        } catch (IllegalArgumentException erro) {
            return ResponseEntity.badRequest().build();
        }
    }

    @PostMapping("/{idPartida}/jogo-solo/trocar-cartas")
    public ResponseEntity<EstadoJogoSolo> trocarCartas(
        @PathVariable Long idPartida, @RequestBody ResolverTrocaClimaticaRequest requisicao
    ) {
        try {
            return ResponseEntity.of(jogoSoloServico.trocarCartas(
                idPartida, requisicao.idsDasCopias()
            ));
        } catch (IllegalArgumentException erro) {
            return ResponseEntity.badRequest().build();
        }
    }

    @PostMapping("/{idPartida}/jogo-solo/alimentar-predador")
    public ResponseEntity<EstadoJogoSolo> alimentarPredador(
        @PathVariable Long idPartida,
        @RequestBody AlimentarPredadorRequest requisicao
    ) {
        try {
            return ResponseEntity.of(jogoSoloServico.alimentarPredador(
                idPartida, requisicao.idPredador(), requisicao.idDaPresa()
            ));
        } catch (IllegalArgumentException erro) {
            return ResponseEntity.badRequest().build();
        }
    }

    @PostMapping("/{idPartida}/jogo-solo/resolver-troca-climatica")
    public ResponseEntity<EstadoJogoSolo> resolverTrocaClimatica(
        @PathVariable Long idPartida,
        @RequestBody ResolverTrocaClimaticaRequest requisicao
    ) {
        try {
            return ResponseEntity.of(jogoSoloServico.resolverTrocaClimatica(
                idPartida, requisicao.idsDasCopias()
            ));
        } catch (IllegalArgumentException erro) {
            return ResponseEntity.badRequest().build();
        }
    }

    @PostMapping("/{idPartida}/jogo-solo/conter-incendio")
    public ResponseEntity<EstadoJogoSolo> conterIncendio(@PathVariable Long idPartida) {
        try {
            return ResponseEntity.of(jogoSoloServico.conterIncendio(idPartida));
        } catch (IllegalArgumentException erro) {
            return ResponseEntity.badRequest().build();
        }
    }

    @PostMapping("/{idPartida}/jogo-solo/armazenar-energia-renovavel")
    public ResponseEntity<EstadoJogoSolo> armazenarEnergiaRenovavel(@PathVariable Long idPartida) {
        try {
            return ResponseEntity.of(jogoSoloServico.armazenarEnergiaRenovavel(idPartida));
        } catch (IllegalArgumentException erro) {
            return ResponseEntity.badRequest().build();
        }
    }

    @PostMapping("/{idPartida}/jogo-solo/encerrar-turno")
    public ResponseEntity<EstadoJogoSolo> encerrarTurno(
        @PathVariable Long idPartida
    ) {
        try {
            return ResponseEntity.of(
                jogoSoloServico.encerrarTurno(idPartida)
            );
        } catch (IllegalArgumentException erro) {
            return ResponseEntity.badRequest().build();
        }
    }
}
