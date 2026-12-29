package br.com.ecossistemas.servico;

public final class PoliticaSenhaConta {
    private PoliticaSenhaConta() {}

    public static boolean atende(String senha) {
        if (senha == null) return false;
        int tamanho = senha.codePointCount(0, senha.length());
        if (tamanho < 8 || tamanho > 128) return false;
        boolean maiuscula = false;
        boolean numero = false;
        boolean especial = false;
        for (int indice = 0; indice < senha.length();) {
            int caractere = senha.codePointAt(indice);
            maiuscula |= Character.isUpperCase(caractere);
            numero |= Character.isDigit(caractere);
            especial |= !Character.isLetterOrDigit(caractere) && !Character.isWhitespace(caractere);
            indice += Character.charCount(caractere);
        }
        return maiuscula && numero && especial;
    }
}
