import type { SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2";

export type McpScope = "read" | "write" | "delete" | "admin";
export type McpRiskLevel = "low" | "medium" | "high" | "critical";

export interface AuthContext {
  userId: string;
  keyId: string | null;
  scopes: McpScope[];
  authType: "api_key" | "oauth";
  clientId: string | null;
}

interface ToolDefinition {
  name: string;
  title: string;
  description: string;
  scope: McpScope;
  riskLevel: McpRiskLevel;
  riskReason: string;
  inputSchema: Record<string, unknown>;
}

const objectSchema = (
  properties: Record<string, unknown>,
  required: string[] = [],
): Record<string, unknown> => ({
  type: "object",
  properties,
  ...(required.length > 0 ? { required } : {}),
  additionalProperties: false,
});

const monthSchema = { type: "string", pattern: "^\\d{4}-\\d{2}$", description: "Mês no formato YYYY-MM" };
const idSchema = { type: "string", format: "uuid" };
const moneySchema = { type: "number" };

export const TOOL_DEFINITIONS: Record<string, ToolDefinition> = {
  get_summary: {
    name: "get_summary",
    title: "Resumo financeiro",
    description: "Retorna um resumo financeiro do mês atual com saldo, contas e progresso de metas.",
    scope: "read",
    riskLevel: "low",
    riskReason: "",
    inputSchema: objectSchema({}),
  },
  list_transactions: {
    name: "list_transactions",
    title: "Listar transações",
    description: "Lista transações filtrando por mês, tipo, categoria, busca textual e limite.",
    scope: "read",
    riskLevel: "low",
    riskReason: "",
    inputSchema: objectSchema({
      limit: { type: "integer", minimum: 1, maximum: 200, default: 20 },
      month: monthSchema,
      type: { type: "string", enum: ["income", "expense"] },
      category_id: idSchema,
      search: { type: "string" },
    }),
  },
  get_transaction: {
    name: "get_transaction",
    title: "Obter transação",
    description: "Busca os detalhes de uma transação específica.",
    scope: "read",
    riskLevel: "low",
    riskReason: "",
    inputSchema: objectSchema({ id: idSchema }, ["id"]),
  },
  list_accounts: {
    name: "list_accounts",
    title: "Listar contas",
    description: "Lista todas as contas financeiras do usuário.",
    scope: "read",
    riskLevel: "low",
    riskReason: "",
    inputSchema: objectSchema({}),
  },
  list_goals: {
    name: "list_goals",
    title: "Listar metas",
    description: "Lista metas financeiras com progresso calculado.",
    scope: "read",
    riskLevel: "low",
    riskReason: "",
    inputSchema: objectSchema({}),
  },
  list_budgets: {
    name: "list_budgets",
    title: "Listar orçamentos",
    description: "Lista orçamentos do mês e ano informados ou do período atual.",
    scope: "read",
    riskLevel: "low",
    riskReason: "",
    inputSchema: objectSchema({
      month: { type: "integer", minimum: 1, maximum: 12 },
      year: { type: "integer", minimum: 2000 },
    }),
  },
  list_categories: {
    name: "list_categories",
    title: "Listar categorias",
    description: "Lista categorias financeiras cadastradas pelo usuário.",
    scope: "read",
    riskLevel: "low",
    riskReason: "",
    inputSchema: objectSchema({}),
  },
  list_subscriptions: {
    name: "list_subscriptions",
    title: "Listar assinaturas",
    description: "Lista assinaturas e cobranças recorrentes.",
    scope: "read",
    riskLevel: "low",
    riskReason: "",
    inputSchema: objectSchema({}),
  },
  list_debts: {
    name: "list_debts",
    title: "Listar dívidas",
    description: "Lista dívidas e calcula o total em aberto.",
    scope: "read",
    riskLevel: "low",
    riskReason: "",
    inputSchema: objectSchema({}),
  },
  get_cashflow: {
    name: "get_cashflow",
    title: "Fluxo de caixa",
    description: "Retorna a evolução mensal de receitas, despesas e saldo líquido.",
    scope: "read",
    riskLevel: "low",
    riskReason: "",
    inputSchema: objectSchema({
      months: { type: "integer", minimum: 1, maximum: 24, default: 6 },
    }),
  },
  get_net_worth: {
    name: "get_net_worth",
    title: "Patrimônio líquido",
    description: "Calcula ativos, passivos e patrimônio líquido.",
    scope: "read",
    riskLevel: "low",
    riskReason: "",
    inputSchema: objectSchema({}),
  },
  get_monthly_report: {
    name: "get_monthly_report",
    title: "Relatório mensal",
    description: "Retorna resumo do mês com receitas, despesas e gastos por categoria.",
    scope: "read",
    riskLevel: "low",
    riskReason: "",
    inputSchema: objectSchema({
      month: { type: "integer", minimum: 1, maximum: 12 },
      year: { type: "integer", minimum: 2000 },
    }),
  },
  get_spending_by_category: {
    name: "get_spending_by_category",
    title: "Gastos por categoria",
    description: "Agrupa gastos de um mês por categoria.",
    scope: "read",
    riskLevel: "low",
    riskReason: "",
    inputSchema: objectSchema({
      month: { type: "integer", minimum: 1, maximum: 12 },
      year: { type: "integer", minimum: 2000 },
    }),
  },
  create_transaction: {
    name: "create_transaction",
    title: "Criar transação",
    description: "Cria uma nova transação financeira.",
    scope: "write",
    riskLevel: "low",
    riskReason: "",
    inputSchema: objectSchema({
      type: { type: "string", enum: ["income", "expense"] },
      description: { type: "string", minLength: 1 },
      amount: moneySchema,
      date: { type: "string", format: "date" },
      account_id: idSchema,
      category_id: idSchema,
      paid: { type: "boolean", default: true },
      notes: { type: "string" },
      tags: { type: ["array", "null"], items: { type: "string" } },
    }, ["type", "description", "amount", "date"]),
  },
  update_transaction: {
    name: "update_transaction",
    title: "Atualizar transação",
    description: "Atualiza uma transação existente.",
    scope: "write",
    riskLevel: "low",
    riskReason: "",
    inputSchema: objectSchema({
      id: idSchema,
      type: { type: "string", enum: ["income", "expense"] },
      description: { type: "string" },
      amount: moneySchema,
      date: { type: "string", format: "date" },
      account_id: { anyOf: [idSchema, { type: "null" }] },
      category_id: { anyOf: [idSchema, { type: "null" }] },
      paid: { type: "boolean" },
      notes: { anyOf: [{ type: "string" }, { type: "null" }] },
    }, ["id"]),
  },
  create_goal: {
    name: "create_goal",
    title: "Criar meta",
    description: "Cria uma nova meta financeira.",
    scope: "write",
    riskLevel: "low",
    riskReason: "",
    inputSchema: objectSchema({
      name: { type: "string", minLength: 1 },
      target_amount: moneySchema,
      deadline: { type: "string", format: "date" },
      icon: { type: "string" },
      color: { type: "string" },
    }, ["name", "target_amount"]),
  },
  update_goal: {
    name: "update_goal",
    title: "Atualizar meta",
    description: "Atualiza uma meta existente.",
    scope: "write",
    riskLevel: "low",
    riskReason: "",
    inputSchema: objectSchema({
      id: idSchema,
      name: { type: "string" },
      target_amount: moneySchema,
      current_amount: moneySchema,
      deadline: { anyOf: [{ type: "string", format: "date" }, { type: "null" }] },
      icon: { type: "string" },
      color: { type: "string" },
    }, ["id"]),
  },
  contribute_to_goal: {
    name: "contribute_to_goal",
    title: "Aportar em meta",
    description: "Adiciona um valor ao progresso de uma meta.",
    scope: "write",
    riskLevel: "low",
    riskReason: "",
    inputSchema: objectSchema({ id: idSchema, amount: moneySchema }, ["id", "amount"]),
  },
  // NOVAS TOOLS ESTRATÉGICAS
  analyze_financial_health: {
    name: "analyze_financial_health",
    title: "Analisar saúde financeira",
    description: "Executa um diagnóstico completo da saúde financeira do usuário baseado em dívidas, reservas e fluxo de caixa.",
    scope: "read",
    riskLevel: "low",
    riskReason: "",
    inputSchema: objectSchema({}),
  },
  predict_future_balance: {
    name: "predict_future_balance",
    title: "Prever saldo futuro",
    description: "Calcula a projeção de saldo para os próximos meses baseado na média de gastos e receitas.",
    scope: "read",
    riskLevel: "low",
    riskReason: "",
    inputSchema: objectSchema({ months: { type: "integer", minimum: 1, maximum: 12, default: 3 } }),
  },
  create_budget: {
    name: "create_budget",
    title: "Criar orçamento",
    description: "Cria um orçamento para categoria e período.",
    scope: "write",
    riskLevel: "low",
    riskReason: "",
    inputSchema: objectSchema({
      category_id: idSchema,
      planned_amount: moneySchema,
      month: { type: "integer", minimum: 1, maximum: 12 },
      year: { type: "integer", minimum: 2000 },
    }, ["planned_amount"]),
  },
  create_subscription: {
    name: "create_subscription",
    title: "Criar assinatura",
    description: "Cria uma nova assinatura recorrente.",
    scope: "write",
    riskLevel: "low",
    riskReason: "",
    inputSchema: objectSchema({
      name: { type: "string", minLength: 1 },
      amount: moneySchema,
      frequency: { type: "string", default: "monthly" },
      next_billing_date: { type: "string", format: "date" },
      category_id: idSchema,
    }, ["name", "amount"]),
  },
  create_debt: {
    name: "create_debt",
    title: "Criar dívida",
    description: "Cria um registro de dívida.",
    scope: "write",
    riskLevel: "low",
    riskReason: "",
    inputSchema: objectSchema({
      name: { type: "string", minLength: 1 },
      balance: moneySchema,
      monthly_rate: { type: "number", default: 0 },
      minimum_payment: { type: "number", default: 0 },
      creditor: { type: "string" },
      category: { type: "string", default: "loan" },
    }, ["name", "balance"]),
  },
  delete_transaction: {
    name: "delete_transaction",
    title: "Excluir transação",
    description: "Remove permanentemente uma transação.",
    scope: "delete",
    riskLevel: "medium",
    riskReason: "Esta ação irá remover permanentemente a transação e não pode ser desfeita.",
    inputSchema: objectSchema({ id: idSchema }, ["id"]),
  },
  delete_goal: {
    name: "delete_goal",
    title: "Excluir meta",
    description: "Remove uma meta e seu progresso.",
    scope: "delete",
    riskLevel: "medium",
    riskReason: "A meta e todo seu progresso serão perdidos.",
    inputSchema: objectSchema({ id: idSchema }, ["id"]),
  },
  delete_budget: {
    name: "delete_budget",
    title: "Excluir orçamento",
    description: "Remove um orçamento existente.",
    scope: "delete",
    riskLevel: "medium",
    riskReason: "O orçamento será removido.",
    inputSchema: objectSchema({ id: idSchema }, ["id"]),
  },
  bulk_categorize: {
    name: "bulk_categorize",
    title: "Categorizar em lote",
    description: "Recategoriza múltiplas transações de uma vez.",
    scope: "write",
    riskLevel: "medium",
    riskReason: "Isso irá recategorizar múltiplas transações de uma vez.",
    inputSchema: objectSchema({
      category_id: idSchema,
      transaction_ids: { type: "array", minItems: 1, items: idSchema },
    }, ["category_id", "transaction_ids"]),
  },
  delete_all_transactions_month: {
    name: "delete_all_transactions_month",
    title: "Excluir transações do mês",
    description: "Apaga todas as transações do mês informado.",
    scope: "delete",
    riskLevel: "high",
    riskReason: "ATENÇÃO: Isso irá deletar TODAS as transações do mês selecionado. Ação irreversível.",
    inputSchema: objectSchema({
      month: { type: "integer", minimum: 1, maximum: 12 },
      year: { type: "integer", minimum: 2000 },
    }, ["month", "year"]),
  },
  update_profile: {
    name: "update_profile",
    title: "Atualizar perfil",
    description: "Atualiza dados básicos do perfil do usuário.",
    scope: "admin",
    riskLevel: "high",
    riskReason: "Isso irá alterar as configurações do seu perfil.",
    inputSchema: objectSchema({
      full_name: { type: "string" },
      currency: { type: "string" },
      language: { type: "string" },
    }),
  },
  delete_account: {
    name: "delete_account",
    title: "Excluir conta",
    description: "Apaga uma conta financeira.",
    scope: "delete",
    riskLevel: "critical",
    riskReason: "CRÍTICO: Deletar uma conta remove todos os dados associados permanentemente.",
    inputSchema: objectSchema({ id: idSchema }, ["id"]),
  },
  reset_all_data: {
    name: "reset_all_data",
    title: "Resetar todos os dados",
    description: "Apaga todos os dados financeiros do usuário.",
    scope: "admin",
    riskLevel: "critical",
    riskReason: "CRÍTICO: Isso irá apagar TODOS os seus dados financeiros. Ação completamente irreversível.",
    inputSchema: objectSchema({}),
  },
  // AGENTIC MEMORY TOOLS (2026)
  store_agent_memory: {
    name: "store_agent_memory",
    title: "Guardar memória do agente",
    description: "Salva um fato importante ou preferência do usuário para consultas futuras pela IA.",
    scope: "write",
    riskLevel: "low",
    riskReason: "",
    inputSchema: objectSchema({
      key: { type: "string" },
      value: { type: "object" },
      importance: { type: "integer", minimum: 1, maximum: 10 }
    }, ["key", "value"]),
  },
  retrieve_agent_memory: {
    name: "retrieve_agent_memory",
    title: "Recuperar memórias",
    description: "Busca fatos salvos anteriormente para contextualizar a análise.",
    scope: "read",
    riskLevel: "low",
    riskReason: "",
    inputSchema: objectSchema({
      search: { type: "string" }
    }),
  },
};

export function listToolsForMcp() {
  return Object.values(TOOL_DEFINITIONS).map((tool) => ({
    name: tool.name,
    title: tool.title,
    description: tool.description,
    inputSchema: tool.inputSchema,
    annotations: {
      readOnlyHint: tool.scope === "read",
      openWorldHint: false,
      destructiveHint: tool.scope === "delete" || tool.name === "reset_all_data",
      idempotentHint: tool.scope === "read",
    },
  }));
}

export function getToolDefinition(toolName: string) {
  return TOOL_DEFINITIONS[toolName];
}

export function normalizeScopes(scopes: unknown): McpScope[] {
  if (!Array.isArray(scopes)) return ["read"];
  const allowed = new Set<McpScope>(["read", "write", "delete", "admin"]);
  const normalized = scopes.filter((scope): scope is McpScope => typeof scope === "string" && allowed.has(scope as McpScope));
  return normalized.length > 0 ? normalized : ["read"];
}

export async function sha256Hex(value: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(value);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function sha256Base64Url(value: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(value);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return btoa(String.fromCharCode(...hashArray))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=/g, "");
}

export async function authenticateMcpRequest(req: Request, supabase: SupabaseClient): Promise<AuthContext | null> {
  const auth = req.headers.get("Authorization") ?? req.headers.get("authorization");
  if (!auth?.startsWith("Bearer ")) return null;

  const token = auth.slice(7).trim();
  if (!token) return null;

  if (!token.startsWith("tyr_") && token.includes(".")) {
    const { data: { user }, error } = await supabase.auth.getUser(token);
    if (error || !user) return null;

    const tokenHash = await sha256Hex(token);
    const { data: oauthSession } = await supabase
      .from("mcp_oauth_sessions")
      .select("client_id, scopes, expires_at, revoked")
      .eq("token_hash", tokenHash)
      .maybeSingle();

    if (oauthSession?.revoked) return null;
    if (oauthSession?.expires_at && new Date(oauthSession.expires_at) < new Date()) return null;

    return {
      userId: user.id,
      keyId: null,
      scopes: normalizeScopes(oauthSession?.scopes ?? ["read", "write", "delete", "admin"]),
      authType: "oauth",
      clientId: oauthSession?.client_id ?? null,
    };
  }

  const keyHash = await sha256Hex(token);
  const { data: keyRow, error } = await supabase
    .from("mcp_api_keys")
    .select("id, user_id, scopes, revoked, expires_at")
    .eq("key_hash", keyHash)
    .single();

  if (error || !keyRow || keyRow.revoked) return null;
  if (keyRow.expires_at && new Date(keyRow.expires_at) < new Date()) return null;

  await supabase
    .from("mcp_api_keys")
    .update({ last_used_at: new Date().toISOString() })
    .eq("id", keyRow.id);

  return {
    userId: keyRow.user_id,
    keyId: keyRow.id,
    scopes: normalizeScopes(keyRow.scopes),
    authType: "api_key",
    clientId: null,
  };
}

export function hasScope(scopes: McpScope[], required: McpScope): boolean {
  if (scopes.includes("admin")) return true;
  if (required === "read" && (scopes.includes("read") || scopes.includes("write"))) return true;
  return scopes.includes(required);
}

function getMonthRange(year: number, month: number) {
  const firstDayDate = new Date(Date.UTC(year, month - 1, 1));
  const nextMonthDate = new Date(Date.UTC(year, month, 1));

  return {
    firstDay: firstDayDate.toISOString().split("T")[0],
    nextMonthFirstDay: nextMonthDate.toISOString().split("T")[0],
  };
}

export async function executeTool(
  toolName: string,
  args: Record<string, unknown>,
  userId: string,
  supabase: SupabaseClient,
): Promise<unknown> {
  switch (toolName) {
    case "get_summary": {
      const now = new Date();
      const { firstDay } = getMonthRange(now.getUTCFullYear(), now.getUTCMonth() + 1);
      const [txRes, accRes, goalRes] = await Promise.all([
        supabase.from("transactions").select("type, amount, paid").eq("user_id", userId).gte("date", firstDay),
        supabase.from("accounts").select("name, balance, include_in_total").eq("user_id", userId),
        supabase.from("goals").select("name, current_amount, target_amount").eq("user_id", userId),
      ]);

      const txs = txRes.data ?? [];
      const income = txs.filter((t: any) => t.type === "income").reduce((sum: number, t: any) => sum + Number(t.amount), 0);
      const expense = txs.filter((t: any) => t.type === "expense").reduce((sum: number, t: any) => sum + Number(t.amount), 0);
      const totalBalance = (accRes.data ?? [])
        .filter((account: any) => account.include_in_total)
        .reduce((sum: number, account: any) => sum + Number(account.balance), 0);

      return {
        month: `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}`,
        income,
        expense,
        balance: income - expense,
        total_account_balance: totalBalance,
        accounts: accRes.data ?? [],
        goals_count: (goalRes.data ?? []).length,
        goals: (goalRes.data ?? []).map((goal: any) => ({
          name: goal.name,
          progress_pct: Number(goal.target_amount) > 0
            ? Math.round((Number(goal.current_amount) / Number(goal.target_amount)) * 100)
            : 0,
        })),
      };
    }

    case "list_transactions": {
      const { limit = 20, month, type, category_id, search } = args as {
        limit?: number;
        month?: string;
        type?: string;
        category_id?: string;
        search?: string;
      };

      let query = supabase
        .from("transactions")
        .select("*, categories(name, icon)")
        .eq("user_id", userId)
        .order("date", { ascending: false })
        .limit(limit);

      if (month) {
        const [yearPart, monthPart] = month.split("-").map(Number);
        const { firstDay, nextMonthFirstDay } = getMonthRange(yearPart, monthPart);
        query = query.gte("date", firstDay).lt("date", nextMonthFirstDay);
      }
      if (type) query = query.eq("type", type);
      if (category_id) query = query.eq("category_id", category_id);
      if (search) query = query.ilike("description", `%${search}%`);

      const { data, error } = await query;
      if (error) throw error;
      return { transactions: data ?? [], count: data?.length ?? 0 };
    }

    case "get_transaction": {
      const { id } = args as { id: string };
      const { data, error } = await supabase
        .from("transactions")
        .select("*, categories(name, icon)")
        .eq("id", id)
        .eq("user_id", userId)
        .single();
      if (error) throw error;
      return data;
    }

    case "list_accounts": {
      const { data, error } = await supabase.from("accounts").select("*").eq("user_id", userId).order("name");
      if (error) throw error;
      return { accounts: data ?? [] };
    }

    case "list_goals": {
      const { data, error } = await supabase.from("goals").select("*").eq("user_id", userId).order("created_at", { ascending: false });
      if (error) throw error;
      return {
        goals: (data ?? []).map((goal: any) => ({
          ...goal,
          progress_pct: Number(goal.target_amount) > 0
            ? Math.round((Number(goal.current_amount) / Number(goal.target_amount)) * 100)
            : 0,
        })),
      };
    }

    case "list_budgets": {
      const now = new Date();
      const month = Number((args as { month?: number }).month ?? (now.getUTCMonth() + 1));
      const year = Number((args as { year?: number }).year ?? now.getUTCFullYear());
      const { data, error } = await supabase
        .from("budgets")
        .select("*, categories(name, icon)")
        .eq("user_id", userId)
        .eq("month", month)
        .eq("year", year);
      if (error) throw error;
      return { budgets: data ?? [], month, year };
    }

    case "list_categories": {
      const { data, error } = await supabase.from("categories").select("*").eq("user_id", userId).order("name");
      if (error) throw error;
      return { categories: data ?? [] };
    }

    case "list_subscriptions": {
      const { data, error } = await supabase.from("subscriptions").select("*").eq("user_id", userId).order("name");
      if (error) throw error;
      return { subscriptions: data ?? [] };
    }

    case "list_debts": {
      const { data, error } = await supabase.from("debts").select("*").eq("user_id", userId).order("balance", { ascending: false });
      if (error) throw error;
      const total = (data ?? []).reduce((sum: number, debt: any) => sum + Number(debt.balance), 0);
      return { debts: data ?? [], total_debt: total };
    }

    case "get_cashflow": {
      const months = Number((args as { months?: number }).months ?? 6);
      const since = new Date();
      since.setUTCMonth(since.getUTCMonth() - months + 1, 1);
      since.setUTCHours(0, 0, 0, 0);

      const { data, error } = await supabase
        .from("transactions")
        .select("type, amount, date")
        .eq("user_id", userId)
        .gte("date", since.toISOString().split("T")[0]);
      if (error) throw error;

      const monthNames = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
      const monthlyMap: Record<string, { month: string; year: number; income: number; expense: number; net: number }> = {};

      for (let index = 0; index < months; index += 1) {
        const date = new Date(Date.UTC(since.getUTCFullYear(), since.getUTCMonth() + index, 1));
        const key = `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
        monthlyMap[key] = {
          month: monthNames[date.getUTCMonth()],
          year: date.getUTCFullYear(),
          income: 0,
          expense: 0,
          net: 0,
        };
      }

      (data ?? []).forEach((transaction: any) => {
        const date = new Date(transaction.date);
        const key = `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
        if (!monthlyMap[key]) return;
        if (transaction.type === "income") monthlyMap[key].income += Number(transaction.amount);
        else monthlyMap[key].expense += Number(transaction.amount);
      });

      Object.values(monthlyMap).forEach((monthEntry) => {
        monthEntry.net = monthEntry.income - monthEntry.expense;
      });

      return { cashflow: Object.values(monthlyMap) };
    }

    case "get_net_worth": {
      const [{ data: accounts }, { data: debts }] = await Promise.all([
        supabase.from("accounts").select("balance, include_in_total").eq("user_id", userId),
        supabase.from("debts").select("balance").eq("user_id", userId),
      ]);

      const assets = (accounts ?? [])
        .filter((account: any) => account.include_in_total && Number(account.balance) > 0)
        .reduce((sum: number, account: any) => sum + Number(account.balance), 0);
      const liabilities = (debts ?? []).reduce((sum: number, debt: any) => sum + Number(debt.balance), 0);
      return { assets, liabilities, net_worth: assets - liabilities };
    }

    case "get_monthly_report": {
      const now = new Date();
      const month = Number((args as { month?: number }).month ?? (now.getUTCMonth() + 1));
      const year = Number((args as { year?: number }).year ?? now.getUTCFullYear());
      const { firstDay, nextMonthFirstDay } = getMonthRange(year, month);

      const { data: txs, error } = await supabase
        .from("transactions")
        .select("type, amount, description, date, categories(name)")
        .eq("user_id", userId)
        .gte("date", firstDay)
        .lt("date", nextMonthFirstDay);
      if (error) throw error;

      const income = (txs ?? []).filter((tx: any) => tx.type === "income").reduce((sum: number, tx: any) => sum + Number(tx.amount), 0);
      const expense = (txs ?? []).filter((tx: any) => tx.type === "expense").reduce((sum: number, tx: any) => sum + Number(tx.amount), 0);
      const byCategory: Record<string, number> = {};

      (txs ?? [])
        .filter((tx: any) => tx.type === "expense")
        .forEach((tx: any) => {
          const categoryName = (tx.categories as any)?.name ?? "Outros";
          byCategory[categoryName] = (byCategory[categoryName] ?? 0) + Number(tx.amount);
        });

      return {
        month,
        year,
        income,
        expense,
        balance: income - expense,
        transactions_count: (txs ?? []).length,
        by_category: byCategory,
      };
    }

    case "get_spending_by_category": {
      const now = new Date();
      const month = Number((args as { month?: number }).month ?? (now.getUTCMonth() + 1));
      const year = Number((args as { year?: number }).year ?? now.getUTCFullYear());
      const { firstDay, nextMonthFirstDay } = getMonthRange(year, month);

      const { data: txs, error } = await supabase
        .from("transactions")
        .select("amount, categories(name, icon, color)")
        .eq("user_id", userId)
        .eq("type", "expense")
        .gte("date", firstDay)
        .lt("date", nextMonthFirstDay);
      if (error) throw error;

      const categories: Record<string, { name: string; icon: string; color: string; total: number }> = {};
      (txs ?? []).forEach((tx: any) => {
        const category = (tx.categories as any) ?? { name: "Outros", icon: "", color: "#6B7280" };
        if (!categories[category.name]) {
          categories[category.name] = {
            name: category.name,
            icon: category.icon,
            color: category.color,
            total: 0,
          };
        }
        categories[category.name].total += Number(tx.amount);
      });

      return {
        categories: Object.values(categories).sort((left, right) => right.total - left.total),
      };
    }

    case "analyze_financial_health": {
      const [netWorth, cashflow, debts] = await Promise.all([
        executeTool("get_net_worth", {}, userId, supabase),
        executeTool("get_cashflow", { months: 3 }, userId, supabase),
        executeTool("list_debts", {}, userId, supabase),
      ]);

      const nw = netWorth as any;
      const cf = (cashflow as any).cashflow;
      const d = debts as any;

      const avgNet = cf.reduce((acc: number, curr: any) => acc + curr.net, 0) / cf.length;
      
      return {
        score_logic: "Baseado em liquidez, endividamento e poupança mensal.",
        metrics: {
          net_worth: nw.net_worth,
          avg_monthly_savings: avgNet,
          debt_ratio: nw.assets > 0 ? (nw.liabilities / nw.assets) : 1,
          survival_months: nw.assets > 0 && avgNet < 0 ? (nw.assets / Math.abs(avgNet)) : "Estável",
        },
        recommendations: avgNet < 0 ? ["Reduzir despesas variáveis urgente"] : ["Aumentar aportes em investimentos de longo prazo"],
      };
    }

    case "predict_future_balance": {
      const { months = 3 } = args as { months?: number };
      const [summary, cashflow] = await Promise.all([
        executeTool("get_summary", {}, userId, supabase),
        executeTool("get_cashflow", { months: 6 }, userId, supabase),
      ]);

      const currentBalance = (summary as any).total_account_balance;
      const cf = (cashflow as any).cashflow;
      const avgNet = cf.reduce((acc: number, curr: any) => acc + curr.net, 0) / cf.length;

      const projections = [];
      for (let i = 1; i <= months; i++) {
        projections.push({
          month_index: i,
          estimated_balance: currentBalance + (avgNet * i),
          confidence: "Médica (baseada em histórico de 6 meses)",
        });
      }

      return {
        current_balance: currentBalance,
        average_monthly_net: avgNet,
        projections,
      };
    }

    case "create_transaction": {
      const { type, description, amount, date, account_id, category_id, paid = true, notes, tags } = args as {
        type: string;
        description: string;
        amount: number;
        date: string;
        account_id?: string;
        category_id?: string;
        paid?: boolean;
        notes?: string;
        tags?: string[] | null;
      };

      if (!type || !description || !amount || !date) {
        throw new Error("Campos obrigatórios: type, description, amount, date");
      }

      const { data, error } = await supabase
        .from("transactions")
        .insert({
          user_id: userId,
          type,
          description,
          amount: Number(amount),
          date,
          account_id: account_id ?? null,
          category_id: category_id ?? null,
          paid,
          notes: notes ?? null,
          tags: tags ?? null,
          is_recurring: false,
        })
        .select()
        .single();
      if (error) throw error;
      return { created: true, transaction: data };
    }

    case "update_transaction": {
      const { id, ...updates } = args as { id: string } & Record<string, unknown>;
      if (!id) throw new Error("id é obrigatório");

      const { data, error } = await supabase
        .from("transactions")
        .update(updates)
        .eq("id", id)
        .eq("user_id", userId)
        .select()
        .single();
      if (error) throw error;
      return { updated: true, transaction: data };
    }

    case "delete_transaction": {
      const { id } = args as { id: string };
      const { error } = await supabase.from("transactions").delete().eq("id", id).eq("user_id", userId);
      if (error) throw error;
      return { deleted: true, id };
    }

    case "create_goal": {
      const { name, target_amount, deadline, icon = "", color = "#00FF7F" } = args as {
        name: string;
        target_amount: number;
        deadline?: string;
        icon?: string;
        color?: string;
      };
      if (!name || !target_amount) throw new Error("Campos obrigatórios: name, target_amount");

      const { data, error } = await supabase
        .from("goals")
        .insert({
          user_id: userId,
          name,
          target_amount: Number(target_amount),
          current_amount: 0,
          deadline: deadline ?? null,
          icon,
          color,
        })
        .select()
        .single();
      if (error) throw error;
      return { created: true, goal: data };
    }

    case "update_goal": {
      const { id, ...updates } = args as { id: string } & Record<string, unknown>;
      const { data, error } = await supabase.from("goals").update(updates).eq("id", id).eq("user_id", userId).select().single();
      if (error) throw error;
      return { updated: true, goal: data };
    }

    case "contribute_to_goal": {
      const { id, amount } = args as { id: string; amount: number };
      const { data: goal, error: goalError } = await supabase
        .from("goals")
        .select("current_amount, target_amount")
        .eq("id", id)
        .eq("user_id", userId)
        .single();

      if (goalError || !goal) throw new Error("Meta não encontrada");

      const nextAmount = Math.min(Number(goal.current_amount) + Number(amount), Number(goal.target_amount));
      const { error } = await supabase.from("goals").update({ current_amount: nextAmount }).eq("id", id).select().single();
      if (error) throw error;
      return {
        contributed: true,
        new_amount: nextAmount,
        progress_pct: Number(goal.target_amount) > 0 ? Math.round((nextAmount / Number(goal.target_amount)) * 100) : 0,
      };
    }

    case "delete_goal": {
      const { id } = args as { id: string };
      const { error } = await supabase.from("goals").delete().eq("id", id).eq("user_id", userId);
      if (error) throw error;
      return { deleted: true, id };
    }

    case "create_budget": {
      const { category_id, planned_amount, month, year } = args as {
        category_id?: string;
        planned_amount: number;
        month?: number;
        year?: number;
      };
      const now = new Date();

      const { data, error } = await supabase
        .from("budgets")
        .insert({
          user_id: userId,
          category_id: category_id ?? null,
          planned_amount: Number(planned_amount),
          month: month ?? (now.getUTCMonth() + 1),
          year: year ?? now.getUTCFullYear(),
        })
        .select()
        .single();
      if (error) throw error;
      return { created: true, budget: data };
    }

    case "delete_budget": {
      const { id } = args as { id: string };
      const { error } = await supabase.from("budgets").delete().eq("id", id).eq("user_id", userId);
      if (error) throw error;
      return { deleted: true, id };
    }

    case "create_subscription": {
      const { name, amount, frequency = "monthly", next_billing_date, category_id } = args as {
        name: string;
        amount: number;
        frequency?: string;
        next_billing_date?: string;
        category_id?: string;
      };

      const { data, error } = await supabase
        .from("subscriptions")
        .insert({
          user_id: userId,
          name,
          amount: Number(amount),
          frequency,
          next_billing_date: next_billing_date ?? null,
          category_id: category_id ?? null,
          active: true,
        })
        .select()
        .single();
      if (error) throw error;
      return { created: true, subscription: data };
    }

    case "create_debt": {
      const { name, balance, monthly_rate = 0, minimum_payment = 0, creditor, category = "loan" } = args as {
        name: string;
        balance: number;
        monthly_rate?: number;
        minimum_payment?: number;
        creditor?: string;
        category?: string;
      };

      const { data, error } = await supabase
        .from("debts")
        .insert({
          user_id: userId,
          name,
          balance: Number(balance),
          monthly_rate: Number(monthly_rate),
          minimum_payment: Number(minimum_payment),
          creditor: creditor ?? null,
          category,
        })
        .select()
        .single();
      if (error) throw error;
      return { created: true, debt: data };
    }

    case "bulk_categorize": {
      const { category_id, transaction_ids } = args as { category_id: string; transaction_ids: string[] };
      if (!category_id || !transaction_ids?.length) {
        throw new Error("category_id e transaction_ids são obrigatórios");
      }

      const { error } = await supabase
        .from("transactions")
        .update({ category_id })
        .in("id", transaction_ids)
        .eq("user_id", userId);
      if (error) throw error;
      return { updated: true, count: transaction_ids.length };
    }

    case "update_profile": {
      const { full_name, currency, language } = args as {
        full_name?: string;
        currency?: string;
        language?: string;
      };

      const updates: Record<string, unknown> = {};
      if (full_name) updates.full_name = full_name;
      if (currency) updates.currency = currency;
      if (language) updates.language = language;

      const { data, error } = await supabase.from("profiles").update(updates).eq("id", userId).select().single();
      if (error) throw error;
      return { updated: true, profile: data };
    }

    case "delete_account": {
      const { id } = args as { id: string };
      const { error } = await supabase.from("accounts").delete().eq("id", id).eq("user_id", userId);
      if (error) throw error;
      return { deleted: true, id };
    }

    case "delete_all_transactions_month": {
      const { month, year } = args as { month: number; year: number };
      const { firstDay, nextMonthFirstDay } = getMonthRange(year, month);
      const { error, count } = await supabase
        .from("transactions")
        .delete({ count: "exact" })
        .eq("user_id", userId)
        .gte("date", firstDay)
        .lt("date", nextMonthFirstDay);
      if (error) throw error;
      return { deleted: true, count };
    }

    case "reset_all_data": {
      const tables = ["transactions", "goals", "budgets", "subscriptions", "debts", "accounts", "categories"];
      for (const table of tables) {
        const { error } = await supabase.from(table).delete().eq("user_id", userId);
        if (error) throw error;
      }
      return { reset: true, tables };
    }

    case "store_agent_memory": {
      const { key, value, importance = 1 } = args as { key: string; value: any; importance?: number };
      const { error } = await supabase.from("mcp_agent_memory").upsert({
        user_id: userId,
        key_name: key,
        value,
        importance,
        updated_at: new Date().toISOString(),
      }, { onConflict: "user_id, key_name" });
      if (error) throw error;
      return { stored: true, key };
    }

    case "retrieve_agent_memory": {
      const { search } = args as { search?: string };
      let query = supabase.from("mcp_agent_memory").select("*").eq("user_id", userId);
      if (search) query = query.ilike("key_name", `%${search}%`);
      const { data, error } = await query;
      if (error) throw error;
      return { memories: data ?? [] };
    }

    default:
      throw new Error(`Tool desconhecida: ${toolName}`);
  }
}
