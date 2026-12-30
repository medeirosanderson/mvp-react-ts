# Backend de teste em uma VM AWS

Pacote inicial para executar o backend Spring Boot e o PostgreSQL juntos em uma VM Linux. O banco fica em volume persistente do Docker e não publica a porta 5432. A API escuta somente em `127.0.0.1:8080`, para receber tráfego por um proxy HTTPS local.

## Premissas

- Região prevista: `us-east-1`.
- Uma VM Linux ARM64 t4g.small, 2 GiB, ligada continuamente.
- Java 25 e PostgreSQL 17 no mesmo host, sem RDS e sem NAT Gateway.
- Volume inicial EBS de 30 GiB; sem snapshots automáticos no cenário de menor custo.
- Credenciais fornecidas por `.env`, nunca gravadas no Git.

## Contrato operacional da VM

Esta regra vale para a implantação do BiOsDeck, mesmo quando a conta ainda tiver créditos promocionais:

- A VM fica fixada em `t4g.small` (2 GiB) e o disco inicial em 30 GiB gp3.
- Será criada uma única instância EC2. Não serão configurados Auto Scaling Groups, políticas de escala, frota de instâncias, atualização automática de AMI, substituição automática da instância ou troca automática de tipo/tamanho.
- Atualizações automáticas do sistema operacional, reinicializações automáticas para atualizar o host e atualizações automáticas de Docker não serão habilitadas.
- Nenhum saldo de créditos, limite de orçamento ou crédito disponível autoriza aumento de tamanho, inclusão de instâncias, disco maior ou serviço novo.
- Qualquer mudança de capacidade ou configuração cobrada exige autorização explícita do responsável antes de alterar a infraestrutura. O saldo disponível na AWS não conta como autorização.
- O arquivo `stack-policy.json` bloqueia modificações do recurso EC2 por atualizações CloudFormation. Uma alteração solicitada pelo responsável exige uma mudança explícita e revisável na política antes da alteração, seguida do reaplique do bloqueio.

O bloqueio da stack protege atualizações feitas pelo CloudFormation. Um administrador ainda pode alterar recursos diretamente pelo console/API se tiver permissões para isso; por isso, qualquer ação administrativa também deve seguir este contrato. Nenhum mecanismo da AWS consegue transformar créditos em autorização para aumentar a VM.

## Infraestrutura como código

`ec2.yaml` descreve uma única VM Linux ARM64, disco criptografado e acesso administrativo pelo Systems Manager, sem porta SSH pública. `stack-policy.json` bloqueia modificação, substituição e remoção do recurso da VM em atualizações CloudFormation. A política precisa ser aplicada na criação da stack; para uma stack existente, precisa ser instalada explicitamente. A imagem AMI, o dispositivo raiz e a rede são entradas obrigatórias para impedir que a implantação escolha silenciosamente uma AMI ou uma rede.

O template é a base da VM, não a publicação completa da API: HTTPS, domínio/certificado, CORS e sessão entre o front do Amplify e a API ainda precisam ser resolvidos antes de expor o jogo.

## Preparação local

Copie `.env.example` para `.env` e substitua `POSTGRES_PASSWORD` por uma senha forte. O arquivo `.env` deve permanecer fora do Git. A imagem de API pode ser montada com Docker Compose a partir deste diretório.

## Pendências antes de expor a API

1. Definir um endpoint HTTPS para a API. O front está no domínio `biosdeck.amplify.app`; o backend não pode ser exposto em HTTP porque navegadores bloqueiam chamadas inseguras feitas a partir de uma página HTTPS.
2. Ajustar as chamadas do frontend de `credentials: 'same-origin'` para credenciais cross-origin e configurar CORS explícito no Spring, com o domínio do Amplify.
3. Configurar cookies de sessão `SameSite=None; Secure` para a sessão atravessar os dois domínios, caso seja mantida a autenticação por sessão atual.
4. Atualizar os domínios autorizados no cliente OAuth Google.
5. Configurar cópia manual do banco antes de atualizar o backend. O volume Docker persiste reinícios, mas não protege contra perda do host.
6. Criar o recurso EC2 somente após revisar o change set e a estimativa completa de EC2, EBS, IPv4 e tráfego, mantendo o contrato operacional acima.

