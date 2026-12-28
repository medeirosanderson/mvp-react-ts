package br.com.ecossistemas.servico;

import br.com.ecossistemas.modelo.Carta;
import br.com.ecossistemas.modelo.DesafiosSoloVisao;
import br.com.ecossistemas.modelo.DesafiosSoloVisao.CartaPublica;
import br.com.ecossistemas.modelo.DesafiosSoloVisao.Resultado;
import br.com.ecossistemas.modelo.CartaEmCampo;
import br.com.ecossistemas.modelo.EstadoJogoSolo;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Stream;

final class DesafiosDaPartidaSolo {
    public enum CartaObjetivo {
        PONTOS_10(5, "Pontos de campo", "Some 10 pontos após escolher.", 10),
        DOIS_ANIMAIS(5, "Fauna em campo", "Adicione 2 animais após escolher.", 2),
        HABITAT_COMUM(5, "Habitat compartilhado", "Tenha 2 animais com o mesmo habitat principal.", 2),
        CLIMA_ATIVO(5, "Afinidade climática", "Tenha 2 cartas com afinidade ao clima ativo.", 2),
        CLIMAS_DIVERSOS(5, "Afinidades diversas", "Tenha 2 cartas com afinidades climáticas diferentes.", 2),
        ANIMAL_E_VEGETACAO(5, "Fauna e flora", "Adicione 1 animal e 1 vegetação após escolher.", 2),
        FAUNA_DIVERSA(5, "Fauna de dois habitats", "Tenha 3 animais distribuídos por pelo menos 2 habitats.", 3),
        VINCULO_FRUTIFERO(5, "Conexão frutífera", "Tenha um consumidor de frutos e uma planta Frutífera do mesmo habitat.", 2),
        PONTOS_17(10, "Pontuação em ascensão", "Some 17 pontos após escolher.", 17),
        ADICOES_MISTAS(10, "Ecossistema em expansão", "Adicione 2 animais e 1 vegetação, de qualquer habitat, após escolher.", 3),
        CAMPO_ABERTO(10, "Fauna de campo aberto", "Tenha 3 animais de habitat principal Campo aberto.", 3),
        PREDACAO_2(10, "Predador ativo", "Alimente o mesmo predador 2 vezes após escolher.", 2),
        HABITAT_MISTO(10, "Ecossistema povoado", "Tenha 1 vegetação e 2 animais com o mesmo habitat principal.", 3),
        ADICOES_EQUILIBRADAS(10, "Fauna e flora em expansão", "Adicione 2 animais e 2 vegetações após escolher.", 4),
        FAUNA_TRES_HABITATS(10, "Fauna de habitats diversos", "Tenha 4 animais distribuídos por pelo menos 3 habitats.", 4),
        PREDADOR_APROVEITADOR(10, "Caçada compartilhada", "Tenha um predador e um aproveitador em campo; alimente o mesmo predador 2 vezes enquanto o aproveitador estiver presente.", 2),
        PONTOS_25(15, "Pontuação excepcional", "Some 25 pontos após escolher.", 25),
        PREDACAO_4(15, "Predador eficiente", "Alimente o mesmo predador 4 vezes após escolher.", 4),
        CONTRA_CLIMA(15, "Contra o clima", "Tenha 3 animais sem afinidade ao clima ativo, em quaisquer espaços.", 3),
        HABITATS_DIVERSOS(15, "Habitats diversos", "Tenha 4 animais com habitats principais diferentes.", 4),
        HABITAT_COMPLETO(15, "Ecossistema completo", "Tenha 2 vegetações e 4 animais com o mesmo habitat principal.", 6),
        ECOSSISTEMA_SEIS_HABITATS(15, "Ecossistema amplo", "Tenha 2 vegetações e 4 animais distribuídos por pelo menos 4 habitats.", 6),
        CINCO_ADICOES(15, "Expansão de campo", "Adicione 5 cartas após escolher.", 5),
        DOIS_PREDADORES(15, "Duas estratégias de caça", "Alimente 2 predadores diferentes após escolher.", 2);

        final int valor;
        final String titulo;
        final String descricao;
        final int meta;

        CartaObjetivo(int valor, String titulo, String descricao, int meta) {
            this.valor = valor;
            this.titulo = titulo;
            this.descricao = descricao;
            this.meta = meta;
        }
    }

    private List<CartaObjetivo> oferta = List.of();
    private final List<Resultado> resultados = new ArrayList<>();
    private final Map<String, Integer> alimentacoes = new HashMap<>();
    private final Map<String, Integer> alimentacoesComAproveitador = new HashMap<>();
    private CartaObjetivo escolhido;
    private int pontosIniciais;
    private int animaisAdicionados;
    private int vegetacoesAdicionadas;
    private int progresso;
    private boolean cumprido;

    record Snapshot(List<CartaObjetivo> oferta, List<Resultado> resultados,
                    Map<String, Integer> alimentacoes, Map<String, Integer> alimentacoesComAproveitador,
                    CartaObjetivo escolhido,
                    int pontosIniciais, int animaisAdicionados, int vegetacoesAdicionadas,
                    int progresso, boolean cumprido) { }

