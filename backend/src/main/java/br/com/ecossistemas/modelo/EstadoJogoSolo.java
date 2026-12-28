package br.com.ecossistemas.modelo;

import java.util.List;

public record EstadoJogoSolo(
    Long idPartida,
    List<CartaDoBaralho> mao,
    List<CartaDoBaralho> baralhoRestante,
    List<CartaDoBaralho> descarte,
    List<CartaEmCampo> vegetacaoEmCampo,
    List<CartaEmCampo> animaisEmCampo,
    int energia,
    int pontuacaoGeral,
    int pontuacaoParcial,
    int blocoAtual,
    int turnoNoBloco,
    boolean acaoPrincipalRealizada,
    boolean jogoConcluido,
    EventoClimatico eventoClimaticoAtual,
    List<EventoClimatico> eventosClimaticosRestantes,
    int cartasTrocaClimaticaPendente,
    int energiaPendente,
    List<Integer> camposVegetacaoAfetados,
    List<Integer> camposAnimaisAfetados,
    boolean movimentoDoTurno,
    List<String> habitatsColocacaoBonus,
    ProgressoSerra progressoSerra,
    String habitatEscolhaPendente,
    List<CartaDoBaralho> cartasOfertaHabitat,
    boolean trocaManualUsadaNoTurno,
    DesafiosSoloVisao desafiosSolo
) {
    public static final int TURNOS_POR_BLOCO_SOLO = 12;

    public int getLimiteTurnosBlocoSolo() {
        return TURNOS_POR_BLOCO_SOLO;
    }

    public EstadoJogoSolo(
        Long idPartida, List<CartaDoBaralho> mao, List<CartaDoBaralho> baralhoRestante,
        List<CartaDoBaralho> descarte, List<CartaEmCampo> vegetacaoEmCampo,
        List<CartaEmCampo> animaisEmCampo, int energia, int pontuacaoGeral,
        int pontuacaoParcial, int blocoAtual, int turnoNoBloco,
        boolean acaoPrincipalRealizada, boolean jogoConcluido,
        EventoClimatico eventoClimaticoAtual, List<EventoClimatico> eventosClimaticosRestantes,
        int cartasTrocaClimaticaPendente, int energiaPendente,
        List<Integer> camposVegetacaoAfetados, List<Integer> camposAnimaisAfetados,
        boolean movimentoDoTurno, List<String> habitatsColocacaoBonus,
        ProgressoSerra progressoSerra, String habitatEscolhaPendente,
        List<CartaDoBaralho> cartasOfertaHabitat, boolean trocaManualUsadaNoTurno
    ) {
        this(idPartida, mao, baralhoRestante, descarte, vegetacaoEmCampo, animaisEmCampo,
            energia, pontuacaoGeral, pontuacaoParcial, blocoAtual, turnoNoBloco,
            acaoPrincipalRealizada, jogoConcluido, eventoClimaticoAtual, eventosClimaticosRestantes,
            cartasTrocaClimaticaPendente, energiaPendente, camposVegetacaoAfetados, camposAnimaisAfetados,
            movimentoDoTurno, habitatsColocacaoBonus, progressoSerra, habitatEscolhaPendente,
            cartasOfertaHabitat, trocaManualUsadaNoTurno, null);
    }

    public EstadoJogoSolo(
        Long idPartida, List<CartaDoBaralho> mao, List<CartaDoBaralho> baralhoRestante,
        List<CartaDoBaralho> descarte, List<CartaEmCampo> vegetacaoEmCampo,
        List<CartaEmCampo> animaisEmCampo, int energia, int pontuacaoGeral,
        int pontuacaoParcial, int blocoAtual, int turnoNoBloco,
        boolean acaoPrincipalRealizada, boolean jogoConcluido,
        EventoClimatico eventoClimaticoAtual, List<EventoClimatico> eventosClimaticosRestantes,
        int cartasTrocaClimaticaPendente, int energiaPendente,
        List<Integer> camposVegetacaoAfetados, List<Integer> camposAnimaisAfetados,
        boolean movimentoDoTurno, List<String> habitatsColocacaoBonus,
        ProgressoSerra progressoSerra, String habitatEscolhaPendente,
        List<CartaDoBaralho> cartasOfertaHabitat
    ) {
        this(idPartida, mao, baralhoRestante, descarte, vegetacaoEmCampo, animaisEmCampo,
            energia, pontuacaoGeral, pontuacaoParcial, blocoAtual, turnoNoBloco,
            acaoPrincipalRealizada, jogoConcluido, eventoClimaticoAtual, eventosClimaticosRestantes,
            cartasTrocaClimaticaPendente, energiaPendente, camposVegetacaoAfetados,
            camposAnimaisAfetados, movimentoDoTurno, habitatsColocacaoBonus, progressoSerra,
            habitatEscolhaPendente, cartasOfertaHabitat, false);
    }

    public EstadoJogoSolo(
        Long idPartida, List<CartaDoBaralho> mao, List<CartaDoBaralho> baralhoRestante,
        List<CartaDoBaralho> descarte, List<CartaEmCampo> vegetacaoEmCampo,
        List<CartaEmCampo> animaisEmCampo, int energia, int pontuacaoGeral,
        int pontuacaoParcial, int blocoAtual, int turnoNoBloco,
        boolean acaoPrincipalRealizada, boolean jogoConcluido,
        EventoClimatico eventoClimaticoAtual, List<EventoClimatico> eventosClimaticosRestantes,
        int cartasTrocaClimaticaPendente, int energiaPendente,
        List<Integer> camposVegetacaoAfetados, List<Integer> camposAnimaisAfetados,
        boolean movimentoDoTurno, List<String> habitatsColocacaoBonus,
        ProgressoSerra progressoSerra
    ) {
        this(idPartida, mao, baralhoRestante, descarte, vegetacaoEmCampo, animaisEmCampo,
            energia, pontuacaoGeral, pontuacaoParcial, blocoAtual, turnoNoBloco,
            acaoPrincipalRealizada, jogoConcluido, eventoClimaticoAtual, eventosClimaticosRestantes,
            cartasTrocaClimaticaPendente, energiaPendente, camposVegetacaoAfetados,
            camposAnimaisAfetados, movimentoDoTurno, habitatsColocacaoBonus, progressoSerra,
            null, List.of());
    }

    public EstadoJogoSolo(
        Long idPartida, List<CartaDoBaralho> mao, List<CartaDoBaralho> baralhoRestante,
        List<CartaDoBaralho> descarte, List<CartaEmCampo> vegetacaoEmCampo,
        List<CartaEmCampo> animaisEmCampo, int energia, int pontuacaoGeral,
        int pontuacaoParcial, int blocoAtual, int turnoNoBloco,
        boolean acaoPrincipalRealizada, boolean jogoConcluido,
        EventoClimatico eventoClimaticoAtual, List<EventoClimatico> eventosClimaticosRestantes,
        int cartasTrocaClimaticaPendente, int energiaPendente,
        List<Integer> camposVegetacaoAfetados, List<Integer> camposAnimaisAfetados,
        boolean movimentoDoTurno, ProgressoSerra progressoSerra
    ) {
        this(idPartida, mao, baralhoRestante, descarte, vegetacaoEmCampo, animaisEmCampo,
            energia, pontuacaoGeral, pontuacaoParcial, blocoAtual, turnoNoBloco,
            acaoPrincipalRealizada, jogoConcluido, eventoClimaticoAtual, eventosClimaticosRestantes,
            cartasTrocaClimaticaPendente, energiaPendente, camposVegetacaoAfetados,
            camposAnimaisAfetados, movimentoDoTurno, List.of(), progressoSerra);
    }

    public EstadoJogoSolo(
        Long idPartida, List<CartaDoBaralho> mao, List<CartaDoBaralho> baralhoRestante,
        List<CartaDoBaralho> descarte, List<CartaEmCampo> vegetacaoEmCampo,
        List<CartaEmCampo> animaisEmCampo, int energia, int pontuacaoGeral,
        int pontuacaoParcial, int blocoAtual, int turnoNoBloco,
        boolean acaoPrincipalRealizada, boolean jogoConcluido,
        EventoClimatico eventoClimaticoAtual, List<EventoClimatico> eventosClimaticosRestantes,
        int cartasTrocaClimaticaPendente, int energiaPendente,
        List<Integer> camposVegetacaoAfetados, List<Integer> camposAnimaisAfetados,
        boolean movimentoDoTurno
    ) {
        this(idPartida, mao, baralhoRestante, descarte, vegetacaoEmCampo, animaisEmCampo,
            energia, pontuacaoGeral, pontuacaoParcial, blocoAtual, turnoNoBloco,
            acaoPrincipalRealizada, jogoConcluido, eventoClimaticoAtual, eventosClimaticosRestantes,
            cartasTrocaClimaticaPendente, energiaPendente, camposVegetacaoAfetados, camposAnimaisAfetados,
            movimentoDoTurno, List.of(), null);
    }
    public EstadoJogoSolo(
        Long idPartida, List<CartaDoBaralho> mao, List<CartaDoBaralho> baralhoRestante,
        List<CartaDoBaralho> descarte, List<CartaEmCampo> vegetacaoEmCampo,
        List<CartaEmCampo> animaisEmCampo, int energia, int pontuacaoGeral,
        int pontuacaoParcial, int blocoAtual, int turnoNoBloco,
        boolean acaoPrincipalRealizada, boolean jogoConcluido,
        EventoClimatico eventoClimaticoAtual, List<EventoClimatico> eventosClimaticosRestantes,
        int cartasTrocaClimaticaPendente, int energiaPendente,
        List<Integer> camposVegetacaoAfetados, List<Integer> camposAnimaisAfetados
    ) {
        this(idPartida, mao, baralhoRestante, descarte, vegetacaoEmCampo, animaisEmCampo,
            energia, pontuacaoGeral, pontuacaoParcial, blocoAtual, turnoNoBloco,
            acaoPrincipalRealizada, jogoConcluido, eventoClimaticoAtual,
            eventosClimaticosRestantes, cartasTrocaClimaticaPendente, energiaPendente,
            camposVegetacaoAfetados, camposAnimaisAfetados, false);
    }

    public EstadoJogoSolo(
        Long idPartida, List<CartaDoBaralho> mao, List<CartaDoBaralho> baralhoRestante,
        List<CartaDoBaralho> descarte, List<CartaEmCampo> vegetacaoEmCampo,
        List<CartaEmCampo> animaisEmCampo, int energia, int pontuacaoGeral,
        int pontuacaoParcial, int blocoAtual, int turnoNoBloco,
        boolean acaoPrincipalRealizada, boolean jogoConcluido,
        EventoClimatico eventoClimaticoAtual, List<EventoClimatico> eventosClimaticosRestantes,
        int cartasTrocaClimaticaPendente, int energiaPendente
    ) {
        this(idPartida, mao, baralhoRestante, descarte, vegetacaoEmCampo, animaisEmCampo,
            energia, pontuacaoGeral, pontuacaoParcial, blocoAtual, turnoNoBloco,
            acaoPrincipalRealizada, jogoConcluido, eventoClimaticoAtual,
            eventosClimaticosRestantes, cartasTrocaClimaticaPendente, energiaPendente,
            List.of(), List.of(), false);
    }
    public EstadoJogoSolo(
        Long idPartida,
        List<CartaDoBaralho> mao,
        List<CartaDoBaralho> baralhoRestante,
        List<CartaDoBaralho> descarte,
        List<CartaEmCampo> vegetacaoEmCampo,
        List<CartaEmCampo> animaisEmCampo,
        int energia,
        int pontuacaoGeral,
        int pontuacaoParcial,
        int blocoAtual,
        int turnoNoBloco,
        boolean acaoPrincipalRealizada,
        boolean jogoConcluido,
        EventoClimatico eventoClimaticoAtual,
        List<EventoClimatico> eventosClimaticosRestantes,
        int cartasTrocaClimaticaPendente
    ) {
        this(idPartida, mao, baralhoRestante, descarte, vegetacaoEmCampo,
            animaisEmCampo, energia, pontuacaoGeral, pontuacaoParcial,
            blocoAtual, turnoNoBloco, acaoPrincipalRealizada, jogoConcluido,
            eventoClimaticoAtual, eventosClimaticosRestantes,
            cartasTrocaClimaticaPendente, 0, List.of(), List.of(), false);
    }

    public EstadoJogoSolo(
        Long idPartida,
        List<CartaDoBaralho> mao,
        List<CartaDoBaralho> baralhoRestante,
        List<CartaDoBaralho> descarte,
        List<CartaEmCampo> vegetacaoEmCampo,
        List<CartaEmCampo> animaisEmCampo,
        int energia,
        int pontuacaoGeral,
        int pontuacaoParcial,
        int blocoAtual,
        int turnoNoBloco,
        boolean acaoPrincipalRealizada,
        boolean jogoConcluido,
        EventoClimatico eventoClimaticoAtual,
        List<EventoClimatico> eventosClimaticosRestantes
    ) {
        this(idPartida, mao, baralhoRestante, descarte, vegetacaoEmCampo,
            animaisEmCampo, energia, pontuacaoGeral, pontuacaoParcial,
            blocoAtual, turnoNoBloco, acaoPrincipalRealizada, jogoConcluido,
            eventoClimaticoAtual, eventosClimaticosRestantes, 0, 0, List.of(), List.of(), false);
    }
}
