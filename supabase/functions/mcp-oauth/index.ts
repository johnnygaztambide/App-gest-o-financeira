/**
 * Poupmi MCP OAuth 2.1 Server (PKCE)
 * 
 * Implements the MCP Authorization spec so clients like Grok can connect
 * using the standard OAuth flow instead of raw API keys.
 * 
 * Endpoints:
 *   GET  /.well-known/oauth-authorization-server  → discovery metadata
 *   GET  /authorize                               → redirect to Supabase login
 *   POST /token                                   → exchange code for token
 *   POST /revoke                                  → revoke token
 * 
 * Flow:
 *   1. Grok opens /authorize?client_id=...&code_challenge=...&redirect_uri=...
 *   2. User logs in via Supabase Auth (magic link or password)
 *   3. Supabase redirects back with a session code
 *   4. Grok POSTs /token with the code + code_verifier
 *   5. We return an access_token (the user's Supabase JWT)
 *   6. Grok uses that JWT as Bearer token on /mcp-server calls
 */

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { normalizeScopes, sha256Base64Url, sha256Hex } from "../_shared/mcp.ts";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
// Use custom env var because SUPABASE_ANON_KEY is reserved/managed by Supabase
const SUPABASE_ANON_KEY = Deno.env.get("FINZA_SUPABASE_ANON_KEY") || Deno.env.get("SUPABASE_ANON_KEY")!;
const SUPABASE_SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

// The public base URL of this function (used in redirect URIs)
// Set FINZA_MCP_BASE_URL in Supabase secrets, e.g. https://abcxyz.supabase.co/functions/v1
const BASE_URL = Deno.env.get("FINZA_MCP_BASE_URL") ?? `${SUPABASE_URL}/functions/v1`;

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { ...cors, "Content-Type": "application/json" },
  });

// ── OAuth 2.1 Authorization Server Metadata (RFC 8414) ────────────────────────
function getMetadata() {
  return {
    issuer: `${BASE_URL}/mcp-oauth`,
    authorization_endpoint: `${BASE_URL}/mcp-oauth/authorize`,
    token_endpoint: `${BASE_URL}/mcp-oauth/token`,
    revocation_endpoint: `${BASE_URL}/mcp-oauth/revoke`,
    response_types_supported: ["code"],
    grant_types_supported: ["authorization_code"],
    code_challenge_methods_supported: ["S256"],
    token_endpoint_auth_methods_supported: ["none"],
    scopes_supported: ["read", "write", "delete", "admin"],
    // Tell clients this is NOT a full OAuth server — it's MCP Bearer
    service_documentation: `${BASE_URL}/mcp-server`,
  };
}

// ── Main handler ──────────────────────────────────────────────────────────────
Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });

  const url = new URL(req.url);
  // Route based on path suffix after /mcp-oauth
  const path = url.pathname.replace(/.*\/mcp-oauth/, "") || "/";

  // ── Discovery ──────────────────────────────────────────────────────────────
  if (path === "/.well-known/oauth-authorization-server" || path === "/" || path === "") {
    return json(getMetadata());
  }

