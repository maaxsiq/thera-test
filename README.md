# OVGS - Sistema de Gestao de Ordens de Venda

Solucao full stack para gestao do ciclo de vida de Ordens de Venda, com API REST, interface operacional, cadastros basicos, agendamento, fluxo operacional validado e auditoria.

## Tecnologias

- Node.js com TypeScript
- NestJS
- Prisma ORM
- PostgreSQL
- Docker Compose
- Jest e Supertest
- Swagger/OpenAPI
- React
- Vite
- Logs estruturados
- GitHub Actions

## Como executar

Requisitos recomendados para execucao local: Node.js 20+ e Docker.

```bash
cp .env.example .env
npm install
docker compose up -d postgres
npm run prisma:deploy
npm run prisma:seed
npm run start:dev
```

A API fica em `http://localhost:3000`.

Documentacao Swagger: `http://localhost:3000/docs`.

Em outro terminal, execute o front-end:

```bash
npm run web:dev
```

A interface fica em `http://localhost:5173`.

Tambem e possivel subir banco, API e web juntos:

```bash
docker compose up --build
```

Com Docker Compose:

- API: `http://localhost:3000`
- Web: `http://localhost:5173`
- Swagger: `http://localhost:3000/docs`

## Testes

```bash
npm test
```

Cobertura implementada:

- Teste unitario do fluxo de status.
- Teste unitario rejeitando transicao invalida.
- Teste de integracao HTTP rejeitando OV com transporte nao autorizado.
- Teste unitario rejeitando item inexistente na criacao da OV.
- Teste unitario garantindo auditoria no agendamento.
- Teste de integracao HTTP validando que OV sem itens e rejeitada.

## CI/CD

O workflow `.github/workflows/ci.yml` executa em push e pull request:

- `npm ci`
- `npm run prisma:generate`
- `npm test`
- `npm run build`

## Principais endpoints

- `POST /clients`
- `GET /clients`
- `GET /clients/:id`
- `PATCH /clients/:id`
- `POST /transport-types`
- `GET /transport-types`
- `PATCH /transport-types/:id`
- `POST /items`
- `GET /items`
- `POST /sales-orders`
- `GET /sales-orders?status=&clientId=&transportTypeId=&from=&to=`
- `GET /sales-orders/:id`
- `PATCH /sales-orders/:id/status`
- `PATCH /sales-orders/:id/schedule`
- `PATCH /sales-orders/:id/transport`
- `GET /audit-events?entity=&entityId=`

## Front-end

A interface em `web/` cobre os requisitos de Desenvolvedor Front-end:

- Gestao de Ordens de Venda: criacao, consulta e atualizacao de status.
- Monitoramento operacional: filtros por status, cliente, transporte e data.
- Central de Agendamento: definicao de data, janela e reagendamento.
- Cadastros basicos: clientes, tipos de transporte e itens.
- Integracao com a API real via `fetch`.
- Tratamento de carregamento, mensagens de sucesso/erro e estados vazios.
- Validacoes basicas de entrada por estado dos formularios.

Variavel opcional para apontar o front para outra API:

```bash
VITE_API_URL=http://localhost:3000 npm run web:dev
```

## Modelo de dominio

A Ordem de Venda e o agregado central. Ela pertence a um unico cliente, usa exatamente um tipo de transporte e possui um ou mais itens previamente cadastrados.

O cliente mantem a lista de tipos de transporte autorizados. Ao criar uma OV ou alterar o transporte de uma OV existente, a aplicacao valida essa autorizacao antes de persistir.

O fluxo operacional aceito e:

```text
CRIADA -> PLANEJADA -> AGENDADA -> EM_TRANSPORTE -> ENTREGUE
```

Transicoes fora dessa ordem retornam erro `400`.

## Auditoria

Eventos relevantes sao registrados na tabela `AuditEvent`:

- Criacao de OV.
- Alteracao de status.
- Alteracao de agendamento.
- Alteracao de transporte.

Cada evento registra data/hora, acao, entidade afetada, estado anterior e estado posterior quando aplicavel.

## Logs estruturados

A API usa um logger JSON e um interceptor HTTP global para registrar requisicoes concluídas e falhas com:

- timestamp;
- nivel;
- contexto;
- metodo HTTP;
- rota;
- status code;
- duracao em milissegundos;
- stack trace em erros.

## Arquitetura

A solucao segue uma organizacao modular do NestJS:

- `controllers`: camada HTTP e roteamento.
- `services`: regras de negocio e orquestracao de persistencia.
- `dto`: validacao e formato de entrada.
- `prisma`: acesso ao banco relacional.
- `audit`: trilha de rastreabilidade reutilizavel.
- `common/logging`: logs estruturados e interceptor HTTP.
- `web`: aplicacao React/Vite para operacao do sistema.

Foi evitado codificar modalidades de transporte em regras fixas. Novos tipos sao dados persistidos em `TransportType`, e a regra de negocio depende apenas da autorizacao associada ao cliente.

## Persistencia

O banco escolhido foi PostgreSQL por ser relacional, amplamente conhecido e adequado para consultas operacionais com filtros por status, cliente, transporte e data.

O Prisma centraliza o schema em `prisma/schema.prisma` e as migrations em `prisma/migrations`.

Indices foram adicionados para os filtros esperados de monitoramento:

- `SalesOrder.status`
- `SalesOrder.clientId`
- `SalesOrder.transportTypeId`
- `SalesOrder.createdAt`
- `AuditEvent.entity/entityId`
- `AuditEvent.createdAt`

## Escalabilidade e performance

Para evoluir o sistema, os proximos passos naturais seriam:

- Paginar consultas de OVs e auditoria.
- Separar leitura operacional de escrita transacional em cenarios de alto volume.
- Emitir eventos de dominio para integracoes logisticas e notificacoes.
- Evoluir observabilidade para metricas e tracing distribuido.
- Criar politicas de retencao/arquivamento para auditoria.

As operacoes criticas que alteram OV e auditoria usam transacao para manter consistencia entre o estado atual e a trilha de eventos.

## Trade-offs

- A disponibilidade de agenda foi simplificada, conforme permitido pelo desafio. O endpoint registra data e janela, mas nao implementa motor de capacidade.
- Nao foi adicionada autenticacao/autorizacao para manter o foco no dominio solicitado.
- O desenho usa services diretamente com Prisma em vez de repositories dedicados. Para o tamanho do desafio, isso reduz cerimônia; em um produto maior, repositories ou portas de persistencia poderiam isolar melhor a infraestrutura.
- A auditoria registra snapshots JSON dos campos alterados, o que favorece rastreabilidade simples. Em cenarios regulados, poderia haver versionamento mais formal dos eventos.
