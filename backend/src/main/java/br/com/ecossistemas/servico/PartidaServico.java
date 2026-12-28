package br.com.ecossistemas.servico;

import br.com.ecossistemas.modelo.Partida;
import br.com.ecossistemas.repositorio.PartidaRepositorio;
import org.springframework.stereotype.Service;
import java.util.Optional;

@Service
public class PartidaServico {

    private final PartidaRepositorio repositorioPartidas;

    public PartidaServico(PartidaRepositorio repositorioPartidas) {
        this.repositorioPartidas = repositorioPartidas;
    }

    public Partida criarPartida(String nomeJogador) {
        Partida partida = new Partida(nomeJogador);
        return repositorioPartidas.save(partida);
    }
    
    public Optional<Partida> buscarPorId(Long id) {
        return repositorioPartidas.findById(id);
    }

    public void excluir(Long id) {
        repositorioPartidas.deleteById(id);
    }
}
