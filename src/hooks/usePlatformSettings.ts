import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

export interface PlatformSetting {
  key: string;
  value: any;
  description: string | null;
  updated_at: string;
  updated_by: string | null;
}

export const usePlatformSettings = () => {
  return useQuery({
    queryKey: ['platform-settings'],
    queryFn: async (): Promise<PlatformSetting[]> => {
      const { data, error } = await supabase
        .from('platform_settings')
        .select('*')
        .order('key');
      if (error) throw error;
      return (data || []) as PlatformSetting[];
    },
    staleTime: 5 * 60 * 1000,     // 5 minutos
    gcTime: 10 * 60 * 1000,        // 10 minutos
  });
};

export const useUpdateSetting = () => {
  const qc = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async ({ key, value }: { key: string; value: any }) => {
      const { error } = await supabase
        .from('platform_settings')
        .update({ value, updated_at: new Date().toISOString(), updated_by: user!.id })
        .eq('key', key);
      if (error) throw error;

      await supabase.from('admin_audit_logs').insert({
        admin_id: user!.id,
        action: 'update_platform_setting',
        details: { key, new_value: value },
      });
    },
    onSuccess: () => {
      toast.success('Configuração atualizada');
      qc.invalidateQueries({ queryKey: ['platform-settings'] });
    },
    onError: () => toast.error('Erro ao atualizar configuração'),
  });
};
