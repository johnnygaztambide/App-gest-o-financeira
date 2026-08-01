import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export type McpScope = 'read' | 'write' | 'delete' | 'admin';

export interface McpApiKey {
  id: string;
  name: string;
  key_prefix: string;
  scopes: McpScope[];
  last_used_at: string | null;
  expires_at: string | null;
  revoked: boolean;
  created_at: string;
}

export interface McpPendingApproval {
  id: string;
  tool_name: string;
  arguments: Record<string, any>;
  risk_level: 'medium' | 'high' | 'critical';
  risk_reason: string;
  status: 'pending' | 'approved' | 'rejected' | 'expired';
  expires_at: string;
  created_at: string;
}

export interface McpActionLog {
  id: string;
  tool_name: string;
  arguments: Record<string, any>;
  result: any;
  success: boolean;
  error_message: string | null;
  duration_ms: number;
  created_at: string;
}

// ── Generate a secure API key ─────────────────────────────────────────────────
function generateApiKey(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  const array = new Uint8Array(40);
  crypto.getRandomValues(array);
  const random = Array.from(array).map(b => chars[b % chars.length]).join('');
  return `tyr_${random}`;
}

async function hashKey(key: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(key);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

// ── Hooks ─────────────────────────────────────────────────────────────────────

export function useMcpKeys() {
  const { user } = useAuth();
  const qc = useQueryClient();

  const { data: keys = [], isLoading } = useQuery({
    queryKey: ['mcp-keys', user?.id],
    queryFn: async (): Promise<McpApiKey[]> => {
      const { data, error } = await supabase
        .from('mcp_api_keys')
        .select('id, name, key_prefix, scopes, last_used_at, expires_at, revoked, created_at')
        .eq('user_id', user!.id)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data ?? []) as McpApiKey[];
    },
    enabled: !!user,
  });

  const createKey = useMutation({
    mutationFn: async ({ name, scopes, expiresInDays }: { name: string; scopes: McpScope[]; expiresInDays?: number }) => {
      const rawKey = generateApiKey();
      const keyHash = await hashKey(rawKey);
      const keyPrefix = rawKey.substring(0, 12) + '...';
      const expiresAt = expiresInDays
        ? new Date(Date.now() + expiresInDays * 24 * 60 * 60 * 1000).toISOString()
        : null;

      const { error } = await supabase.from('mcp_api_keys').insert({
        user_id: user!.id,
        name,
        key_hash: keyHash,
        key_prefix: keyPrefix,
        scopes,
        expires_at: expiresAt,
      });
      if (error) throw error;

      // Return the raw key ONCE — never stored
      return rawKey;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['mcp-keys'] }),
  });

  const revokeKey = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('mcp_api_keys')
        .update({ revoked: true })
        .eq('id', id)
        .eq('user_id', user!.id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['mcp-keys'] }),
  });

  const deleteKey = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('mcp_api_keys')
        .delete()
        .eq('id', id)
        .eq('user_id', user!.id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['mcp-keys'] }),
  });

  return { keys, isLoading, createKey, revokeKey, deleteKey };
}

export function useMcpPendingApprovals() {
  const { user } = useAuth();
  const qc = useQueryClient();

  const { data: approvals = [], isLoading } = useQuery({
    queryKey: ['mcp-approvals', user?.id],
    queryFn: async (): Promise<McpPendingApproval[]> => {
      const { data, error } = await supabase
        .from('mcp_pending_approvals')
        .select('*')
        .eq('user_id', user!.id)
        .eq('status', 'pending')
        .gt('expires_at', new Date().toISOString())
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data ?? []) as McpPendingApproval[];
    },
    enabled: !!user,
    refetchInterval: 15_000, // poll every 15s
  });

  const resolve = useMutation({
    mutationFn: async ({ approvalId, action }: { approvalId: string; action: 'approve' | 'reject' }) => {
      const { data: { session } } = await supabase.auth.getSession();
      const res = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/mcp-approve`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${session?.access_token}`,
          },
          body: JSON.stringify({ approval_id: approvalId, action }),
        }
      );
      if (!res.ok) throw new Error(await res.text());
      return res.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['mcp-approvals'] });
      qc.invalidateQueries({ queryKey: ['mcp-log'] });
    },
  });

  return { approvals, isLoading, resolve };
}

export function useMcpActionLog(limit = 50) {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['mcp-log', user?.id, limit],
    queryFn: async (): Promise<McpActionLog[]> => {
      const { data, error } = await supabase
        .from('mcp_action_log')
        .select('id, tool_name, arguments, result, success, error_message, duration_ms, created_at')
        .eq('user_id', user!.id)
        .order('created_at', { ascending: false })
        .limit(limit);
      if (error) throw error;
      return (data ?? []) as McpActionLog[];
    },
    enabled: !!user,
    staleTime: 30_000,
  });
}