Os arquivos deste pacote só criam recursos quando enviados ao CloudFormation. A base da VM foi implantada conforme o registro abaixo; a API ainda não está publicada e o banco ainda não foi migrado.

## Ajuste aprovado para o plano gratuito

Na tentativa de implantação de 2026-12-29 (UTC), a AWS recusou `t4g.medium` com a mensagem `The specified instance type is not eligible for Free Tier`. O responsável aprovou `t4g.small` (2 GiB), que a consulta EC2 em us-east-1 marcou como `FreeTierEligible: true`. O template e a política complementar foram ajustados; isso não comprova uma implantação concluída. A política `BiOsDeckComplementoVM` no Console deve usar `t4g.small` no bloco `LaunchApprovedInstanceType` antes de repetir o lançamento.

A elegibilidade permite usar os créditos e limites do plano; não significa uso sem consumo de créditos. Os limites de memória para 2 GiB foram aplicados na instalação abaixo. Acesso HTTPS e integração com o frontend continuam pendentes.

## Registro da implantação da VM

Implantação concluída em 2026-12-29 às 00:44:57 UTC, após autorização para usar `t4g.small`:

- Stack: `biosdeck-backend-test`, estado `CREATE_COMPLETE`.
- Stack ARN: `arn:aws:cloudformation:us-east-1:435517243591:stack/biosdeck-backend-test/ad8fb5a0-0320-11f2-9896-0eeba011532f`.
- Instância: `i-027eba74b0abf69b2`, `t4g.small`, ARM64, estado `running`, zona `us-east-1a`.
- AMI Amazon Linux 2023: `ami-01d69e138e815563d`.
- Volume: `vol-0fbb3d8c0b9c7c60d`, gp3 de 30 GiB, criptografado, preservado ao terminar a instância.
- Grupo de segurança: `sg-0f1fb757286c44ebb`, sem regras de entrada.
- Systems Manager: `GetConnectionStatus` retornou `connected`.
- Proteção contra término: `DisableApiTermination.Value=true`.
- Créditos de CPU: modo `standard`, sem excedentes de CPU no modo unlimited.
- A política de bloqueio de atualização da VM foi enviada no `CreateStack`.

Na primeira consulta após a criação, as verificações de alcance do sistema e da instância ainda estavam em `initializing`. A instalação do ambiente da aplicação ocorreu em seguida, conforme o registro abaixo. A API permanece sem acesso público até definir HTTPS.

## Instalação e verificação do backend

Instalação concluída em 2026-12-29 às 00:55:01 UTC na instância acima, por Systems Manager, com autorização do responsável. O código local de `backend/pom.xml` e `backend/src` foi enviado em arquivo de origem verificado por SHA-256; nenhum arquivo `.env` local foi transferido. A senha inicial foi gerada na VM, sem impressão em chat, e fica em `/opt/biosdeck/release/infra/aws/.env`, com modo `600`, proprietário `root`.

- Diretório da instalação: `/opt/biosdeck/release/infra/aws`; projeto Compose `biosdeck`.
- Docker Engine relatou `25.0.14`; Compose `v5.6.0`, binário ARM64 verificado por checksum da distribuição oficial.
- API: Java Temurin `25.0.5.1`, executando como usuário sem privilégios no contêiner `biosdeck-api-1`.
- Banco: PostgreSQL `17.12`, contêiner `biosdeck-banco-1`, volume `biosdeck_dados-postgres`.
- Imagem inicial do banco fixada em `.env` pelo digest `postgres@sha256:84962f84a57fd2e6333de040999ad81cb6497e10bbf428579955fec06c5db325`.
- API limitada a 768 MiB, heap Java máximo de 384 MiB, Hikari com no máximo 4 conexões e Tomcat com até 20 threads.
- Banco limitado a 512 MiB, `shared_buffers=96MB`, `work_mem=2MB`, `maintenance_work_mem=32MB`, no máximo 20 conexões.
- Compilação limitada a 640 MiB, antes de iniciar os serviços. Não executar builds com a aplicação já rodando nessa VM.
- Reinício dos contêineres: `unless-stopped`; Docker habilitado no boot. Isso não atualiza imagens ou capacidade automaticamente.
- Logs dos contêineres limitados a 3 arquivos de 10 MiB por serviço.

