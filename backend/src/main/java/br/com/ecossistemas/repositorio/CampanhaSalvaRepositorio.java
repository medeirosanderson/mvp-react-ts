package br.com.ecossistemas.repositorio;

import br.com.ecossistemas.modelo.CampanhaSalva;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CampanhaSalvaRepositorio extends JpaRepository<CampanhaSalva, Integer> {
    List<CampanhaSalva> findAllByOrderByNumeroEspacoAsc();
}
