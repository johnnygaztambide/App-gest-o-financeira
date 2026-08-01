-- MCP OAuth 2.1 — temporary authorization codes (PKCE)
CREATE TABLE IF NOT EXISTS public.mcp_oauth_codes (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code          TEXT NOT NULL UNIQUE,
  access_token  TEXT NOT NULL,
  refresh_token TEXT,
  redirect_uri  TEXT NOT NULL,
  code_challenge TEXT NOT NULL,
  expires_at    TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '5 minutes'),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- No RLS needed — accessed only by service role key
-- Auto-cleanup expired codes
CREATE INDEX IF NOT EXISTS idx_mcp_oauth_codes_code ON public.mcp_oauth_codes(code);
CREATE INDEX IF NOT EXISTS idx_mcp_oauth_codes_expires ON public.mcp_oauth_codes(expires_at);
