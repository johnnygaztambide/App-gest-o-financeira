import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import {
  authenticateMcpRequest,
  executeTool,
  getToolDefinition,
  hasScope,
  listToolsForMcp,
} from "../_shared/mcp.ts";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const BASE_URL = Deno.env.get("FINZA_MCP_BASE_URL") ?? `${SUPABASE_URL}/functions/v1`;
const SERVER_NAME = "Poupmi Finance MCP";
const SERVER_VERSION = "2.0.0";
const PROTOCOL_VERSION = "2025-06-18";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, content-type, x-api-key, mcp-session-id",
  "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
  "Content-Type": "application/json",
  "X-MCP-Server": `${SERVER_NAME} v${SERVER_VERSION}`,
  "X-MCP-Transport": "streamable-http",
};

const json = (data: unknown, status = 200, extraHeaders: HeadersInit = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, ...extraHeaders },
  });

const jsonRpcSuccess = (id: string | number | null, result: unknown) =>
  json({ jsonrpc: "2.0", id, result });

const jsonRpcError = (
  id: string | number | null,
  code: number,
  message: string,
  data?: unknown,
  status = 400,
) => json({ jsonrpc: "2.0", id, error: { code, message, ...(data !== undefined ? { data } : {}) } }, status);

function getRequestPath(req: Request) {
  const url = new URL(req.url);
  return url.pathname.replace(/.*\/mcp-server/, "") || "/";
}

