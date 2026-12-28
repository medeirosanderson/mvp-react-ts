package br.com.ecossistemas.controlador;

import br.com.ecossistemas.dto.CadastroContaRequest;
import br.com.ecossistemas.dto.ContaSessaoResposta;
import br.com.ecossistemas.dto.EntrarContaRequest;
import br.com.ecossistemas.dto.EntrarGoogleRequest;
import br.com.ecossistemas.dto.ErroContaResposta;
import br.com.ecossistemas.servico.ContaApiException;
import br.com.ecossistemas.servico.ContaJogadorServico;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import java.util.Optional;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@RestController
@RequestMapping("/api/conta")
public class ContaJogadorControlador {
    private static final String CHAVE_CONTA_SESSAO = "biosdeck.conta.id";
    private static final int DURACAO_SESSAO_SEGUNDOS = 60 * 60 * 24 * 14;
    private final ContaJogadorServico servico;

    public ContaJogadorControlador(ContaJogadorServico servico) {
        this.servico = servico;
    }

    @PostMapping("/cadastro")
    public ContaSessaoResposta cadastrar(@RequestBody CadastroContaRequest dados, HttpServletRequest request) {
        ContaSessaoResposta conta = servico.cadastrar(dados == null ? null : dados.nick(),
            dados == null ? null : dados.senha(), dados == null ? null : dados.idTokenGoogle());
        iniciarSessao(request, conta.id());
        return conta;
    }

    @PostMapping("/entrar")
    public ContaSessaoResposta entrar(@RequestBody EntrarContaRequest dados, HttpServletRequest request) {
        ContaSessaoResposta conta = servico.entrar(dados == null ? null : dados.nick(), dados == null ? null : dados.senha());
        iniciarSessao(request, conta.id());
        return conta;
    }

    @PostMapping("/google")
    public ContaSessaoResposta entrarComGoogle(@RequestBody EntrarGoogleRequest dados, HttpServletRequest request) {
        ContaSessaoResposta conta = servico.entrarComGoogle(dados == null ? null : dados.idToken());
        iniciarSessao(request, conta.id());
        return conta;
    }

    @GetMapping("/sessao")
    public ResponseEntity<ContaSessaoResposta> consultarSessao(HttpServletRequest request) {
        HttpSession sessao = request.getSession(false);
        if (sessao == null) return ResponseEntity.noContent().build();
        Object id = sessao.getAttribute(CHAVE_CONTA_SESSAO);
        if (!(id instanceof String idConta)) return ResponseEntity.noContent().build();
        Optional<ContaSessaoResposta> conta = servico.consultarSessao(idConta);
        return conta.map(ResponseEntity::ok).orElseGet(() -> ResponseEntity.noContent().build());
    }

    @PostMapping("/sair")
    public ResponseEntity<Void> sair(HttpServletRequest request) {
        HttpSession sessao = request.getSession(false);
        if (sessao != null) sessao.invalidate();
        return ResponseEntity.noContent().build();
    }

    private void iniciarSessao(HttpServletRequest request, String idConta) {
        HttpSession anterior = request.getSession(false);
        if (anterior != null) anterior.invalidate();
        HttpSession sessao = request.getSession(true);
        sessao.setMaxInactiveInterval(DURACAO_SESSAO_SEGUNDOS);
        sessao.setAttribute(CHAVE_CONTA_SESSAO, idConta);
    }
}

@RestControllerAdvice(assignableTypes = ContaJogadorControlador.class)
class ContaJogadorErroControlador {
    @ExceptionHandler(ContaApiException.class)
    public ResponseEntity<ErroContaResposta> tratarConta(ContaApiException ex) {
        return ResponseEntity.status(ex.getStatus()).body(new ErroContaResposta(ex.getCodigo(), ex.getMessage()));
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ErroContaResposta> tratarErro(Exception ex) {
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
            .body(new ErroContaResposta("ERRO_INTERNO", "Não foi possível concluir a operação da conta."));
    }
}
