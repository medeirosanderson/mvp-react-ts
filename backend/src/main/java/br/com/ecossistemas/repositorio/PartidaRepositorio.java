package br.com.ecossistemas.repositorio;

import br.com.ecossistemas.modelo.Partida;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PartidaRepositorio extends JpaRepository<Partida, Long> {
}