package br.com.ecossistemas.servico;

public class ContaApiException extends RuntimeException {
    private final int status;
    private final String codigo;

    public ContaApiException(int status, String codigo, String mensagem) {
        super(mensagem);
        this.status = status;
        this.codigo = codigo;
    }

    public int getStatus() { return status; }
    public String getCodigo() { return codigo; }
}
