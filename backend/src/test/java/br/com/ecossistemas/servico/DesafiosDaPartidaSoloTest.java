package br.com.ecossistemas.servico;

import br.com.ecossistemas.modelo.Carta;
import br.com.ecossistemas.modelo.CartaEmCampo;
import br.com.ecossistemas.modelo.EstadoJogoSolo;
import br.com.ecossistemas.modelo.EventoClimatico;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;
import static br.com.ecossistemas.servico.DesafiosDaPartidaSolo.CartaObjetivo.*;
import static org.junit.jupiter.api.Assertions.*;

class DesafiosDaPartidaSoloTest {
    @ParameterizedTest
    @EnumSource(value = DesafiosDaPartidaSolo.CartaObjetivo.class,
        names = {"ANIMAL_E_VEGETACAO", "ADICOES_MISTAS", "ADICOES_EQUILIBRADAS"})
    void adicoesMistasContamCadaTipoAposEscolher(DesafiosDaPartidaSolo.CartaObjetivo objetivo) {
        var jogo = estado(List.of(), List.of());
        var desafio = comOferta(objetivo);
        var animal = carta("animal", "Animal", "Rocha", "Seca");
        var planta = carta("planta", "Vegetação", "Água", "Chuva");
        desafio.registrarAdicao(planta);
        desafio.escolher(objetivo.name(), 0);
        assertEquals(0, desafio.visao(jogo, 0).progresso());
        int metaAnimais = objetivo == ANIMAL_E_VEGETACAO ? 1 : 2;
        for (int i = 0; i < 3; i++) desafio.registrarAdicao(animal);
        assertEquals(metaAnimais, desafio.visao(jogo, 0).progresso(), "Animais extras não substituem plantas.");
        for (int i = metaAnimais; i < objetivo.meta; i++) desafio.registrarAdicao(planta);
        assertEquals(objetivo.meta, desafio.visao(jogo, 0).progresso());
        assertFalse(desafio.visao(jogo, 0).cumprido());
        desafio.finalizarTurno(jogo, 0, true);
        assertEquals(objetivo.valor, desafio.ajusteFinal());
    }

    @Test
    void ecossistemaPovoadoExigeUmHabitatEmComumMesmoComTresCartas() {
        var desafio = escolhido(HABITAT_MISTO);
        var animais = List.of(animal("a", "Rocha"), animal("b", "Rocha"));
        var errado = estado(List.of(campo(carta("p", "Vegetação", "Água", "Chuva"))), animais);
        var certo = estado(List.of(campo(carta("p", "Vegetação", "Rocha", "Seca"))), animais);
        assertEquals(2, desafio.visao(errado, 0).progresso());
        assertEquals(3, desafio.visao(certo, 0).progresso());
        desafio.finalizarTurno(certo, 0, false);
        assertTrue(desafio.visao(certo, 0).cumprido());
    }

    @Test
    void faunaDeTresHabitatsMostraProgressoParcialEExigeDiversidadeParaConcluir() {
        var desafio = escolhido(FAUNA_TRES_HABITATS);
        var dois = List.of(animal("a", "Rocha"), animal("b", "Água"));
        assertEquals(2, desafio.visao(estado(List.of(), dois), 0).progresso());
        var quatroDeDoisHabitats = estado(List.of(), List.of(dois.get(0), dois.get(1),
            animal("c", "Água"), animal("d", "Rocha")));
        desafio.finalizarTurno(quatroDeDoisHabitats, 0, false);
        assertEquals(3, desafio.visao(quatroDeDoisHabitats, 0).progresso());
        assertFalse(desafio.visao(quatroDeDoisHabitats, 0).cumprido());
        var quatroDeTresHabitats = estado(List.of(), List.of(dois.get(0), dois.get(1),
            animal("c", "Água"), animal("d", "Árvores")));
        desafio.finalizarTurno(quatroDeTresHabitats, 0, false);
        assertTrue(desafio.visao(quatroDeTresHabitats, 0).cumprido());
    }

    @Test
    void afinidadeClimaticaContaCartasEContinuaConcluidaDepoisDeConfirmar() {
        var desafio = escolhido(CLIMA_ATIVO);
        var veg = List.of(campo(carta("p", "Vegetação", "Água", "Chuva")));
        var animais = List.of(animal("a", "Rocha"), campo(carta("b", "Animal", "Água", "Chuva")));
        var chuva = estado(veg, animais);
        assertEquals(2, desafio.visao(chuva, 0).progresso());
        desafio.finalizarTurno(chuva, 0, false);
        var vazio = estado(List.of(), List.of());
        assertTrue(desafio.visao(vazio, 0).cumprido());
        assertEquals(2, desafio.visao(vazio, 0).progresso());
    }

    @Test
    void cacadaCompartilhadaExigeOutroAnimalEOMesmoPredadorEmCampo() {
        var desafio = escolhido(PREDADOR_APROVEITADOR);
        var maoPelada = animal("mao-pelada", "Água");
        var urubu = animal("urubu-rei", "Rocha");
        var dupla = List.of(maoPelada, urubu);
        desafio.registrarAlimentacao(maoPelada, List.of(maoPelada));
        assertEquals(0, desafio.visao(estado(List.of(), dupla), 0).progresso());
        desafio.registrarAlimentacao(maoPelada, dupla);
        desafio.registrarAlimentacao(maoPelada, dupla);
        var outroPredador = estado(List.of(), List.of(animal("carcara", "Campo aberto"), urubu));
        assertEquals(0, desafio.visao(outroPredador, 0).progresso());
        var ecossistema = estado(List.of(), dupla);
        assertEquals(2, desafio.visao(ecossistema, 0).progresso());
        desafio.finalizarTurno(ecossistema, 0, false);
        assertTrue(desafio.visao(ecossistema, 0).cumprido());
    }

    private static DesafiosDaPartidaSolo escolhido(DesafiosDaPartidaSolo.CartaObjetivo objetivo) {
        var desafio = comOferta(objetivo);
        desafio.escolher(objetivo.name(), 0);
        return desafio;
    }

    private static DesafiosDaPartidaSolo comOferta(DesafiosDaPartidaSolo.CartaObjetivo objetivo) {
        return DesafiosDaPartidaSolo.restaurar(new DesafiosDaPartidaSolo.Snapshot(
            List.of(objetivo), List.of(), Map.of(), Map.of(), null, 0, 0, 0, 0, false));
    }

    private static EstadoJogoSolo estado(List<CartaEmCampo> plantas, List<CartaEmCampo> animais) {
        return new EstadoJogoSolo(1L, List.of(), List.of(), List.of(), plantas, animais,
            5, 0, 0, 1, 1, false, false, EventoClimatico.TEMPORAL, List.of(), 0, 0, List.of(), List.of());
    }

    private static CartaEmCampo animal(String id, String habitat) {
        return campo(carta(id, "Animal", habitat, "Seca"));
    }

    private static Carta carta(String id, String tipo, String habitat, String clima) {
        return new Carta(id, id, tipo, "Caatinga", List.of(habitat), habitat, List.of(clima), 1, 1, 1, "", 10);
    }

    private static CartaEmCampo campo(Carta carta) {
        return new CartaEmCampo(carta.id(), carta, List.of(carta.id()), 1, 0, false, 1, 0);
    }
}