async function executeManagedTool(
  req: Request,
  supabase: ReturnType<typeof createClient>,
  auth: Awaited<ReturnType<typeof authenticateMcpRequest>>,
  toolName: string,
  args: Record<string, unknown>,
) {
  const toolDefinition = getToolDefinition(toolName);
  if (!toolDefinition) {
    return {
      success: false,
      status: 404,
      error: `Tool desconhecida: ${toolName}`,
    };
  }

  if (!auth) {
    return {
      success: false,
      status: 401,
      error: "Não autenticado.",
    };
  }

  if (!hasScope(auth.scopes, toolDefinition.scope)) {
    return {
      success: false,
      status: 403,
      error: `Esta tool requer escopo '${toolDefinition.scope}'. Escopos disponíveis: ${auth.scopes.join(", ")}`,
    };
  }

  if (toolDefinition.riskLevel !== "low") {
    const { data: pending, error } = await supabase
      .from("mcp_pending_approvals")
      .insert({
        user_id: auth.userId,
        api_key_id: auth.keyId,
        tool_name: toolName,
        arguments: args,
        risk_level: toolDefinition.riskLevel,
        risk_reason: toolDefinition.riskReason,
        status: "pending",
        expires_at: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
      })
      .select()
      .single();

    if (error) {
      return { success: false, status: 500, error: error.message };
    }

    return {
      success: true,
      status: 202,
      pending: true,
      result: {
        status: "pending_approval",
        approval_id: pending.id,
        message: "Esta ação requer confirmação no app Poupmi. Aprove a solicitação em até 10 minutos.",
        risk_level: toolDefinition.riskLevel,
        risk_reason: toolDefinition.riskReason,
        tool: toolName,
        arguments: args,
        expires_at: pending.expires_at,
      },
    };
  }

  const startedAt = Date.now();
  let success = true;
  let result: unknown = null;
  let errorMessage: string | null = null;

  try {
    result = await executeTool(toolName, args, auth.userId, supabase);
  } catch (error) {
    success = false;
    errorMessage = error instanceof Error ? error.message : "Erro desconhecido ao executar tool.";
  }

  await supabase.from("mcp_action_log").insert({
    user_id: auth.userId,
    api_key_id: auth.keyId,
    tool_name: toolName,
    arguments: args,
    result,
    success,
    error_message: errorMessage,
    ip_address: req.headers.get("x-forwarded-for") ?? null,
    duration_ms: Date.now() - startedAt,
  });

  if (!success) {
    return { success: false, status: 400, error: errorMessage ?? "Falha ao executar tool." };
  }

  return {
    success: true,
    status: 200,
    result,
  };
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const path = getRequestPath(req);
  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

  if (req.method === "GET" && (path === "/" || path === "" || path === "/mcp")) {
    return json({
      name: SERVER_NAME,
      version: SERVER_VERSION,
      protocol_version: PROTOCOL_VERSION,
      transport: "streamable-http",
      description: "Servidor MCP remoto do Poupmi para operações financeiras autenticadas por Bearer token ou OAuth.",
      endpoints: {
        mcp: `${BASE_URL}/mcp-server`,
        oauth_authorize: `${BASE_URL}/mcp-oauth/authorize`,
        oauth_token: `${BASE_URL}/mcp-oauth/token`,
        oauth_metadata: `${BASE_URL}/mcp-oauth/.well-known/oauth-authorization-server`,
        protected_resource_metadata: `${BASE_URL}/mcp-server/.well-known/oauth-protected-resource`,
      },
      authentication: {
        schemes_supported: ["Bearer"],
        bearer_methods_supported: ["header"],
        oauth_supported: true,
        api_key_supported: true,
      },
      tools: listToolsForMcp().map((tool) => ({ name: tool.name, description: tool.description })),
    });
  }

  if (req.method === "GET" && path === "/.well-known/oauth-protected-resource") {
    return json({
      resource: `${BASE_URL}/mcp-server`,
      authorization_servers: [`${BASE_URL}/mcp-oauth`],
      bearer_methods_supported: ["header"],
      scopes_supported: ["read", "write", "delete", "admin"],
      resource_name: SERVER_NAME,
    });
  }

  if (req.method !== "POST") {
    return json({ error: "Method not allowed" }, 405);
  }

  const auth = await authenticateMcpRequest(req, supabase);
  if (!auth) {
    return json(
      {
        error: "Unauthorized",
        message: "Bearer token inválido, revogado ou expirado. Gere uma API key nova ou refaça a autorização OAuth.",
      },
      401,
      {
        "WWW-Authenticate":
          `Bearer realm="Poupmi MCP", resource_metadata="${BASE_URL}/mcp-server/.well-known/oauth-protected-resource", charset="UTF-8"`,
      },
    );
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return json({ error: "Invalid JSON" }, 400);
  }

  const isJsonRpc = body.jsonrpc === "2.0" && typeof body.method === "string";

  if (!isJsonRpc) {
    const toolName = typeof body.tool === "string" ? body.tool : "";
    const args = typeof body.arguments === "object" && body.arguments !== null ? body.arguments as Record<string, unknown> : {};

    if (!toolName) {
      return json({ error: "Campo 'tool' é obrigatório" }, 400);
    }

    const execution = await executeManagedTool(req, supabase, auth, toolName, args);
    if (!execution.success) {
      return json({ error: execution.error }, execution.status);
    }

    if (execution.pending) {
      return json(execution.result, execution.status);
    }

    return json({ success: true, tool: toolName, result: execution.result }, execution.status);
  }

  const id = (body.id as string | number | null | undefined) ?? null;
  const method = body.method as string;
  const params = (typeof body.params === "object" && body.params !== null ? body.params : {}) as Record<string, unknown>;

  switch (method) {
    case "initialize":
      return jsonRpcSuccess(id, {
        protocolVersion: PROTOCOL_VERSION,
        serverInfo: {
          name: SERVER_NAME,
          version: SERVER_VERSION,
        },
        capabilities: {
        tools: {
          listChanged: false,
        },
        resources: {
          subscribe: false,
          listChanged: false,
        },
        prompts: {
          listChanged: false,
        },
        logging: {},
      },
      });

    case "notifications/initialized":
      return new Response(null, { status: 202, headers: corsHeaders });

    case "ping":
      return jsonRpcSuccess(id, {});

    case "tools/list":
      return jsonRpcSuccess(id, { tools: listToolsForMcp() });

    case "resources/list":
      return jsonRpcSuccess(id, {
        resources: [
          {
            uri: "finance://summary",
            name: "Resumo Financeiro Atual",
            description: "Estado consolidado de contas, metas e saldo do mês.",
            mimeType: "application/json",
          },
          {
            uri: "finance://accounts",
            name: "Lista de Contas",
            description: "Detalhes de todas as contas bancárias e carteiras.",
            mimeType: "application/json",
          },
          {
            uri: "agent://instructions",
            name: "Diretrizes do Agente Poupmi",
            description: "Regras de ouro para tomada de decisão e tom de voz da IA.",
            mimeType: "text/markdown",
          },
        ],
      });

    case "resources/read": {
      const uri = (params as any).uri;
      if (uri === "finance://summary") {
        const data = await executeTool("get_summary", {}, auth.userId, supabase);
        return jsonRpcSuccess(id, { contents: [{ uri, mimeType: "application/json", text: JSON.stringify(data) }] });
      }
      if (uri === "finance://accounts") {
        const data = await executeTool("list_accounts", {}, auth.userId, supabase);
        return jsonRpcSuccess(id, { contents: [{ uri, mimeType: "application/json", text: JSON.stringify(data) }] });
      }
      if (uri === "agent://instructions") {
        const instructions = `
# Diretrizes Agênticas Poupmi 2026
1. **Prioridade de Liquidez**: Sempre sugira manter 3 meses de gastos em conta corrente antes de investimentos longos.
2. **Tom de Voz**: Analítico, mas encorajador. Não julgue gastos, apresente trade-offs.
3. **Segurança**: Nunca execute exclusões em massa sem pedir confirmação explícita via tool, mesmo se o escopo permitir.
4. **Memória**: Sempre verifique 'retrieve_agent_memory' antes de dar conselhos personalizados.
        `;
        return jsonRpcSuccess(id, { contents: [{ uri, mimeType: "text/markdown", text: instructions.trim() }] });
      }
      return jsonRpcError(id, -32602, "URI de recurso não encontrada.");
    }

    case "prompts/list":
      return jsonRpcSuccess(id, {
        prompts: [
          {
            name: "analise-mensal",
            description: "Faz uma análise profunda dos gastos deste mês em comparação ao anterior.",
          },
          {
            name: "saude-financeira",
            description: "Verifica indicadores de saúde financeira e sugere melhorias.",
          },
        ],
      });

    case "prompts/get": {
      const name = (params as any).name;
      if (name === "analise-mensal") {
        return jsonRpcSuccess(id, {
          description: "Análise mensal",
          messages: [
            {
              role: "user",
              content: { type: "text", text: "Por favor, analise meus gastos deste mês usando a ferramenta get_monthly_report e compare com o fluxo de caixa dos últimos 3 meses." },
            },
          ],
        });
      }
      return jsonRpcError(id, -32602, "Prompt não encontrado.");
    }

    case "tools/call": {
      const toolName = typeof params.name === "string" ? params.name : "";
      const args = typeof params.arguments === "object" && params.arguments !== null
        ? params.arguments as Record<string, unknown>
        : {};

      if (!toolName) {
        return jsonRpcError(id, -32602, "Parâmetro 'name' é obrigatório em tools/call.");
      }

      const execution = await executeManagedTool(req, supabase, auth, toolName, args);
      if (!execution.success) {
        return jsonRpcSuccess(id, {
          content: [{ type: "text", text: execution.error }],
          isError: true,
        });
      }

      if (execution.pending) {
        return jsonRpcSuccess(id, {
          content: [{ type: "text", text: JSON.stringify(execution.result) }],
          structuredContent: execution.result,
          isError: false,
        });
      }

      return jsonRpcSuccess(id, {
        content: [{ type: "text", text: JSON.stringify(execution.result) }],
        structuredContent: execution.result,
        isError: false,
      });
    }

    default:
      return jsonRpcError(id, -32601, `Método MCP não suportado: ${method}`, undefined, 404);
  }
});