Às 00:55:41 UTC, `verificar-vm.py` passou: HTTP local 200 em `/api/status`, PostgreSQL saudável, volume persistente presente, limites de memória efetivos, zero reinícios, sem OOM, banco sem porta publicada e API somente em `127.0.0.1:8080`. A API consumia 237,1 MiB e o banco 32,27 MiB; o host mostrava 1.063 MiB de memória disponível. É uma medição inicial sem carga de jogadores, não uma capacidade garantida.

Para verificar novamente, sem imprimir segredos:

```bash
sudo python3 /opt/biosdeck/release/infra/aws/verificar-vm.py
```

`preparar-vm.sh` reproduz a preparação do Docker/Compose. `instalar-backend.sh` compila e sobe os serviços na primeira instalação. O instalador recusa uma API em execução e um volume existente sem configuração. Para atualizar: primeiro fazer backup manual do banco, planejar a parada, transferir o código revisado e só então compilar e reiniciar. Não apagar `.env` nem usar `docker compose down -v` para atualizar.

## Resultado da regressão desta instalação

- Verificação da instalação real: passou pelo Systems Manager, comando `9021cb02-4272-4cb5-a125-860abfef02ba`, código de saída 0.
- `ferramentas/regressao.ps1`: executado; os 93 testes Java passaram. A suíte geral parou nas falhas do frontend; a compilação frontend prevista no fim desse script não foi executada.
- Execução complementar do frontend em relatório JUnit: 286 casos registrados, 12 com falha. Os casos se referem a cabeçalhos/fundos, descarte, aviso de carta grátis, telas de duelo, seleção de modos, presets e `erroCampanhaApi.test.mjs`. Não foram alterados arquivos do frontend nesta instalação.
- Pendências manuais: HTTPS/domínio da API, CORS/cookies/OAuth com Amplify, entrada pelo navegador público, desempenho com jogadores simultâneos e ensaio de backup/restauração.

## HTTPS e conexão do frontend - 2026-12-29 UTC

HTTPS ativo em `https://98.92.163.188/api/status`, certificado Let's Encrypt YE2 com SAN IP `98.92.163.188`, validade até 2027-01-04 16:11:50 UTC. Nginx encaminha somente `/api/` para `127.0.0.1:8080`, com `Cache-Control: no-store, private`. Porta 80 atende ACME e redireciona para HTTPS. PostgreSQL e 8080 continuam sem exposição pública. A renovação é agendada pelo timer `biosdeck-certificado.timer`, duas vezes ao dia com atraso aleatório, usando a imagem Certbot fixada por digest em `/etc/biosdeck-certbot-image`. Nenhuma chave privada foi copiada para o projeto.

O IP é o IPv4 público automático atual, não um Elastic IP: se ele mudar após stop/start, será necessário reemitir o certificado e atualizar o proxy e a configuração Nginx. Reiniciar os contêineres não muda esse IP.

A tentativa de adicionar regras HTTP/HTTPS pela stack retornou `UPDATE_ROLLBACK_COMPLETE`: a política bloqueou uma atualização dependente da VM. O bloqueio foi preservado. As duas regras TCP 80/443 foram aplicadas diretamente ao grupo `sg-0f1fb757286c44ebb`, com a autorização para HTTPS; não estão no template atual da stack. O script `configurar-https.sh` reproduz a configuração do host, não cria regras AWS.