// ── Login page HTML renderer ───────────────────────────────────────────────
  function renderLoginPage(oauthState: string): Response {
    const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Poupmi — Autorizar Acesso</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      background: #0a0a0a; color: #fff;
      min-height: 100vh; display: flex; align-items: center; justify-content: center;
    }
    .card {
      background: #141414; border: 1px solid #222;
      border-radius: 16px; padding: 40px; width: 100%; max-width: 400px;
      box-shadow: 0 20px 60px rgba(0,0,0,0.5);
    }
    .logo { display: flex; align-items: center; gap: 10px; margin-bottom: 32px; }
    .logo-icon {
      width: 40px; height: 40px; background: rgba(0,255,127,0.1);
      border-radius: 10px; display: flex; align-items: center; justify-content: center;
    }
    .logo-icon svg { color: #00FF7F; }
    .logo-name { font-size: 20px; font-weight: 700; color: #00FF7F; }
    h1 { font-size: 22px; font-weight: 700; margin-bottom: 8px; }
    p { color: #888; font-size: 14px; margin-bottom: 28px; line-height: 1.5; }
    .scope-badge {
      display: inline-block; background: rgba(0,255,127,0.1);
      color: #00FF7F; border: 1px solid rgba(0,255,127,0.2);
      border-radius: 6px; padding: 2px 8px; font-size: 12px; font-weight: 600;
      margin: 2px;
    }
    .scopes { margin-bottom: 28px; }
    label { display: block; font-size: 13px; color: #888; margin-bottom: 6px; }
    input {
      width: 100%; padding: 12px 14px; background: #1a1a1a;
      border: 1px solid #333; border-radius: 10px; color: #fff;
      font-size: 15px; outline: none; transition: border-color 0.2s;
    }
    input:focus { border-color: #00FF7F; }
    .input-group { margin-bottom: 16px; }
    button {
      width: 100%; padding: 13px; background: #00FF7F; color: #000;
      border: none; border-radius: 10px; font-size: 15px; font-weight: 700;
      cursor: pointer; transition: opacity 0.2s; margin-top: 8px;
    }
    button:hover { opacity: 0.9; }
    button:disabled { opacity: 0.5; cursor: not-allowed; }
    .msg { font-size: 13px; margin-top: 12px; text-align: center; min-height: 20px; }
    .msg.success { color: #00FF7F; }
    .msg.error { color: #ff4444; }
    .divider { border: none; border-top: 1px solid #222; margin: 20px 0; }
    .footer { font-size: 12px; color: #555; text-align: center; margin-top: 20px; }
    #loading-msg { text-align: center; padding: 20px; }
  </style>
</head>
<body>
  <div class="card" id="card">
    <div class="logo">
      <div class="logo-icon">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
          <path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2zm0 14a4 4 0 1 1 4-4 4 4 0 0 1-4 4zm5.657-10.657a1.5 1.5 0 1 1-2.121 2.121 1.5 1.5 0 0 1 2.121-2.121z"/>
        </svg>
      </div>
      <span class="logo-name">Poupmi</span>
    </div>

    <h1>Autorizar Acesso</h1>
    <p>Um assistente de IA está solicitando acesso à sua conta Poupmi. Faça login para autorizar.</p>

    <div id="email-form">
      <div class="input-group">
        <label for="email">Seu e-mail</label>
        <input type="email" id="email" placeholder="seu@email.com" autocomplete="email">
      </div>
      <button id="send-btn" onclick="sendMagicLink()">Enviar link de acesso</button>
      <div class="msg" id="msg"></div>
    </div>

    <div id="otp-form" style="display:none">
      <p style="margin-bottom:16px">Digite o código de 6 dígitos enviado para <strong id="email-display"></strong></p>
      <div class="input-group">
        <label for="otp">Código de verificação</label>
        <input type="text" id="otp" placeholder="000000" maxlength="6" inputmode="numeric" autocomplete="one-time-code">
      </div>
      <button id="verify-btn" onclick="verifyOtp()">Verificar e autorizar</button>
      <div class="msg" id="otp-msg"></div>
    </div>

    <div class="footer">Poupmi — Gestão Financeira Inteligente</div>
  </div>

  <script>
    (function() {
      // Log that the page loaded - helps debug blank screen issues
      console.log('[Poupmi OAuth] Login page loaded');
      document.getElementById('card').style.opacity = '1';
    })();

    const SUPABASE_URL = '${SUPABASE_URL}';
    const SUPABASE_ANON_KEY = '${SUPABASE_ANON_KEY}';
    const OAUTH_STATE = '${oauthState}';
    const CALLBACK_URL = '${BASE_URL}/mcp-oauth/callback';

    if (!OAUTH_STATE) {
      document.getElementById('card').innerHTML = '<p style="color:#ff4444;text-align:center;">Erro: sessão inválida. Feche esta janela e tente novamente.</p>';
    }

    let userEmail = '';

    async function sendMagicLink() {
      const email = document.getElementById('email').value.trim();
      if (!email) return;
      userEmail = email;
      const btn = document.getElementById('send-btn');
      btn.disabled = true; btn.textContent = 'Enviando...';
      const msg = document.getElementById('msg');

      try {
        const res = await fetch(SUPABASE_URL + '/auth/v1/otp', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'apikey': SUPABASE_ANON_KEY },
          body: JSON.stringify({ email, create_user: false })
        });

        if (res.ok) {
          document.getElementById('email-form').style.display = 'none';
          document.getElementById('email-display').textContent = email;
          document.getElementById('otp-form').style.display = 'block';
        } else {
          let errMsg = 'Erro ao enviar código.';
          try { const err = await res.json(); errMsg = err.msg || errMsg; } catch {}
          msg.className = 'msg error';
          msg.textContent = errMsg;
          btn.disabled = false; btn.textContent = 'Enviar link de acesso';
        }
      } catch (e) {
        msg.className = 'msg error';
        msg.textContent = 'Erro de conexão. Verifique sua internet.';
        btn.disabled = false; btn.textContent = 'Tentar novamente';
      }
    }

    async function verifyOtp() {
      const otp = document.getElementById('otp').value.trim();
      if (otp.length !== 6) return;
      const btn = document.getElementById('verify-btn');
      btn.disabled = true; btn.textContent = 'Verificando...';
      const msg = document.getElementById('otp-msg');

      try {
        const res = await fetch(SUPABASE_URL + '/auth/v1/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'apikey': SUPABASE_ANON_KEY },
          body: JSON.stringify({ email: userEmail, token: otp, type: 'email' })
        });

        if (res.ok) {
          const data = await res.json();
          msg.className = 'msg success';
          msg.textContent = 'Autorizando...';

          const codeRes = await fetch(CALLBACK_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              access_token: data.access_token,
              refresh_token: data.refresh_token,
              oauth_state: OAUTH_STATE
            })
          });

          if (codeRes.ok) {
            const codeData = await codeRes.json();
            if (codeData.redirect_to) {
              window.location.href = codeData.redirect_to;
            } else {
              msg.className = 'msg error';
              msg.textContent = 'Erro ao gerar código de autorização.';
              btn.disabled = false; btn.textContent = 'Verificar e autorizar';
            }
          } else {
            let errMsg = 'Erro ao gerar código.';
            try { const err = await codeRes.json(); errMsg = err.error_description || errMsg; } catch {}
            msg.className = 'msg error';
            msg.textContent = errMsg;
            btn.disabled = false; btn.textContent = 'Tentar novamente';
          }
        } else {
          let errMsg = 'Código inválido ou expirado.';
          try { const err = await res.json(); errMsg = err.msg || errMsg; } catch {}
          msg.className = 'msg error';
          msg.textContent = errMsg;
          btn.disabled = false; btn.textContent = 'Tentar novamente';
        }
      } catch (e) {
        msg.className = 'msg error';
        msg.textContent = 'Erro de conexão. Verifique sua internet.';
        btn.disabled = false; btn.textContent = 'Tentar novamente';
      }
    }

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        if (document.getElementById('otp-form').style.display !== 'none') verifyOtp();
        else sendMagicLink();
      }
    });
  </script>
