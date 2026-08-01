-- MCP remote protocol hardening
-- 1. OAuth sessions persist granted scopes for Bearer JWT validation
-- 2. Pending approvals can be created by OAuth-authenticated clients
-- 3. Authorization codes keep client metadata and requested scopes

ALTER TABLE public.mcp_pending_approvals
  ALTER COLUMN api_key_id DROP NOT NULL;

ALTER TABLE public.mcp_oauth_codes
  ADD COLUMN IF NOT EXISTS scopes TEXT[] NOT NULL DEFAULT '{"read"}',
  ADD COLUMN IF NOT EXISTS client_id TEXT NOT NULL DEFAULT 'unknown';

CREATE TABLE IF NOT EXISTS public.mcp_oauth_sessions (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  token_hash TEXT NOT NULL UNIQUE,
  user_id    UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  client_id  TEXT NOT NULL,
  scopes     TEXT[] NOT NULL DEFAULT '{"read"}',
  expires_at TIMESTAMPTZ NOT NULL,
  revoked    BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_mcp_oauth_sessions_token_hash
  ON public.mcp_oauth_sessions(token_hash);

CREATE INDEX IF NOT EXISTS idx_mcp_oauth_sessions_user_id
  ON public.mcp_oauth_sessions(user_id, created_at DESC);

-- MCP 2026: Agentic Memory
-- Permite que a IA guarde aprendizados sobre as finanças do usuário
CREATE TABLE IF NOT EXISTS public.mcp_agent_memory (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  key_name    TEXT NOT NULL, -- ex: "preferencia_restaurante", "limite_alerta_nubank"
  value       JSONB NOT NULL,
  importance  INTEGER DEFAULT 1, -- 1-10
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, key_name)
);

ALTER TABLE public.mcp_agent_memory ENABLE ROW LEVEL SECURITY;
CREATE POLICY "owner_only" ON public.mcp_agent_memory USING (user_id = auth.uid());

-- MCP 2026: Thought Trace Logging
ALTER TABLE public.mcp_action_log 
  ADD COLUMN IF NOT EXISTS thought_trace TEXT,
  ADD COLUMN IF NOT EXISTS agent_mode TEXT DEFAULT 'standard'; -- 'standard' | 'autonomous'
