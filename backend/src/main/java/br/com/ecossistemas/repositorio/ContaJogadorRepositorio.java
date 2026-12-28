package br.com.ecossistemas.repositorio;

import br.com.ecossistemas.modelo.ContaJogador;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ContaJogadorRepositorio extends JpaRepository<ContaJogador, String> {
    Optional<ContaJogador> findByNickNormalizado(String nickNormalizado);
    Optional<ContaJogador> findByGoogleSub(String googleSub);
    boolean existsByNickNormalizado(String nickNormalizado);
    boolean existsByGoogleSub(String googleSub);
}
