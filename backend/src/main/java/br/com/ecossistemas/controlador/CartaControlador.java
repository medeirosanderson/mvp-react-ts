package br.com.ecossistemas.controlador;

import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import br.com.ecossistemas.catalogo.CatalogoCaatinga;
import br.com.ecossistemas.modelo.Carta;

@RestController
@RequestMapping("/api/cartas")
public class CartaControlador {

    private final CatalogoCaatinga catalogoCaatinga;

    public CartaControlador(CatalogoCaatinga catalogoCaatinga) {
        this.catalogoCaatinga = catalogoCaatinga;
    }

    @GetMapping("/caatinga")
    public List<Carta> listarCartasCaatinga() {
        return catalogoCaatinga.listarCartas();
    }
}