package br.com.ecossistemas.servico;

import br.com.ecossistemas.catalogo.CatalogoCaatinga;
import br.com.ecossistemas.modelo.Carta;
import br.com.ecossistemas.modelo.CartaEmCampo;
import java.util.List;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class HabitatsCatalogoTest {
    private String habitatPrincipal(String id) {
        return new CatalogoCaatinga().listarCartas().stream()
            .filter(carta -> carta.id().equals(id))
            .findFirst().orElseThrow().habitatPrincipal();
    }

    @Test
    void classificacoesPrimariasDaLojaFicamAlinhadasAoCatalogo() {
        assertEquals("Rocha", habitatPrincipal("arara-azul-de-lear"));
        assertEquals("Árvores", habitatPrincipal("licuri"));
        assertEquals("Rocha", habitatPrincipal("caroa"));
    }

    @Test
    void todasAsCartasTemUmHabitatPrincipalUnico() {
        var catalogo = new CatalogoCaatinga();
        assertEquals(100, catalogo.listarCartas().size());
        for (Carta carta : catalogo.listarCartas()) {
            assertEquals(1, carta.habitats().size(), carta.id());
            assertEquals(carta.habitats().getFirst(), carta.habitatPrincipal(), carta.id());
        }
        assertEquals(java.util.Set.of("Água", "Arbustos", "Árvores", "Campo aberto", "Rocha"),
            catalogo.listarCartas().stream().map(Carta::habitatPrincipal).collect(java.util.stream.Collectors.toSet()));
        assertEquals("Rocha", habitatPrincipal("punare"));
        assertEquals("Campo aberto", habitatPrincipal("prea"));
        assertEquals("Rocha", habitatPrincipal("arara-azul-de-lear"));
    }

    @Test
    void afinidadesClimaticasNaoRepetemOMesmoClimaNaCarta() {
        for (Carta carta : new CatalogoCaatinga().listarCartas()) {
            assertEquals(carta.climas().size(), carta.climas().stream().distinct().count(), carta.id());
        }
    }

    @Test
    void predadoresPriorizamRochaOuArbustosConformeCatalogoAprovado() {
        var catalogo = new CatalogoCaatinga();
        for (var esperado : List.of(
            new String[] {"cascavel", "Rocha"},
            new String[] {"jiboia-da-caatinga", "Rocha"},
            new String[] {"gato-mourisco", "Arbustos"}
        )) {
            Carta carta = catalogo.listarCartas().stream()
                .filter(item -> item.id().equals(esperado[0])).findFirst().orElseThrow();
            assertEquals(esperado[1], carta.habitatPrincipal(), carta.id());
            assertEquals(List.of(esperado[1]), carta.habitats(), carta.id());
        }
    }

    private CartaEmCampo cartaComHabitats(String id, List<String> habitats) {
        Carta carta = new Carta(id, id, "Animal", "Caatinga", habitats, habitats.getFirst(),
            List.of("Seca"), 1, 1, 2, "", 50);
        return new CartaEmCampo(id, carta, List.of(id), 1, 0, false, 1, 0, 0);
    }

    @Test
    void sinergiaGeralIgnoraHabitatSecundarioDaCapivara() {
        var capivara = cartaComHabitats("capivara", List.of("Água", "Campo aberto"));
        var campoAberto1 = cartaComHabitats("animal-campo-1", List.of("Campo aberto"));
        var campoAberto2 = cartaComHabitats("animal-campo-2", List.of("Campo aberto"));
        var animais = List.of(capivara, campoAberto1, campoAberto2);
        var jogo = new JogoSoloServico();

        assertEquals(0, jogo.calcularPontosHabitatNoBloco(List.of(), animais));
        assertEquals(1, jogo.calcularBonusEnergiaHabitat(List.of(), animais));
    }

    @Test
    void tresCartasDaoEnergiaMasAindaNaoAlteramPontuacaoDasCartas() {
        var animais = List.of(
            cartaComHabitats("animal-1", List.of("Campo aberto", "Rocha")),
            cartaComHabitats("animal-2", List.of("Campo aberto", "Árvores")),
            cartaComHabitats("animal-3", List.of("Campo aberto"))
        );
        var jogo = new JogoSoloServico();

        assertEquals(0, jogo.calcularPontosHabitatNoBloco(List.of(), animais));
        assertEquals(1, jogo.calcularBonusEnergiaHabitat(List.of(), animais));
    }

    @Test
    void escalaDaSinergiaAplicaEnergiaEmDoisECincoEPontosEmQuatroESeis() {
        var jogo = new JogoSoloServico();
        for (int quantidade = 1; quantidade <= 7; quantidade++) {
            var animais = java.util.stream.IntStream.range(0, quantidade)
                .mapToObj(indice -> cartaComHabitats("rocha-" + indice, List.of("Rocha")))
                .toList();
            int bonusEsperadoPorCarta = quantidade >= 6 ? 2 : quantidade >= 4 ? 1 : 0;
            int energiaEsperada = quantidade >= 5 ? 2 : quantidade >= 2 ? 1 : 0;
            assertEquals(quantidade * bonusEsperadoPorCarta,
                jogo.calcularPontosHabitatNoBloco(List.of(), animais), "cartas: " + quantidade);
            assertEquals(energiaEsperada,
                jogo.calcularBonusEnergiaHabitat(List.of(), animais), "cartas: " + quantidade);
        }
    }

    @Test
    void gruposDeQuatroRochaEDuasArvoresSomamDuasEnergiasPorTurno() {
        var vegetacao = List.of(
            cartaComHabitats("rocha-planta-1", List.of("Rocha")),
            cartaComHabitats("rocha-planta-2", List.of("Rocha")));
        var animais = List.of(
            cartaComHabitats("rocha-animal-1", List.of("Rocha")),
            cartaComHabitats("rocha-animal-2", List.of("Rocha")),
            cartaComHabitats("arvores-animal-1", List.of("Árvores")),
            cartaComHabitats("arvores-animal-2", List.of("Árvores")));

        assertEquals(2, new JogoSoloServico().calcularBonusEnergiaHabitat(vegetacao, animais));
    }

    @Test
    void duasCartasRochaAcrescentamEnergiaAoEncerramentoDoTurno() {
        long idPartida = 93L;
        var jogo = new JogoSoloServico();
        jogo.iniciarPartida(new br.com.ecossistemas.modelo.EstadoPreparacaoPartida(idPartida,
            List.of(copia("punare", "punare-mao"), copia("moco", "moco-mao")), List.of(),
            List.of(copia("sapo-cururu", "sapo-compra")), true, 8, 2,
            br.com.ecossistemas.modelo.EventoClimatico.CALOR_ESCALDANTE, null, null, 0));
        BlocosModoSoloTest.escolherPrimeiroSeOfertado(jogo, idPartida);

        jogo.baixarCarta(idPartida, "punare-mao", 0).orElseThrow();
        var depoisDoPrimeiroTurno = jogo.encerrarTurno(idPartida).orElseThrow();
        assertEquals(6, depoisDoPrimeiroTurno.energia());

        var antesDeEncerrarSegundoTurno = jogo.baixarCarta(idPartida, "moco-mao", 1).orElseThrow();
        var depoisDoSegundoTurno = jogo.encerrarTurno(idPartida).orElseThrow();

        assertEquals(antesDeEncerrarSegundoTurno.energia() + 2, depoisDoSegundoTurno.energia(),
            "o segundo turno dá a energia-base e +1 por duas cartas de habitat Rocha");
    }

    @Test
    void duasCartasDeRochaAcrescentamUmaEnergiaAoGanhoDoFimDoTurno() {
        long idPartida = 93L;
        var jogo = new JogoSoloServico();
        jogo.iniciarPartida(new br.com.ecossistemas.modelo.EstadoPreparacaoPartida(idPartida,
            List.of(copia("punare", "punare-mao"), copia("moco", "moco-mao")), List.of(),
            List.of(copia("sapo-cururu", "sapo-compra")), true, 8, 2,
            br.com.ecossistemas.modelo.EventoClimatico.CALOR_ESCALDANTE, null, null, 0));
        BlocosModoSoloTest.escolherPrimeiroSeOfertado(jogo, idPartida);

        jogo.baixarCarta(idPartida, "punare-mao", 0).orElseThrow();
        var depoisDoPrimeiroTurno = jogo.encerrarTurno(idPartida).orElseThrow();
        assertEquals(6, depoisDoPrimeiroTurno.energia());

        var punareEAntes = jogo.baixarCarta(idPartida, "moco-mao", 1).orElseThrow();
        var depoisDoSegundoTurno = jogo.encerrarTurno(idPartida).orElseThrow();

        assertEquals(punareEAntes.energia() + 2, depoisDoSegundoTurno.energia(),
            "o turno concede a energia-base e +1 por duas cartas de habitat Rocha");
    }

    @Test
    void aoChegarATresRevelaTresEscolheUmaDevolveAsOutrasEnaoRepeteNoMesmoHabitat() {
        var jogo = new JogoSoloServico();
        var inicio = jogo.iniciarPartida(new br.com.ecossistemas.modelo.EstadoPreparacaoPartida(91L,
            List.of(
                new br.com.ecossistemas.modelo.CartaDoBaralho("guigo-da-caatinga-1", carta("guigo-da-caatinga")),
                new br.com.ecossistemas.modelo.CartaDoBaralho("periquito-da-caatinga-1", carta("periquito-da-caatinga")),
                new br.com.ecossistemas.modelo.CartaDoBaralho("suindara-1", carta("suindara")),
                new br.com.ecossistemas.modelo.CartaDoBaralho("soldadinho-do-araripe-1", carta("soldadinho-do-araripe")),
                new br.com.ecossistemas.modelo.CartaDoBaralho("pau-ferro-1", carta("pau-ferro"))),
            List.of(), List.of(
                new br.com.ecossistemas.modelo.CartaDoBaralho("prea-1", carta("prea")),
                new br.com.ecossistemas.modelo.CartaDoBaralho("moco-1", carta("moco")),
                new br.com.ecossistemas.modelo.CartaDoBaralho("teiu-1", carta("teiu")),
                new br.com.ecossistemas.modelo.CartaDoBaralho("sapo-cururu-1", carta("sapo-cururu")),
                new br.com.ecossistemas.modelo.CartaDoBaralho("cagado-1", carta("cagado"))),
            true, 12, 2, br.com.ecossistemas.modelo.EventoClimatico.CALOR_ESCALDANTE, null, null, 0));
        BlocosModoSoloTest.escolherPrimeiroSeOfertado(jogo, 91L);

        jogo.baixarCarta(91L, "guigo-da-caatinga-1", 0).orElseThrow();
        jogo.encerrarTurno(91L).orElseThrow();
        jogo.baixarCarta(91L, "periquito-da-caatinga-1", 1).orElseThrow();
        jogo.encerrarTurno(91L).orElseThrow();
        var oferta = jogo.baixarCarta(91L, "suindara-1", 2).orElseThrow();

        assertEquals("Árvores", oferta.habitatEscolhaPendente());
        assertEquals(3, oferta.cartasOfertaHabitat().size());
        assertThrows(IllegalArgumentException.class, () -> jogo.encerrarTurno(91L));

        String escolhida = oferta.cartasOfertaHabitat().getFirst().idDaCopia();
        var resolvida = jogo.resolverEscolhaHabitat(91L, escolhida).orElseThrow();
        assertNull(resolvida.habitatEscolhaPendente());
        assertTrue(resolvida.mao().stream().anyMatch(copia -> copia.idDaCopia().equals(escolhida)));
        assertEquals(oferta.baralhoRestante().size() + 2, resolvida.baralhoRestante().size());
        assertFalse(resolvida.baralhoRestante().stream().anyMatch(copia -> copia.idDaCopia().equals(escolhida)));
        assertTrue(oferta.cartasOfertaHabitat().stream().filter(copia -> !copia.idDaCopia().equals(escolhida))
            .allMatch(copia -> resolvida.baralhoRestante().stream().anyMatch(volta -> volta.idDaCopia().equals(copia.idDaCopia()))));

        jogo.encerrarTurno(91L).orElseThrow();
        jogo.removerCartaCampo(91L, "guigo-da-caatinga").orElseThrow();
        jogo.encerrarTurno(91L).orElseThrow();
        var refeita = jogo.baixarCarta(91L, "pau-ferro-1", 0).orElseThrow();
        assertEquals(2, refeita.animaisEmCampo().size());
        assertEquals(1, refeita.vegetacaoEmCampo().size());
        assertNull(refeita.habitatEscolhaPendente());
        assertEquals(resolvida.baralhoRestante().size(), refeita.baralhoRestante().size());
    }

    private Carta carta(String id) {
        return new br.com.ecossistemas.catalogo.CatalogoCaatinga().listarCartas().stream()
            .filter(item -> item.id().equals(id)).findFirst().orElseThrow();
    }

    private br.com.ecossistemas.modelo.CartaDoBaralho copia(String idCarta, String idCopia) {
        return new br.com.ecossistemas.modelo.CartaDoBaralho(idCopia, carta(idCarta));
    }

    @Test
    void cincoAnimaisAprovadosCompramUmaCartaAoSeremColocadosSemEnergiaOuAcaoExtra() {
        List<String> habilitadores = List.of("asa-branca", "galo-da-campina", "cagado", "punare", "tamandua-bandeira");
        long idPartida = 120;
        for (String idAnimal : habilitadores) {
            var jogo = new JogoSoloServico();
            var estado = jogo.iniciarPartida(new br.com.ecossistemas.modelo.EstadoPreparacaoPartida(
                idPartida++, List.of(copia(idAnimal, idAnimal + "-mao")),
                List.of(), List.of(copia("teiu", idAnimal + "-compra")), true, 12, 2,
                br.com.ecossistemas.modelo.EventoClimatico.CALOR_ESCALDANTE, null, null, 0));
            BlocosModoSoloTest.escolherPrimeiroSeOfertado(jogo, idPartida - 1);

            var resultado = jogo.baixarCarta(estado.idPartida(), idAnimal + "-mao", 0).orElseThrow();

            assertEquals(1, resultado.mao().size(), idAnimal);
            assertEquals(idAnimal + "-compra", resultado.mao().getFirst().idDaCopia(), idAnimal);
            assertTrue(resultado.baralhoRestante().isEmpty(), idAnimal);
            assertTrue(resultado.acaoPrincipalRealizada(), idAnimal);
            assertEquals(12 - carta(idAnimal).custo(), resultado.energia(), idAnimal);
        }
    }

    @Test
    void acoesLivresSoPodemSerFeitasAntesDaAcaoPrincipal() {
        var jogo = new JogoSoloServico();
        var estado = jogo.iniciarPartida(new br.com.ecossistemas.modelo.EstadoPreparacaoPartida(140L,
            List.of(copia("teiu", "teiu-mao"), copia("prea", "prea-mao"),
                copia("moco", "moco-mao"), copia("cutia", "cutia-mao")),
            List.of(), List.of(copia("sapo-cururu", "sapo-deck"), copia("cagado", "cagado-deck"),
                copia("suindara", "suindara-deck"), copia("periquito-da-caatinga", "periquito-deck")),
            true, 12, 2,
            br.com.ecossistemas.modelo.EventoClimatico.CALOR_ESCALDANTE, null, null, 0));
        BlocosModoSoloTest.escolherPrimeiroSeOfertado(jogo, 140L);
        var colocado = jogo.baixarCarta(140L, "teiu-mao", 0).orElseThrow();
        assertTrue(colocado.acaoPrincipalRealizada());

        assertThrows(IllegalArgumentException.class, () -> jogo.comprarCarta(140L));
        assertThrows(IllegalArgumentException.class, () -> jogo.trocarCartas(140L, List.of("prea-mao", "moco-mao")));
        assertThrows(IllegalArgumentException.class, () -> jogo.descartarCarta(140L, "prea-mao"));
        assertThrows(IllegalArgumentException.class, () -> jogo.moverCartaCampo(140L, "teiu", 1));
        assertThrows(IllegalArgumentException.class, () -> jogo.removerCartaCampo(140L, "teiu"));
        assertEquals(colocado, jogo.buscarEstado(140L).orElseThrow());

        jogo.encerrarTurno(140L).orElseThrow();
        var comprada = jogo.comprarCarta(140L).orElseThrow();
        assertFalse(comprada.acaoPrincipalRealizada());
        var trocada = jogo.trocarCartas(140L, List.of("prea-mao", "moco-mao")).orElseThrow();
        assertFalse(trocada.acaoPrincipalRealizada());
        var movida = jogo.moverCartaCampo(140L, "teiu", 1).orElseThrow();
        assertFalse(movida.acaoPrincipalRealizada());
        assertEquals(1, movida.animaisEmCampo().getFirst().posicao());
        var removida = jogo.removerCartaCampo(140L, "teiu").orElseThrow();
        assertFalse(removida.acaoPrincipalRealizada());
        assertTrue(removida.animaisEmCampo().isEmpty());
    }

    @Test
    void descartarCartaGastaAcaoEConcedeEnergiaSomenteAoEncerrarTurno() {
        var jogo = new JogoSoloServico();
        jogo.iniciarPartida(new br.com.ecossistemas.modelo.EstadoPreparacaoPartida(150L,
            List.of(copia("teiu", "teiu-mao"), copia("prea", "prea-mao")),
            List.of(), List.of(), true, 8, 0,
            br.com.ecossistemas.modelo.EventoClimatico.CALOR_ESCALDANTE, null, null, 0));
        BlocosModoSoloTest.escolherPrimeiroSeOfertado(jogo, 150L);

        var descartada = jogo.descartarCarta(150L, "prea-mao").orElseThrow();

        assertTrue(descartada.acaoPrincipalRealizada());
        assertEquals(8, descartada.energia());
        assertEquals(1, descartada.energiaPendente());
        assertTrue(descartada.descarte().stream().anyMatch(copia -> copia.idDaCopia().equals("prea-mao")));
        assertThrows(IllegalArgumentException.class, () -> jogo.baixarCarta(150L, "teiu-mao", 0));

        var proximoTurno = jogo.encerrarTurno(150L).orElseThrow();
        assertFalse(proximoTurno.acaoPrincipalRealizada());
        assertEquals(10, proximoTurno.energia());
        assertEquals(0, proximoTurno.energiaPendente());
    }

    @Test
    void trocaManualSoPodeAcontecerUmaVezEmCadaTurno() {
        var jogo = new JogoSoloServico();
        var inicio = jogo.iniciarPartida(new br.com.ecossistemas.modelo.EstadoPreparacaoPartida(160L,
            List.of(copia("teiu", "teiu-1"), copia("prea", "prea-1"), copia("moco", "moco-1")),
            List.of(), List.of(copia("cagado", "cagado-1"), copia("sapo-cururu", "sapo-1"), copia("cutia", "cutia-1")),
            true, 8, 0, br.com.ecossistemas.modelo.EventoClimatico.CALOR_ESCALDANTE, "teste", "regression-troca", 100));
        BlocosModoSoloTest.escolherPrimeiroSeOfertado(jogo, 160L);

        var primeira = jogo.trocarCartas(160L, List.of("teiu-1", "prea-1")).orElseThrow();
        assertTrue(primeira.trocaManualUsadaNoTurno());
        assertThrows(IllegalArgumentException.class, () -> jogo.trocarCartas(160L,
            primeira.mao().stream().map(br.com.ecossistemas.modelo.CartaDoBaralho::idDaCopia).toList()));

        jogo.encerrarTurno(inicio.idPartida()).orElseThrow();
        var segundoTurno = jogo.buscarEstado(160L).orElseThrow();
        assertFalse(segundoTurno.trocaManualUsadaNoTurno());
        var proxima = jogo.trocarCartas(160L,
            segundoTurno.mao().stream().map(br.com.ecossistemas.modelo.CartaDoBaralho::idDaCopia).toList()).orElseThrow();
        assertEquals(1, proxima.mao().size());
    }
}
