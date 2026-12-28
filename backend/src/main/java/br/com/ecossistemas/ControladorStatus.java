package br.com.ecossistemas;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class ControladorStatus {

    @GetMapping("/api/status")
    public RespostaStatus consultarStatus() {
        return new RespostaStatus(
        "API do Ecossistemas do Nordeste está funcionando"
        );
    }
}