-- ============================================================
-- MCP Server — API Keys, Pending Approvals, Action Log
-- ============================================================

-- ── 1. mcp_api_keys ──────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.mcp_api_keys (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name          TEXT NOT NULL,                          -- "Kiro Assistant", "Claude Desktop"
  key_hash      TEXT NOT NULL UNIQUE,                   -- SHA-256 hash da key real
  key_prefix    TEXT NOT NULL,                          -- primeiros 8 chars para exibição: "tyr_abc1..."
  scopes        TEXT[] NOT NULL DEFAULT '{"read"}',     -- ["read","write","admin","delete"]
  last_used_at  TIMESTAMPTZ,
  expires_at    TIMESTAMPTZ,                            -- NULL = nunca expira
  revoked       BOOLEAN NOT NULL DEFAULT FALSE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.mcp_api_keys ENABLE ROW LEVEL SECURITY;
CREATE POLICY "owner_only" ON public.mcp_api_keys
  USING (user_id = auth.uid());

-- ── 2. mcp_pending_approvals ─────────────────────────────────
-- Ações sensíveis ficam aqui até o usuário confirmar no app
CREATE TABLE IF NOT EXISTS public.mcp_pending_approvals (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  api_key_id    UUID NOT NULL REFERENCES public.mcp_api_keys(id) ON DELETE CASCADE,
  tool_name     TEXT NOT NULL,                          -- ex: "delete_transaction"
  arguments     JSONB NOT NULL DEFAULT '{}',            -- parâmetros da chamada
  risk_level    TEXT NOT NULL DEFAULT 'medium',         -- "medium" | "high" | "critical"
  risk_reason   TEXT NOT NULL,                          -- explicação humana do risco
  status        TEXT NOT NULL DEFAULT 'pending',        -- "pending" | "approved" | "rejected" | "expired"
  expires_at    TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '10 minutes'),
  result        JSONB,                                  -- preenchido após execução
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  resolved_at   TIMESTAMPTZ
);

ALTER TABLE public.mcp_pending_approvals ENABLE ROW LEVEL SECURITY;
CREATE POLICY "owner_only" ON public.mcp_pending_approvals
  USING (user_id = auth.uid());

-- ── 3. mcp_action_log ────────────────────────────────────────
-- Auditoria completa de tudo que a IA fez
CREATE TABLE IF NOT EXISTS public.mcp_action_log (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  api_key_id    UUID REFERENCES public.mcp_api_keys(id) ON DELETE SET NULL,
  tool_name     TEXT NOT NULL,
  arguments     JSONB NOT NULL DEFAULT '{}',
  result        JSONB,
  success       BOOLEAN NOT NULL DEFAULT TRUE,
  error_message TEXT,
  ip_address    TEXT,
  duration_ms   INTEGER,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.mcp_action_log ENABLE ROW LEVEL SECURITY;
CREATE POLICY "owner_only" ON public.mcp_action_log
  USING (user_id = auth.uid());

-- ── 4. Índices ────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_mcp_keys_user    ON public.mcp_api_keys(user_id);
CREATE INDEX IF NOT EXISTS idx_mcp_keys_hash    ON public.mcp_api_keys(key_hash);
CREATE INDEX IF NOT EXISTS idx_mcp_approvals_user   ON public.mcp_pending_approvals(user_id, status);
CREATE INDEX IF NOT EXISTS idx_mcp_log_user     ON public.mcp_action_log(user_id, created_at DESC);

-- ── 5. Auto-expire pending approvals ─────────────────────────
CREATE OR REPLACE FUNCTION expire_mcp_approvals()
RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  UPDATE public.mcp_pending_approvals
  SET status = 'expired'
  WHERE status = 'pending' AND expires_at < NOW();
END;
$$;
