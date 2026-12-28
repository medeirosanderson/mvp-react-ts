# MVP web — Ecossistemas do Nordeste

Este é o novo ponto de partida do MVP, separado em dois projetos:

- `frontend/`: React + TypeScript + Vite.
- `backend/`: Java + Spring Boot.

## Biblioteca

[Livros do projeto e PDFs](<../Biblioteca BiOsDeck/Início.md>).

## Front-end

Requisitos: Node.js LTS e npm.

```powershell
cd frontend
npm install
npm run dev
```

### URL da API

O frontend usa caminhos `/api` e o Vite os encaminha para `http://localhost:8080` durante o desenvolvimento. Em uma publicação com frontend e backend em origens diferentes, configure `VITE_API_BASE_URL` no ambiente de build com a origem pública da API. Sem essa variável, as chamadas continuam relativas à mesma origem. Esse valor fica visível no JavaScript entregue ao navegador; não use essa variável para segredos. Para origens diferentes, o backend também precisa permitir explicitamente a origem do frontend.

## Back-end

Requisitos: JDK 25 e Maven. Na pasta `backend`, execute `mvn spring-boot:run`.

Após mudanças no código Java, encerre esse processo e execute o mesmo comando novamente. O Vite atualiza o frontend separadamente. As partidas em andamento ficam na memória do servidor até ele ser encerrado.
