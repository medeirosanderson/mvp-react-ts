package br.com.ecossistemas.servico;

import br.com.ecossistemas.dto.ContaSessaoResposta;
import br.com.ecossistemas.modelo.ContaJogador;
import br.com.ecossistemas.repositorio.ContaJogadorRepositorio;
import java.text.Normalizer;
import java.util.Locale;
import java.util.Optional;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ContaJogadorServico {
    private final ContaJogadorRepositorio repositorio;
    private final HashSenhaConta hashSenha;
    private final IdentidadeGoogleServico identidadeGoogle;

    public ContaJogadorServico(ContaJogadorRepositorio repositorio, HashSenhaConta hashSenha,
        IdentidadeGoogleServico identidadeGoogle) {
        this.repositorio = repositorio;
        this.hashSenha = hashSenha;
        this.identidadeGoogle = identidadeGoogle;
    }

    @Transactional
    public ContaSessaoResposta cadastrar(String nickRecebido, String senha, String idTokenGoogle) {
        String nick = normalizarNickExibido(nickRecebido);
        String nickNormalizado = normalizarNick(nick);
        validarSenha(senha);
        IdentidadeGoogleServico.IdentidadeGoogle google = verificarGoogle(idTokenGoogle);

        if (repositorio.existsByNickNormalizado(nickNormalizado)) {
            throw new ContaApiException(409, "NICK_EM_USO", "Esse nick já está em uso.");
        }
        if (repositorio.existsByGoogleSub(google.sub())) {
            throw new ContaApiException(409, "GOOGLE_JA_VINCULADO", "Essa conta Google já está vinculada. Entre pelo Google.");
        }

        ContaJogador conta = repositorio.save(new ContaJogador(
            nick, nickNormalizado, hashSenha.criar(senha), google.sub(), google.email()));
        return resposta(conta);
    }

    @Transactional(readOnly = true)
    public ContaSessaoResposta entrar(String nickRecebido, String senha) {
        String nickNormalizado;
        try {
            nickNormalizado = normalizarNick(nickRecebido);
        } catch (ContaApiException ex) {
            throw new ContaApiException(401, "CREDENCIAIS_INVALIDAS", "Nick ou senha inválidos.");
        }
        ContaJogador conta = repositorio.findByNickNormalizado(nickNormalizado).orElse(null);
        if (conta == null || senha == null || !hashSenha.confere(senha, conta.getSenhaHash())) {
            throw new ContaApiException(401, "CREDENCIAIS_INVALIDAS", "Nick ou senha inválidos.");
        }
        return resposta(conta);
    }

    @Transactional(readOnly = true)
    public ContaSessaoResposta entrarComGoogle(String idTokenGoogle) {
        IdentidadeGoogleServico.IdentidadeGoogle google = verificarGoogle(idTokenGoogle);
        ContaJogador conta = repositorio.findByGoogleSub(google.sub()).orElseThrow(() ->
            new ContaApiException(409, "GOOGLE_NAO_VINCULADO", "Primeiro crie a conta BiOsDeck e vincule seu Google."));
        return resposta(conta);
    }

    @Transactional(readOnly = true)
    public Optional<ContaSessaoResposta> consultarSessao(String id) {
        return repositorio.findById(id).map(this::resposta);
    }

    private IdentidadeGoogleServico.IdentidadeGoogle verificarGoogle(String token) {
        try {
            return identidadeGoogle.verificar(token);
        } catch (IllegalArgumentException ex) {
            throw new ContaApiException(401, "TOKEN_GOOGLE_INVALIDO", ex.getMessage());
        } catch (Exception ex) {
            throw new ContaApiException(503, "GOOGLE_INDISPONIVEL", "Não foi possível validar com o Google agora. Tente novamente.");
        }
    }

    private void validarSenha(String senha) {
        if (senha == null || senha.codePointCount(0, senha.length()) < 12
            || senha.codePointCount(0, senha.length()) > 128) {
            throw new ContaApiException(400, "SENHA_FORA_DO_LIMITE", "Use uma senha entre 12 e 128 caracteres.");
        }
    }

    private String normalizarNickExibido(String nick) {
        if (nick == null) throw new ContaApiException(400, "NICK_INVALIDO", "Digite um nick entre 3 e 24 letras, números ou _.");
        String canonico = Normalizer.normalize(nick.trim(), Normalizer.Form.NFKC);
        normalizarNick(canonico);
        return canonico;
    }

    private String normalizarNick(String nick) {
        String canonico = nick == null ? "" : Normalizer.normalize(nick.trim(), Normalizer.Form.NFKC);
        if (!canonico.matches("[\\p{L}\\p{N}_]{3,24}")) {
            throw new ContaApiException(400, "NICK_INVALIDO", "Digite um nick entre 3 e 24 letras, números ou _.");
        }
        return canonico.toLowerCase(Locale.ROOT);
    }

    private ContaSessaoResposta resposta(ContaJogador conta) {
        return new ContaSessaoResposta(conta.getId(), conta.getNick(), conta.getGoogleEmail());
    }
}
