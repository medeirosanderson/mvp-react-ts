package br.com.ecossistemas.controlador;

import br.com.ecossistemas.dto.CampanhaSalvaResponse;
import br.com.ecossistemas.dto.CampanhaSlotResponse;
import br.com.ecossistemas.dto.SalvarCampanhaRequest;
import br.com.ecossistemas.servico.CampanhaSalvaServico;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/historia/campanhas")
public class CampanhaSalvaControlador {

    private final CampanhaSalvaServico servico;

    public CampanhaSalvaControlador(CampanhaSalvaServico servico) {
        this.servico = servico;
    }

    @GetMapping
    public List<CampanhaSlotResponse> listarEspacos() {
        return servico.listarEspacos();
    }

    @GetMapping("/{numeroEspaco}")
    public ResponseEntity<CampanhaSalvaResponse> buscar(@PathVariable int numeroEspaco) {
        return ResponseEntity.ok(servico.buscar(numeroEspaco));
    }

    @PutMapping("/{numeroEspaco}")
    public ResponseEntity<CampanhaSalvaResponse> salvar(
        @PathVariable int numeroEspaco,
        @RequestBody SalvarCampanhaRequest request
    ) {
        return ResponseEntity.ok(servico.salvar(numeroEspaco, request));
    }

    @DeleteMapping("/{numeroEspaco}")
    public ResponseEntity<Void> excluir(
        @PathVariable int numeroEspaco,
        @RequestParam(defaultValue = "false") boolean confirmar
    ) {
        servico.excluir(numeroEspaco, confirmar);
        return ResponseEntity.noContent().build();
    }
}
