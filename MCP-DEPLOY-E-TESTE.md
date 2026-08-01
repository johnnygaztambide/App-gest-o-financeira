# MCP Deploy e Teste

Este guia deixa o fluxo de deploy e validacao do MCP do Finza objetivo e repetivel.

## 1. Pre-requisitos

- Node.js instalado
- acesso ao projeto Supabase correto
- uma conta valida no app Finza
- uma API key MCP criada na tela `Integrações MCP`

Se o `supabase` nao estiver instalado globalmente, use `npx supabase`.

## 2. Publicar migrations

No diretorio do projeto:

```bash
npx supabase db push
```

Isso aplica a migration nova que:

- permite aprovacoes sem `api_key_id`
- adiciona `client_id` e `scopes` em `mcp_oauth_codes`
- cria `mcp_oauth_sessions`

## 3. Definir secrets das edge functions

Garanta que estes secrets existam no projeto Supabase:

- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `FINZA_MCP_BASE_URL`

Exemplo de valor para `FINZA_MCP_BASE_URL`:

```text
https://SEU-PROJETO.supabase.co/functions/v1
```

Se voce for usar dominio proprio depois, troque para a URL publica final do seu gateway MCP.

## 4. Publicar edge functions

```bash
npx supabase functions deploy mcp-server
npx supabase functions deploy mcp-oauth
npx supabase functions deploy mcp-approve
```

## 5. Teste rapido automatizado

Sem instalar nada extra:

```bash
set MCP_BASE_URL=https://SEU-PROJETO.supabase.co/functions/v1
set MCP_API_KEY=tyr_sua_key_aqui
npm run test:mcp
```

O smoke test valida:

- discovery do servidor MCP
- metadata OAuth
- protected resource metadata
- `initialize`
- `tools/list`
- `tools/call` com `get_summary`
- compatibilidade com o modo legado `POST { tool, arguments }`

## 6. Teste manual com API key

```bash
curl -X POST "https://SEU-PROJETO.supabase.co/functions/v1/mcp-server" ^
  -H "Authorization: Bearer tyr_sua_key_aqui" ^
  -H "Content-Type: application/json" ^
  -d "{\"tool\":\"get_summary\",\"arguments\":{}}"
```

## 7. Teste manual MCP JSON-RPC

```bash
curl -X POST "https://SEU-PROJETO.supabase.co/functions/v1/mcp-server" ^
  -H "Authorization: Bearer tyr_sua_key_aqui" ^
  -H "Content-Type: application/json" ^
  -d "{\"jsonrpc\":\"2.0\",\"id\":1,\"method\":\"tools/list\",\"params\":{}}"
```

## 8. Teste OAuth

Use estes endpoints na tela de integracoes ou no cliente externo:

- metadata: `https://SEU-PROJETO.supabase.co/functions/v1/mcp-oauth/.well-known/oauth-authorization-server`
- authorize: `https://SEU-PROJETO.supabase.co/functions/v1/mcp-oauth/authorize`
- token: `https://SEU-PROJETO.supabase.co/functions/v1/mcp-oauth/token`
- protected resource: `https://SEU-PROJETO.supabase.co/functions/v1/mcp-server/.well-known/oauth-protected-resource`

Fluxo esperado:

1. o cliente externo descobre o authorization server
2. o usuario faz login no Finza
3. o cliente troca `code` por token
4. o cliente usa `Bearer <jwt>` no `mcp-server`

## 9. Onde verificar se funcionou

Na tela `Integrações MCP`:

- `API Keys`: confirma uso e expiracao
- `Aprovações`: mostra acoes sensiveis aguardando confirmacao
- `Log`: mostra execucoes bem-sucedidas e falhas

## 10. Problemas comuns

- `401 Unauthorized`: token invalido, expirado ou key revogada
- `403 Forbidden`: escopo insuficiente para a tool chamada
- `202 pending_approval`: comportamento esperado para acoes sensiveis
- `redirect_uri mismatch`: cliente OAuth enviou redirect diferente do autorizado na etapa anterior
- `PKCE verification failed`: `code_verifier` nao bate com o `code_challenge`
