const FUNCTIONS_BASE_URL = process.env.MCP_BASE_URL
  || (process.env.VITE_SUPABASE_URL ? `${process.env.VITE_SUPABASE_URL}/functions/v1` : "");

const MCP_SERVER_URL = process.env.MCP_SERVER_URL || (FUNCTIONS_BASE_URL ? `${FUNCTIONS_BASE_URL}/mcp-server` : "");
const OAUTH_BASE_URL = process.env.MCP_OAUTH_URL || (FUNCTIONS_BASE_URL ? `${FUNCTIONS_BASE_URL}/mcp-oauth` : "");
const API_KEY = process.env.MCP_API_KEY || "";

function fail(message) {
  console.error(`\n[ERRO] ${message}`);
  process.exit(1);
}

async function parseJson(response) {
  const text = await response.text();
  try {
    return text ? JSON.parse(text) : null;
  } catch {
    return text;
  }
}

async function runStep(name, fn) {
  process.stdout.write(`- ${name}... `);
  try {
    const result = await fn();
    console.log("ok");
    return result;
  } catch (error) {
    console.log("falhou");
    throw error;
  }
}

async function main() {
  if (!MCP_SERVER_URL) {
    fail("Defina MCP_BASE_URL ou MCP_SERVER_URL antes de rodar o teste.");
  }

  console.log("Smoke test MCP");
  console.log(`Servidor: ${MCP_SERVER_URL}`);
  console.log(`OAuth:    ${OAUTH_BASE_URL}`);
  console.log(`API key:  ${API_KEY ? "fornecida" : "nao fornecida"}`);

  const discovery = await runStep("GET discovery do servidor MCP", async () => {
    const response = await fetch(MCP_SERVER_URL);
    if (!response.ok) {
      throw new Error(`status ${response.status}`);
    }
    const data = await parseJson(response);
    if (!data?.name || !data?.transport) {
      throw new Error("resposta de discovery invalida");
    }
    return data;
  });

  await runStep("GET protected resource metadata", async () => {
    const response = await fetch(`${MCP_SERVER_URL}/.well-known/oauth-protected-resource`);
    if (!response.ok) {
      throw new Error(`status ${response.status}`);
    }
    const data = await parseJson(response);
    if (!Array.isArray(data?.authorization_servers)) {
      throw new Error("metadata do recurso protegido invalida");
    }
    return data;
  });

  await runStep("GET metadata OAuth", async () => {
    const response = await fetch(`${OAUTH_BASE_URL}/.well-known/oauth-authorization-server`);
    if (!response.ok) {
      throw new Error(`status ${response.status}`);
    }
    const data = await parseJson(response);
    if (!data?.authorization_endpoint || !data?.token_endpoint) {
      throw new Error("metadata OAuth invalida");
    }
    return data;
  });

  if (!API_KEY) {
    console.log("\nSem MCP_API_KEY: os testes autenticados foram pulados.");
    console.log("Para testar initialize/tools/list/tools/call, rode novamente com MCP_API_KEY=tyr_...");
    return;
  }

  const headers = {
    "Content-Type": "application/json",
    "Authorization": `Bearer ${API_KEY}`,
  };

  await runStep("JSON-RPC initialize", async () => {
    const response = await fetch(MCP_SERVER_URL, {
      method: "POST",
      headers,
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "initialize",
        params: {
          protocolVersion: "2025-06-18",
          capabilities: {},
          clientInfo: { name: "finza-smoke-test", version: "1.0.0" },
        },
      }),
    });
    if (!response.ok) {
      throw new Error(`status ${response.status}: ${JSON.stringify(await parseJson(response))}`);
    }
    const data = await parseJson(response);
    if (data?.result?.serverInfo?.name !== discovery.name) {
      throw new Error("initialize retornou serverInfo inesperado");
    }
    return data;
  });

  await runStep("JSON-RPC tools/list", async () => {
    const response = await fetch(MCP_SERVER_URL, {
      method: "POST",
      headers,
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 2,
        method: "tools/list",
        params: {},
      }),
    });
    if (!response.ok) {
      throw new Error(`status ${response.status}: ${JSON.stringify(await parseJson(response))}`);
    }
    const data = await parseJson(response);
    if (!Array.isArray(data?.result?.tools) || data.result.tools.length === 0) {
      throw new Error("nenhuma tool retornada");
    }
    return data;
  });

  await runStep("JSON-RPC tools/call get_summary", async () => {
    const response = await fetch(MCP_SERVER_URL, {
      method: "POST",
      headers,
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 3,
        method: "tools/call",
        params: {
          name: "get_summary",
          arguments: {},
        },
      }),
    });
    if (!response.ok) {
      throw new Error(`status ${response.status}: ${JSON.stringify(await parseJson(response))}`);
    }
    const data = await parseJson(response);
    if (data?.result?.isError) {
      throw new Error(`tools/call retornou erro: ${JSON.stringify(data.result)}`);
    }
    return data;
  });

  await runStep("Modo legado POST { tool, arguments }", async () => {
    const response = await fetch(MCP_SERVER_URL, {
      method: "POST",
      headers,
      body: JSON.stringify({
        tool: "get_summary",
        arguments: {},
      }),
    });
    if (!response.ok) {
      throw new Error(`status ${response.status}: ${JSON.stringify(await parseJson(response))}`);
    }
    const data = await parseJson(response);
    if (!data?.success) {
      throw new Error("modo legado nao retornou success");
    }
    return data;
  });

  console.log("\nSmoke test concluido com sucesso.");
}

main().catch((error) => {
  fail(error instanceof Error ? error.message : String(error));
});
