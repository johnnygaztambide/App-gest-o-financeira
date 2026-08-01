import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

interface UserRoleWithRole {
  user_id: string;
  role_id: string;
  admin_roles: { name: string; id: string } | null;
}

interface UserStatsRpc {
  user_id: string;
  email: string;
  full_name: string | null;
  created_at: string;
  transaction_count: number;
  account_count: number;
  last_activity: string | null;
}

export interface UserStat {
  user_id: string;
  email: string;
  full_name: string | null;
  created_at: string;
  transaction_count: number;
  account_count: number;
  last_activity: string | null;
  is_admin?: boolean;
  role_name?: string;
  role_id?: string;
}

export const useAdminUsers = () => {
  return useQuery({
    queryKey: ['admin-user-stats'],
    queryFn: async (): Promise<UserStat[]> => {
      const { data: stats, error } = await supabase.rpc('get_user_stats') as { data: UserStatsRpc[] | null; error: any };
      if (error) throw error;

      // Only use legacy user_roles since user_admin_roles does not exist
      const { data: roles } = await supabase
        .from('user_roles')
        .select('user_id, role');
      const adminIds = new Set((roles || []).filter(r => r.role === 'admin').map(r => r.user_id));

      return stats!.map(s => {
        return {
          ...s,
          is_admin: adminIds.has(s.user_id),
          role_name: adminIds.has(s.user_id) ? 'Admin' : 'Usuário',
          role_id: 'admin-legacy',
        };
      });
    },
    staleTime: 60 * 1000,
    gcTime: 5 * 60 * 1000,
  });
};

export const usePromoteUser = () => {
  const qc = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async ({ targetUserId, promote }: { targetUserId: string; promote: boolean }) => {
      if (promote) {
        const { error } = await supabase
          .from('user_roles')
          .insert({ user_id: targetUserId, role: 'admin' });
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('user_roles')
          .delete()
          .eq('user_id', targetUserId)
          .eq('role', 'admin');
        if (error) throw error;
      }

      // Log action
      await supabase.from('admin_audit_logs').insert({
        admin_id: user!.id,
        action: promote ? 'promote_to_admin' : 'remove_admin',
        target_user_id: targetUserId,
        details: { action: promote ? 'promoted' : 'demoted' },
      });
    },
    onSuccess: (_, { promote }) => {
      toast.success(promote ? 'Usuário promovido a admin' : 'Role admin removida');
      qc.invalidateQueries({ queryKey: ['admin-user-stats'] });
      qc.invalidateQueries({ queryKey: ['admin-audit-logs'] });
    },
    onError: () => toast.error('Erro ao alterar role do usuário'),
  });
};