    DesafiosDaPartidaSolo() {
        sortear();
    }

    Snapshot snapshot() {
        return new Snapshot(List.copyOf(oferta), List.copyOf(resultados), Map.copyOf(alimentacoes),
            Map.copyOf(alimentacoesComAproveitador),
            escolhido, pontosIniciais, animaisAdicionados, vegetacoesAdicionadas, progresso, cumprido);
    }

    static DesafiosDaPartidaSolo restaurar(Snapshot snapshot) {
        DesafiosDaPartidaSolo desafios = new DesafiosDaPartidaSolo();
        desafios.oferta = snapshot.oferta() == null ? List.of() : List.copyOf(snapshot.oferta());
        desafios.resultados.clear();
        if (snapshot.resultados() != null) desafios.resultados.addAll(snapshot.resultados());
        desafios.alimentacoes.clear();
        if (snapshot.alimentacoes() != null) desafios.alimentacoes.putAll(snapshot.alimentacoes());
        if (snapshot.alimentacoesComAproveitador() != null) desafios.alimentacoesComAproveitador.putAll(snapshot.alimentacoesComAproveitador());
        desafios.escolhido = snapshot.escolhido();
        desafios.pontosIniciais = snapshot.pontosIniciais();
        desafios.animaisAdicionados = snapshot.animaisAdicionados();
        desafios.vegetacoesAdicionadas = snapshot.vegetacoesAdicionadas();
        desafios.progresso = snapshot.progresso();
        desafios.cumprido = snapshot.cumprido();
        return desafios;
    }

    void sortear() {
        List<CartaObjetivo> candidatas = new ArrayList<>(List.of(CartaObjetivo.values()));
        candidatas.removeIf(c -> resultados.stream().anyMatch(r -> r.carta().id().equals(c.name())));
        Collections.shuffle(candidatas);
        oferta = Stream.of(5, 10, 15)
            .map(valor -> candidatas.stream().filter(c -> c.valor == valor).findFirst().orElseThrow())
            .toList();
    }

    boolean temOferta() { return !oferta.isEmpty(); }

    void escolher(String id, int pontos) {
        if (escolhido != null && escolhido.name().equals(id)) return;
        escolhido = oferta.stream().filter(c -> c.name().equals(id)).findFirst()
            .orElseThrow(() -> new IllegalArgumentException("Escolha um objetivo da oferta atual."));
        oferta = List.of();
        pontosIniciais = pontos;
        animaisAdicionados = 0;
        vegetacoesAdicionadas = 0;
        alimentacoes.clear();
        alimentacoesComAproveitador.clear();
        progresso = 0;
        cumprido = false;
    }

    void registrarAdicao(Carta carta) {
        if (escolhido == null || cumprido) return;
        if ("Animal".equals(carta.tipo())) animaisAdicionados++;
        else if ("Vegetação".equals(carta.tipo())) vegetacoesAdicionadas++;
    }

    void registrarAlimentacao(CartaEmCampo predador, List<CartaEmCampo> animais) {
        if (escolhido != null && !cumprido) {
            String id = predador.idsDasCopias().getFirst();
            alimentacoes.merge(id, 1, Integer::sum);
            if (temParceiroAproveitador(predador, animais)) alimentacoesComAproveitador.merge(id, 1, Integer::sum);
        }
    }

    private static boolean temParceiroAproveitador(CartaEmCampo predador, List<CartaEmCampo> animais) {
        return animais.stream().anyMatch(animal -> !animal.idCarta().equals(predador.idCarta())
            && List.of("mao-pelada", "urubu-rei").contains(animal.idCarta()));
    }

    void finalizarTurno(EstadoJogoSolo estado, int pontos, boolean fimDoBloco) {
        if (escolhido == null) return;
        if (!cumprido) {
            progresso = Math.min(escolhido.meta, calcularProgresso(estado, pontos));
            cumprido = progresso >= escolhido.meta;
        }
        if (fimDoBloco) {
            resultados.add(new Resultado(estado.blocoAtual(), publicar(escolhido), progresso,
                cumprido, cumprido ? escolhido.valor : -escolhido.valor));
            escolhido = null;
            progresso = 0;
            cumprido = false;
        }
    }

    int ajusteFinal() { return resultados.stream().mapToInt(Resultado::ajuste).sum(); }

    DesafiosSoloVisao visao(EstadoJogoSolo estado, int pontos) {
        int progressoAtual = escolhido == null || cumprido ? progresso
            : Math.min(escolhido.meta, calcularProgresso(estado, pontos));
        return new DesafiosSoloVisao(oferta.stream().map(DesafiosDaPartidaSolo::publicar).toList(),
            escolhido == null ? null : publicar(escolhido), progressoAtual, cumprido, List.copyOf(resultados));
    }

    private static CartaPublica publicar(CartaObjetivo c) {
        return new CartaPublica(c.name(), c.titulo, c.descricao, c.valor, c.meta);
    }

