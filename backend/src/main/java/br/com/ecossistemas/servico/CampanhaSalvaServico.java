package br.com.ecossistemas.servico;

import br.com.ecossistemas.catalogo.CatalogoCaatinga;
import br.com.ecossistemas.dto.CampanhaSalvaResponse;
import br.com.ecossistemas.dto.CampanhaSlotResponse;
import br.com.ecossistemas.dto.SalvarCampanhaRequest;
import br.com.ecossistemas.modelo.CampanhaSalva;
import br.com.ecossistemas.repositorio.CampanhaSalvaRepositorio;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class CampanhaSalvaServico {

    private static final Set<String> IDS_MISSOES = Set.of(
        "missao-1", "missao-2", "missao-3", "missao-4", "missao-5", "missao-6", "missao-7", "missao-8", "missao-9",
        "missao-10", "missao-11", "missao-12", "missao-13", "missao-14", "missao-15", "missao-16", "missao-17", "missao-18", "missao-19"
    );

    private final CampanhaSalvaRepositorio repositorio;
    private final Set<String> idsCartas;

    public CampanhaSalvaServico(CampanhaSalvaRepositorio repositorio, CatalogoCaatinga catalogo) {
        this.repositorio = repositorio;
        this.idsCartas = catalogo.listarCartas().stream()
            .map(carta -> carta.id())
            .collect(Collectors.toUnmodifiableSet());
    }

    @Transactional(readOnly = true)
    public List<CampanhaSlotResponse> listarEspacos() {
        Map<Integer, CampanhaSalva> salvos = repositorio.findAllByOrderByNumeroEspacoAsc()
            .stream().collect(Collectors.toMap(CampanhaSalva::getNumeroEspaco, Function.identity()));
        List<CampanhaSlotResponse> resultado = new ArrayList<>();
        for (int slot = 1; slot <= 5; slot++) {
            CampanhaSalva campanha = salvos.get(slot);
            resultado.add(campanha == null
                ? new CampanhaSlotResponse(slot, false, null, null, null, 0)
                : new CampanhaSlotResponse(slot, true, campanha.getNome(), ultimaMissao(campanha.getMissoesConcluidas()), campanha.getSalvoEm(), campanha.getPontosPesquisa()));
        }
        return resultado;
    }

    @Transactional(readOnly = true)
    public CampanhaSalvaResponse buscar(int numeroEspaco) {
        return repositorio.findById(validarSlot(numeroEspaco))
            .map(this::resposta)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Campanha não encontrada."));
    }

    @Transactional
    public CampanhaSalvaResponse salvar(int numeroEspaco, SalvarCampanhaRequest request) {
        int slot = validarSlot(numeroEspaco);
        DadosValidados dados = validar(request);
        CampanhaSalva campanha = repositorio.findById(slot).orElse(null);

        if (campanha != null && !request.confirmarSobrescrita()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Confirme antes de sobrescrever o save existente.");
        }

        String nomeGravado = campanha != null && !request.novaCampanha()
            ? campanha.getNome()
            : dados.nome();
        Instant agora = Instant.now();
        if (campanha == null) {
            campanha = new CampanhaSalva(slot, nomeGravado, agora, dados.pontosPesquisa(), dados.missoesLiberadas(), dados.missoesConcluidas(), dados.recompensasConcedidas(), dados.cartasPesquisaveis(), dados.cartasNaColecao(), dados.cartasNoBaralho());
        } else {
            campanha.atualizar(nomeGravado, agora, dados.pontosPesquisa(), dados.missoesLiberadas(), dados.missoesConcluidas(), dados.recompensasConcedidas(), dados.cartasPesquisaveis(), dados.cartasNaColecao(), dados.cartasNoBaralho());
        }

        return resposta(repositorio.save(campanha));
    }

    @Transactional
    public void excluir(int numeroEspaco, boolean confirmar) {
        int slot = validarSlot(numeroEspaco);
        CampanhaSalva campanha = repositorio.findById(slot)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Campanha não encontrada."));
        if (!confirmar) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Confirme antes de excluir o save existente.");
        }
        repositorio.delete(campanha);
    }

    private DadosValidados validar(SalvarCampanhaRequest request) {
        if (request == null || request.nome() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Informe o nome da campanha.");
        }
        String nome = request.nome().trim();
        if (nome.isBlank() || nome.length() > 30) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "O nome deve ter de 1 a 30 caracteres.");
        }
        if (request.pontosPesquisa() < 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "O saldo de Pontos de Pesquisa não pode ser negativo.");
        }

        Set<String> liberadas = validarMissoes(request.missoesLiberadas());
        Set<String> concluidas = validarMissoes(request.missoesConcluidas());
        Set<String> recompensas = validarIds(request.recompensasConcedidas(), "A campanha contém uma recompensa inválida.");
        Set<String> pesquisaveis = validarCartas(request.cartasPesquisaveis() == null ? Set.of() : request.cartasPesquisaveis());
        Map<String, Integer> colecao = validarQuantidades(request.cartasNaColecao());
        Map<String, Integer> baralho = validarQuantidades(request.cartasNoBaralho());

        if (!liberadas.contains("missao-1")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "A primeira missão deve permanecer liberada.");
        }
        for (int indice = 2; indice <= 9; indice++) {
            String atual = "missao-" + indice;
            String anterior = "missao-" + (indice - 1);
            if (liberadas.contains(atual) && !concluidas.contains(anterior)) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "As missões precisam ser liberadas em sequência.");
            }
        }
        if (!liberadas.containsAll(concluidas)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Uma missão concluída precisa estar liberada.");
        }

        int totalBaralho = baralho.values().stream().mapToInt(Integer::intValue).sum();
        if (totalBaralho > 50) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "O baralho não pode ultrapassar 50 cartas.");
        }
        for (Map.Entry<String, Integer> carta : baralho.entrySet()) {
            if (carta.getValue() > colecao.getOrDefault(carta.getKey(), 0)) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "O baralho não pode conter cópias além da coleção.");
            }
        }
        return new DadosValidados(nome, request.pontosPesquisa(), liberadas, concluidas, recompensas, pesquisaveis, colecao, baralho);
    }

    private Set<String> validarMissoes(Set<String> valores) {
        Set<String> ids = validarIds(valores, "A campanha contém uma missão inválida.");
        if (!IDS_MISSOES.containsAll(ids)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "A campanha contém uma missão inválida.");
        }
        return ids;
    }

    private Set<String> validarIds(Set<String> valores, String mensagem) {
        if (valores == null) return Set.of();
        if (valores.stream().anyMatch(id -> id == null || id.isBlank())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, mensagem);
        }
        return Set.copyOf(valores);
    }

    private Set<String> validarCartas(Set<String> valores) {
        Set<String> ids = validarIds(valores, "A campanha contém uma carta inválida.");
        if (!idsCartas.containsAll(ids)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "A campanha contém uma carta inválida.");
        }
        return ids;
    }

    private Map<String, Integer> validarQuantidades(Map<String, Integer> valores) {
        Map<String, Integer> quantidades = valores == null ? Map.of() : valores;
        if (quantidades.entrySet().stream().anyMatch(entrada -> entrada.getKey() == null || entrada.getValue() == null || entrada.getValue() < 1)
            || !idsCartas.containsAll(quantidades.keySet())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "A coleção ou o baralho contém uma carta ou quantidade inválida.");
        }
        return Map.copyOf(quantidades);
    }

    private int validarSlot(int slot) {
        if (slot < 1 || slot > 5) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "O espaço de salvamento deve estar entre 1 e 5.");
        }
        return slot;
    }

    private String ultimaMissao(Set<String> concluidas) {
        for (int indice = 9; indice >= 1; indice--) {
            String id = "missao-" + indice;
            if (concluidas.contains(id)) return id;
        }
        return null;
    }

    private static Set<String> liberarProximaMissao(Set<String> liberadas, Set<String> concluidas) {
        Set<String> resultado = new HashSet<>(liberadas);
        resultado.add("missao-1");
        for (int indice = 1; indice < 9; indice++) {
            if (!concluidas.contains("missao-" + indice)) break;
            resultado.add("missao-" + (indice + 1));
        }
        return Set.copyOf(resultado);
    }

    private CampanhaSalvaResponse resposta(CampanhaSalva campanha) {
        return new CampanhaSalvaResponse(campanha.getNumeroEspaco(), campanha.getNome(), campanha.getSalvoEm(), campanha.getPontosPesquisa(), liberarProximaMissao(campanha.getMissoesLiberadas(), campanha.getMissoesConcluidas()), campanha.getMissoesConcluidas(), campanha.getRecompensasConcedidas(), campanha.getCartasPesquisaveis(), campanha.getCartasNaColecao(), campanha.getCartasNoBaralho());
    }

    private record DadosValidados(
        String nome,
        int pontosPesquisa,
        Set<String> missoesLiberadas,
        Set<String> missoesConcluidas,
        Set<String> recompensasConcedidas,
        Set<String> cartasPesquisaveis,
        Map<String, Integer> cartasNaColecao,
        Map<String, Integer> cartasNoBaralho
    ) { }
}
