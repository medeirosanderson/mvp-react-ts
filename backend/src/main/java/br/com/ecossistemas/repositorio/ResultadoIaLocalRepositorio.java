package br.com.ecossistemas.repositorio;
import br.com.ecossistemas.modelo.ResultadoIaLocal;
import org.springframework.data.jpa.repository.JpaRepository;
public interface ResultadoIaLocalRepositorio extends JpaRepository<ResultadoIaLocal, String> {
    java.util.List<ResultadoIaLocal> findByContaIdOrderByRecebidoEmDesc(String contaId);
}