    private int calcularProgresso(EstadoJogoSolo estado, int pontos) {
        var animais = estado.animaisEmCampo();
        var vegetacao = estado.vegetacaoEmCampo();
        var campo = Stream.concat(vegetacao.stream(), animais.stream()).toList();
        String clima = switch (estado.eventoClimaticoAtual()) {
            case SECA_FORTE, TEMPO_SECO, VENTO_FORTE -> "Seca";
            case CALOR_ESCALDANTE, CALOR -> "Calor";
            default -> "Chuva";
        };
        return switch (escolhido) {
            case PONTOS_10, PONTOS_17, PONTOS_25 -> Math.max(0, pontos - pontosIniciais);
            case DOIS_ANIMAIS -> animaisAdicionados;
            case ADICOES_MISTAS -> Math.min(2, animaisAdicionados) + Math.min(1, vegetacoesAdicionadas);
            case PREDACAO_2, PREDACAO_4 -> alimentacoes.values().stream().mapToInt(Integer::intValue).max().orElse(0);
            case PREDADOR_APROVEITADOR -> animais.stream()
                .filter(predador -> temParceiroAproveitador(predador, animais))
                .mapToInt(predador -> alimentacoesComAproveitador.getOrDefault(predador.idsDasCopias().getFirst(), 0))
                .max().orElse(0);
            case DOIS_PREDADORES -> (int) alimentacoes.values().stream().filter(qtd -> qtd > 0).count();
            case ANIMAL_E_VEGETACAO -> Math.min(1, animaisAdicionados) + Math.min(1, vegetacoesAdicionadas);
            case ADICOES_EQUILIBRADAS -> Math.min(2, animaisAdicionados) + Math.min(2, vegetacoesAdicionadas);
            case CINCO_ADICOES -> animaisAdicionados + vegetacoesAdicionadas;
            case CAMPO_ABERTO -> contarHabitat(animais, "Campo aberto");
            case CLIMA_ATIVO -> (int) campo.stream().filter(c -> c.carta().climas().contains(clima)).count();
            case CONTRA_CLIMA -> (int) animais.stream().filter(c -> !c.carta().climas().contains(clima)).count();
            case CLIMAS_DIVERSOS -> progressoClimasDiversos(campo);
            case HABITATS_DIVERSOS -> (int) habitats(animais).count();
            case HABITAT_COMUM -> maximoHabitat(animais, List.of(), 2, 0);
            case HABITAT_MISTO -> maximoHabitat(animais, vegetacao, 2, 1);
            case HABITAT_COMPLETO -> maximoHabitat(animais, vegetacao, 4, 2);
            case FAUNA_DIVERSA -> progressoDiversidade(animais.size(), 3, animais, 2);
            case FAUNA_TRES_HABITATS -> progressoDiversidade(animais.size(), 4, animais, 3);
            case ECOSSISTEMA_SEIS_HABITATS -> progressoDiversidade(
                Math.min(2, vegetacao.size()) + Math.min(4, animais.size()), 6, campo, 4);
            case VINCULO_FRUTIFERO -> temVinculoFrutifero(animais, vegetacao) ? 2 : 0;
        };
    }

    private static int progressoDiversidade(int total, int meta, List<CartaEmCampo> cartas, int minimoHabitats) {
        return habitats(cartas).count() >= minimoHabitats ? total : Math.min(total, meta - 1);
    }

    private static boolean temVinculoFrutifero(List<CartaEmCampo> animais, List<CartaEmCampo> vegetacao) {
        return animais.stream().anyMatch(animal -> animal.carta().marcadores().contains("Consumidor de frutos") &&
            vegetacao.stream().anyMatch(planta -> planta.carta().marcadores().contains("Frutífera") &&
                java.util.Objects.equals(animal.carta().habitatPrincipal(), planta.carta().habitatPrincipal())));
    }

    private static int progressoClimasDiversos(List<CartaEmCampo> campo) {
        var afinidades = campo.stream().map(c -> c.carta().climas().stream()
            .filter(Set.of("Seca", "Chuva", "Calor")::contains).toList())
            .filter(c -> !c.isEmpty()).toList();
        if (afinidades.isEmpty()) return 0;
        if (afinidades.size() < 2) return 1;
        return afinidades.stream().flatMap(List::stream).distinct().count() >= 2 ? 2 : 1;
    }

    private static int contarHabitat(List<CartaEmCampo> cartas, String habitat) {
        return (int) cartas.stream().filter(c -> habitat.equals(c.carta().habitatPrincipal())).count();
    }

    private static Stream<String> habitats(List<CartaEmCampo> cartas) {
        return cartas.stream().map(c -> c.carta().habitatPrincipal())
            .filter(h -> h != null && !h.isBlank()).distinct();
    }

    private static int maximoHabitat(List<CartaEmCampo> animais, List<CartaEmCampo> vegetacao,
                                     int metaAnimais, int metaVegetacao) {
        return Stream.concat(habitats(animais), habitats(vegetacao)).distinct().mapToInt(h ->
            Math.min(metaAnimais, contarHabitat(animais, h)) +
            Math.min(metaVegetacao, contarHabitat(vegetacao, h))).max().orElse(0);
    }
}
