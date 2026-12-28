package br.com.ecossistemas.controlador;

import br.com.ecossistemas.dto.IniciarMissaoHistoriaRequest;
import br.com.ecossistemas.modelo.EstadoPreparacaoPartida;
import br.com.ecossistemas.modelo.EventoClimatico;
import br.com.ecossistemas.modelo.Partida;
import br.com.ecossistemas.servico.PartidaServico;
import br.com.ecossistemas.servico.PreparacaoPartidaServico;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/historia/missoes")
public class MissaoHistoriaControlador {
    private final PartidaServico partidas;
    private final PreparacaoPartidaServico preparacao;

    public MissaoHistoriaControlador(PartidaServico partidas, PreparacaoPartidaServico preparacao) {
        this.partidas = partidas;
        this.preparacao = preparacao;
    }

    @PostMapping("/iniciar")
    public ResponseEntity<Partida> iniciar(@RequestBody IniciarMissaoHistoriaRequest pedido) {
        if (pedido == null || pedido.nomeJogador() == null || pedido.nomeJogador().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Informe o nome do jogador.");
        }
        if (pedido.missaoId() == null) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Missão inválida.");
        Configuracao config = CONFIGURACOES.get(pedido.missaoId());
        if (config == null) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Missão inválida.");
        String personagem = pedido.personagemId();
        if (personagem == null || !Map.of("potira", "ambientalista", "joana", "agente", "renato", "agente",
            "helena", "cientista", "antonio", "cientista").containsKey(personagem)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Personagem inválido.");
        }
        if ((java.util.Set.of("missao-8", "missao-14").contains(pedido.missaoId()) && !java.util.Set.of("helena", "antonio").contains(personagem))
            || ("missao-9".equals(pedido.missaoId()) && !java.util.Set.of("joana", "renato").contains(personagem))
            || (java.util.Set.of("missao-12", "missao-17", "missao-18").contains(pedido.missaoId()) && !"potira".equals(personagem))) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Personagem indisponível para esta missão.");
        }
        Partida partida = partidas.criarPartida(pedido.nomeJogador().trim());
        try {
            preparacao.iniciarPreparacaoHistoria(partida.getId(), pedido.cartasNoBaralho(),
                personagem, "missao-9".equals(pedido.missaoId()) || "potira".equals(personagem) ? 5 : 3,
                "joana".equals(personagem) || "renato".equals(personagem) ? 3 : 2,
                config.clima(), pedido.missaoId(), config.limiteTurnos());
        } catch (IllegalArgumentException erro) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, erro.getMessage());
        }
        return ResponseEntity.ok(partida);
    }

    private record Configuracao(EventoClimatico clima, int limiteTurnos) { }
    private static final Map<String, Configuracao> CONFIGURACOES = Map.ofEntries(
        Map.entry("missao-1", new Configuracao(EventoClimatico.CALOR_ESCALDANTE, 20)),
        Map.entry("missao-2", new Configuracao(EventoClimatico.TEMPORAL, 30)),
        Map.entry("missao-3", new Configuracao(EventoClimatico.SECA_FORTE, 30)),
        Map.entry("missao-4", new Configuracao(EventoClimatico.TEMPO_SECO, 40)),
        Map.entry("missao-5", new Configuracao(EventoClimatico.CHUVA_FORA_DE_EPOCA, 30)),
        Map.entry("missao-6", new Configuracao(EventoClimatico.TEMPORAL, 30)),
        Map.entry("missao-7", new Configuracao(EventoClimatico.CHEIA, 30)),
        Map.entry("missao-8", new Configuracao(EventoClimatico.PRIMEIRAS_CHUVAS, 30)),
        Map.entry("missao-9", new Configuracao(EventoClimatico.SECA_FORTE, 30)),
        Map.entry("missao-10", new Configuracao(EventoClimatico.TEMPO_SECO, 30)),
        Map.entry("missao-11", new Configuracao(EventoClimatico.PRIMEIRAS_CHUVAS, 30)),
        Map.entry("missao-12", new Configuracao(EventoClimatico.CHEIA, 30)),
        Map.entry("missao-13", new Configuracao(EventoClimatico.TEMPO_SECO, 40)),
        Map.entry("missao-14", new Configuracao(EventoClimatico.TEMPO_SECO, 40)),
        Map.entry("missao-15", new Configuracao(EventoClimatico.TEMPO_SECO, 25)),
        Map.entry("missao-16", new Configuracao(EventoClimatico.SECA_FORTE, 40)),
        Map.entry("missao-17", new Configuracao(EventoClimatico.CALOR_ESCALDANTE, 35)),
        Map.entry("missao-18", new Configuracao(EventoClimatico.SECA_FORTE, 35)),
        Map.entry("missao-19", new Configuracao(EventoClimatico.PRIMEIRAS_CHUVAS, 40))
    );

    static int quantidadeMissoesConfiguradas() {
        return CONFIGURACOES.size();
    }

    static boolean possuiConfiguracao(String missaoId) {
        return CONFIGURACOES.containsKey(missaoId);
    }

    static int limiteTurnosConfigurado(String missaoId) {
        return CONFIGURACOES.get(missaoId).limiteTurnos();
    }
}
