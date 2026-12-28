package br.com.ecossistemas.servico;

import com.google.api.client.googleapis.auth.oauth2.GoogleIdToken;
import com.google.api.client.googleapis.auth.oauth2.GoogleIdTokenVerifier;
import com.google.api.client.googleapis.javanet.GoogleNetHttpTransport;
import com.google.api.client.json.gson.GsonFactory;
import java.io.IOException;
import java.security.GeneralSecurityException;
import java.util.List;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

@Service
public class IdentidadeGoogleServico {
    private final GoogleIdTokenVerifier verificador;

    public IdentidadeGoogleServico(@Value("${biosdeck.google.client-id}") String clientId)
        throws GeneralSecurityException, IOException {
        this.verificador = new GoogleIdTokenVerifier.Builder(
            GoogleNetHttpTransport.newTrustedTransport(), GsonFactory.getDefaultInstance())
            .setAudience(List.of(clientId))
            .build();
    }

    public IdentidadeGoogle verificar(String token) throws GeneralSecurityException, IOException {
        if (token == null || token.isBlank() || token.length() > 8192) {
            throw new IllegalArgumentException("O login do Google não foi concluído. Tente novamente.");
        }
        GoogleIdToken idToken = verificador.verify(token);
        if (idToken == null) throw new IllegalArgumentException("Não foi possível validar esse login do Google.");
        GoogleIdToken.Payload payload = idToken.getPayload();
        if (!Boolean.TRUE.equals(payload.getEmailVerified())) {
            throw new IllegalArgumentException("A conta Google precisa ter um e-mail verificado.");
        }
        return new IdentidadeGoogle(payload.getSubject(), payload.getEmail());
    }

    public record IdentidadeGoogle(String sub, String email) {
    }
}
