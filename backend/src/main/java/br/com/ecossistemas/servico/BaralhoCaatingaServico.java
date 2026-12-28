package br.com.ecossistemas.servico;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

import org.springframework.stereotype.Service;

import br.com.ecossistemas.catalogo.CatalogoCaatinga;
import br.com.ecossistemas.modelo.Carta;
import br.com.ecossistemas.modelo.CartaDoBaralho;

@Service
public class BaralhoCaatingaServico {

    private final CatalogoCaatinga catalogoCaatinga;

    public BaralhoCaatingaServico(CatalogoCaatinga catalogoCaatinga) {
        this.catalogoCaatinga = catalogoCaatinga;
    }

    public List<CartaDoBaralho> criarBaralhoEmbaralhado() {
        List<CartaDoBaralho> baralho = new ArrayList<>();

        for (Carta carta : catalogoCaatinga.listarCartas()) {
            for (int numeroDaCopia = 1;
                numeroDaCopia <= carta.copiasNoBaralho();
                numeroDaCopia++) {

                String idDaCopia = carta.id() + "-" + numeroDaCopia;
                baralho.add(new CartaDoBaralho(idDaCopia, carta));
            }
        }

        Collections.shuffle(baralho);
        return baralho;
    }
}