import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { executeTool } from "../_shared/mcp.ts";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

Deno.serve(async (req: Request) => {
  const corsHeaders = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "authorization, content-type",
    "Content-Type": "application/json",
  };
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

  // Auth via Supabase JWT (usuario logado no app)
  const jwt = req.headers.get("Authorization")?.replace("Bearer ", "");
  if (!jwt) return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers: corsHeaders });

  const { data: { user }, error: authErr } = await supabase.auth.getUser(jwt);
  if (authErr || !user) return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers: corsHeaders });

  const { approval_id, action } = await req.json(); // action: "approve" | "reject"
  if (!approval_id || !["approve", "reject"].includes(action)) {
    return new Response(JSON.stringify({ error: "approval_id e action (approve|reject) sao obrigatorios" }), { status: 400, headers: corsHeaders });
  }

  // Fetch pending approval
  const { data: approval, error: fetchErr } = await supabase
    .from("mcp_pending_approvals")
    .select("*")
    .eq("id", approval_id)
    .eq("user_id", user.id)
    .eq("status", "pending")
    .single();

  if (fetchErr || !approval) {
    return new Response(JSON.stringify({ error: "Aprovacao nao encontrada, ja processada ou expirada." }), { status: 404, headers: corsHeaders });
  }

  if (new Date(approval.expires_at) < new Date()) {
    await supabase.from("mcp_pending_approvals").update({ status: "expired" }).eq("id", approval_id);
    return new Response(JSON.stringify({ error: "Esta solicitacao expirou." }), { status: 410, headers: corsHeaders });
  }

  if (action === "reject") {
    await supabase.from("mcp_pending_approvals").update({ status: "rejected", resolved_at: new Date().toISOString() }).eq("id", approval_id);
    return new Response(JSON.stringify({ success: true, status: "rejected" }), { headers: corsHeaders });
  }

  let result: any;
  let success = true;
  let errorMessage: string | undefined;

  try {
    result = await executeTool(approval.tool_name, approval.arguments, user.id, supabase);
  } catch (e: any) {
    success = false;
    errorMessage = e.message;
  }

  // Update approval
  await supabase.from("mcp_pending_approvals").update({
    status: success ? "approved" : "rejected",
    result: result ?? { error: errorMessage },
    resolved_at: new Date().toISOString(),
  }).eq("id", approval_id);

  // Log
  await supabase.from("mcp_action_log").insert({
    user_id: user.id,
    api_key_id: approval.api_key_id,
    tool_name: approval.tool_name,
    arguments: approval.arguments,
    result,
    success,
    error_message: errorMessage ?? null,
    duration_ms: 0,
  });

  return new Response(JSON.stringify({ success, result, error: errorMessage }), { headers: corsHeaders });
});