</body>
</html>`;

    return new Response(html, {
      headers: { "Content-Type": "text/html; charset=utf-8" },
    });
  }

  // ── Authorization endpoint ─────────────────────────────────────────────────
  if (path === "/authorize" && req.method === "GET") {
    const clientId = url.searchParams.get("client_id") ?? "grok";
    const redirectUri = url.searchParams.get("redirect_uri") ?? "";
    const state = url.searchParams.get("state") ?? "";
    const codeChallenge = url.searchParams.get("code_challenge") ?? "";
    const codeChallengeMethod = url.searchParams.get("code_challenge_method") ?? "S256";
    const scope = url.searchParams.get("scope") ?? "read";

    if (!redirectUri) {
      return json({ error: "invalid_request", error_description: "redirect_uri is required" }, 400);
    }
    if (!codeChallenge) {
      return json({ error: "invalid_request", error_description: "code_challenge is required" }, 400);
    }
    if (codeChallengeMethod !== "S256") {
      return json({ error: "invalid_request", error_description: "only S256 PKCE is supported" }, 400);
    }

    const scopes = normalizeScopes(scope.split(/\s+/).filter(Boolean));
    const oauthState = btoa(JSON.stringify({
      redirect_uri: redirectUri,
      state,
      code_challenge: codeChallenge,
      code_challenge_method: codeChallengeMethod,
      scope: scopes.join(" "),
      client_id: clientId,
    }));

    // Serve login page directly (no redirect) — some clients don't follow 302
    return renderLoginPage(oauthState);
  }

  // ── Login page (HTML) ──────────────────────────────────────────────────────
  if (path === "/login" && req.method === "GET") {
    const oauthState = url.searchParams.get("oauth_state") ?? "";
    return renderLoginPage(oauthState);
  }

  // ── Callback — exchange Supabase session for OAuth code ───────────────────
  if (path === "/callback" && req.method === "POST") {
    let body: any;
    try { body = await req.json(); } catch { return json({ error: "invalid_request" }, 400); }

    const { access_token, refresh_token, oauth_state } = body;
    if (!access_token || !oauth_state) {
      return json({ error: "invalid_request", error_description: "access_token and oauth_state required" }, 400);
    }

    let stateData: any;
    try { stateData = JSON.parse(atob(oauth_state)); } catch {
      return json({ error: "invalid_state" }, 400);
    }

    // Store the session temporarily (5 min TTL) keyed by a random code
    const code = crypto.randomUUID().replace(/-/g, "");
    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

    await supabase.from("mcp_oauth_codes").insert({
      code,
      access_token,
      refresh_token,
      redirect_uri: stateData.redirect_uri,
      code_challenge: stateData.code_challenge,
      scopes: normalizeScopes(String(stateData.scope ?? "read").split(/\s+/).filter(Boolean)),
      client_id: stateData.client_id ?? "unknown",
      expires_at: new Date(Date.now() + 5 * 60 * 1000).toISOString(),
    });

    // Build redirect back to Grok with the code
    const redirectUrl = new URL(stateData.redirect_uri);
    redirectUrl.searchParams.set("code", code);
    if (stateData.state) redirectUrl.searchParams.set("state", stateData.state);

    return json({ redirect_to: redirectUrl.toString() });
  }

  // ── Token endpoint ─────────────────────────────────────────────────────────
  if (path === "/token" && req.method === "POST") {
    let params: URLSearchParams | null = null;
    let body: any = {};

    const ct = req.headers.get("content-type") ?? "";
    if (ct.includes("application/x-www-form-urlencoded")) {
      params = new URLSearchParams(await req.text());
      body = Object.fromEntries(params.entries());
    } else {
      try { body = await req.json(); } catch {}
    }

    const { grant_type, code, code_verifier, redirect_uri } = body;

    if (grant_type !== "authorization_code") {
      return json({ error: "unsupported_grant_type" }, 400);
    }
    if (!code || !code_verifier) {
      return json({ error: "invalid_request", error_description: "code and code_verifier required" }, 400);
    }

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

    // Fetch the stored code
    const { data: codeRow, error: codeErr } = await supabase
      .from("mcp_oauth_codes")
      .select("*")
      .eq("code", code)
      .single();

    if (codeErr || !codeRow) {
      return json({ error: "invalid_grant", error_description: "Code not found or expired" }, 400);
    }

    if (new Date(codeRow.expires_at) < new Date()) {
      await supabase.from("mcp_oauth_codes").delete().eq("code", code);
      return json({ error: "invalid_grant", error_description: "Code expired" }, 400);
    }

    if (redirect_uri && redirect_uri !== codeRow.redirect_uri) {
      return json({ error: "invalid_grant", error_description: "redirect_uri mismatch" }, 400);
    }

    const computedChallenge = await sha256Base64Url(code_verifier);

    if (computedChallenge !== codeRow.code_challenge) {
      return json({ error: "invalid_grant", error_description: "PKCE verification failed" }, 400);
    }

    const serviceSupabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);
    const { data: { user }, error: authError } = await serviceSupabase.auth.getUser(codeRow.access_token);
    if (authError || !user) {
      await serviceSupabase.from("mcp_oauth_codes").delete().eq("code", code);
      return json({ error: "invalid_grant", error_description: "access token no longer valid" }, 400);
    }

    const tokenHash = await sha256Hex(codeRow.access_token);
    const scopes = normalizeScopes(codeRow.scopes ?? ["read"]);

    await serviceSupabase.from("mcp_oauth_sessions").upsert({
      token_hash: tokenHash,
      user_id: user.id,
      client_id: codeRow.client_id ?? "unknown",
      scopes,
      expires_at: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
      revoked: false,
    }, { onConflict: "token_hash" });

    // Delete used code
    await serviceSupabase.from("mcp_oauth_codes").delete().eq("code", code);

    // Return the Supabase JWT as the access token
    // This JWT is what /mcp-server will validate
    return json({
      access_token: codeRow.access_token,
      token_type: "Bearer",
      expires_in: 3600,
      refresh_token: codeRow.refresh_token,
      scope: scopes.join(" "),
    });
  }

  // ── Revoke endpoint ────────────────────────────────────────────────────────
  if (path === "/revoke" && req.method === "POST") {
    let body: any = {};
    const ct = req.headers.get("content-type") ?? "";
    if (ct.includes("application/x-www-form-urlencoded")) {
      body = Object.fromEntries(new URLSearchParams(await req.text()).entries());
    } else {
      try { body = await req.json(); } catch {}
    }

    const token = body.token;
    if (token) {
      const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);
      const tokenHash = await sha256Hex(token);
      await supabase.from("mcp_oauth_sessions").update({ revoked: true }).eq("token_hash", tokenHash);
    }

    return json({ revoked: true });
  }

  return json({ error: "not_found" }, 404);
});