Aplicação identificada na API correta: Amplify **Gen 3**, app `biosdeck`, ARN `arn:aws:amplifygen3:us-east-1:435517243591:app/biosdeck`, ambiente `production`, raiz Git `frontend`, branch `main`. A API `amplify:ListApps` antiga não lista essa aplicação.

Proxy de mesma origem preparado em `frontend/api-proxy.mjs`, com adaptador oficial Node.js e configuração `frontend/amplify.jsonc`. O proxy preserva métodos, corpo, cookies e múltiplos `Set-Cookie`, valida TLS e impede cache compartilhado. Isso mantém `credentials: same-origin` e `SameSite=Lax`, sem depender de cookies entre sites. Alteração enviada à `main` em `733ceea`.

Estado da publicação: **pendente de confirmação**. A consulta pública a `https://biosdeck.amplify.app/api/status` ainda retornou 404 após o push. A AWS negou `amplifygen3:ListDeploymentsForApp`; a política complementar de leitura foi atualizada e validada, aguardando liberação para inspecionar a implantação. Não considerar a integração concluída antes de o endpoint responder JSON e validar sessão no site.

Verificações desta etapa: 2 testes novos de proxy passaram; build Vite passou. Empacotamento local do adaptador parou em `EPERM` ao renomear `.amplify.staging-*` no Windows; a publicação Linux precisa ser conferida. Regressão geral: 93 testes Java passaram; frontend com 288 casos, 276 aprovados e as mesmas 12 falhas observadas anteriormente. Login Google real, renovação de sessão e perfil pelo endereço publicado continuam pendentes.

### Conclusão da conexão HTTPS

O estado pendente acima foi resolvido em 2026-12-29 às 01:22:48 UTC. A implantação `almybfa0lz` havia concluído, mas usava o build estático armazenado na aplicação. Após liberar `UpdateApp`, a configuração foi alterada para o adaptador Node.js e saída `.amplify`, preservando raiz `frontend` e instalação `npm ci`. O novo commit `e63c10982f73d7a0d6f5be48c650db455e11f371` disparou a implantação `yj4vzuhe0s`, com build e deploy `SUCCEEDED`. `GetDeployment` confirmou que o alias `https://biosdeck.amplify.app` direciona 100% para essa versão.

Verificação externa pelo domínio de produção:

- `GET /`: 200, HTML.
- `GET /api/status`: 200, JSON da API Java, `Cache-Control: no-store, private`.
- `GET /api/conta/sessao` sem autenticação: 204, sem cache.
- `POST /api/conta/sair` sem autenticação: 204, confirmando o encaminhamento POST, sem criar dados de teste.
- Renovação TLS simulada por Certbot `renew --dry-run`: saída 0, todas as renovações simuladas passaram (comando SSM `a5c472a9-326b-4e67-b995-aba3a9baca0a`).

A conexão frontend/API está publicada e verificada para requisições sem autenticação. O teste unitário do proxy confirma preservação de cookie e múltiplos `Set-Cookie`; login Google e manutenção da sessão de uma conta real ainda precisam de conferência no navegador. Não afirmar que autenticação real ou progressão entre dispositivos foi validada por estes checks.


### Publicação de IA local e PWA

Backend atualizado na mesma VM, com dump PostgreSQL e imagem anterior preservados em `/opt/biosdeck/backups/ia-pwa-20261229` e `biosdeck-api:pre-ia-pwa`. Comando SSM `748b14d8-b4e0-4581-916d-c1857694be73` concluiu com sucesso. Frontend: commit `e62fd1a`, implantação `eez48dch60` concluída; os 149 recursos de instalação foram conferidos no domínio público. O worker servido coincide com o worker da implantação. Nenhuma alteração de capacidade. Relatório: `producao/relatorios/deploy-ia-local-pwa.md` na raiz do workspace.
