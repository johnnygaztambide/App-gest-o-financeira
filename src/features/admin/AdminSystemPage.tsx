import React, { useState } from 'react';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { motion } from 'framer-motion';
import {
  Settings, Shield, Bell, Database, Zap, Globe,
  CheckCircle2, XCircle, AlertTriangle, RefreshCw,
  Server, Lock, Mail, Smartphone, Loader2,
} from 'lucide-react';

// ─── Feature Flags ────────────────────────────────────────────────────────────

interface FeatureFlag {
  key: string;
  label: string;
  description: string;
  icon: React.ElementType;
  category: 'core' | 'ai' | 'integrations' | 'experimental';
  requiresExternal?: string; // nome da API necessária
}

const FEATURE_FLAGS: FeatureFlag[] = [
  // Core
  { key: 'habits_enabled', label: 'Hábitos Financeiros', description: 'Módulo de hábitos com streak e badges', icon: Zap, category: 'core' },
  { key: 'subscriptions_enabled', label: 'Assinaturas', description: 'Gestão de serviços recorrentes', icon: RefreshCw, category: 'core' },
  { key: 'debts_enabled', label: 'Planejamento de Dívidas', description: 'Snowball e Avalanche', icon: Shield, category: 'core' },
  { key: 'what_if_enabled', label: 'Análise "E Se..."', description: 'Simulação de cenários hipotéticos', icon: Zap, category: 'core' },
  { key: 'import_wizard_enabled', label: 'Importação CSV/OFX', description: 'Assistente de importação de extratos', icon: Database, category: 'core' },
  // AI
  { key: 'smart_suggestions_enabled', label: 'Sugestões Inteligentes', description: 'Auto-sugestão de categorias', icon: Zap, category: 'ai' },
  { key: 'subscription_detection_enabled', label: 'Detecção de Assinaturas', description: 'Detecta assinaturas automaticamente', icon: Zap, category: 'ai' },
  { key: 'ai_insights_enabled', label: 'IA Generativa (Insights)', description: 'Requer OpenAI/Gemini API', icon: Zap, category: 'ai', requiresExternal: 'OpenAI API Key' },
  // Integrations
  { key: 'open_finance_enabled', label: 'Open Finance', description: 'Requer Pluggy/Belvo', icon: Globe, category: 'integrations', requiresExternal: 'Pluggy API Key' },
  { key: 'exchange_rate_enabled', label: 'Câmbio em Tempo Real', description: 'AwesomeAPI (gratuita)', icon: Globe, category: 'integrations' },
  { key: 'nfe_scanner_enabled', label: 'Scanner NF-e', description: 'Requer SEFAZ API', icon: Smartphone, category: 'integrations', requiresExternal: 'SEFAZ API' },
  // Experimental
  { key: 'pro_mode_enabled', label: 'Modo Pro', description: 'Toggle de funcionalidades avançadas', icon: Lock, category: 'experimental' },
  { key: 'custom_dashboard_enabled', label: 'Dashboard Personalizável', description: 'Drag-and-drop de widgets', icon: Settings, category: 'experimental' },
];

const CATEGORY_LABELS: Record<string, { label: string; color: string }> = {
  core: { label: 'Core', color: 'bg-primary/10 text-primary' },
  ai: { label: 'IA', color: 'bg-violet-500/10 text-violet-500' },
  integrations: { label: 'Integrações', color: 'bg-blue-500/10 text-blue-500' },
  experimental: { label: 'Experimental', color: 'bg-amber-500/10 text-amber-500' },
};

// ─── System Health ────────────────────────────────────────────────────────────

interface HealthCheck {
  name: string;
  status: 'ok' | 'warning' | 'error' | 'checking';
  message: string;
  icon: React.ElementType;
}

// ─── Component ───────────────────────────────────────────────────────────────

export default function AdminSystemPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const qc = useQueryClient();

  // Load feature flags from platform settings
  const { data: flags = {}, isLoading } = useQuery({
    queryKey: ['admin-feature-flags'],
    queryFn: async () => {
      const { data } = await supabase
        .from('platform_settings')
        .select('key, value')
        .in('key', FEATURE_FLAGS.map(f => f.key));
      const map: Record<string, boolean> = {};
      // Default all to true
      FEATURE_FLAGS.forEach(f => { map[f.key] = true; });
      (data ?? []).forEach(row => {
        map[row.key] = row.value === true || row.value === 'true';
      });
      return map;
    },
  });

  const { mutate: toggleFlag, isPending: isToggling } = useMutation({
    mutationFn: async ({ key, value }: { key: string; value: boolean }) => {
      const { error } = await supabase
        .from('platform_settings')
        .upsert({ key, value: value as any, updated_by: user?.id }, { onConflict: 'key' });
      if (error) throw error;
      // Log audit
      await supabase.from('admin_audit_logs').insert({
        admin_id: user!.id,
        action: 'toggle_feature_flag',
        details: { key, value },
      });
    },
    onSuccess: (_, { key, value }) => {
      qc.invalidateQueries({ queryKey: ['admin-feature-flags'] });
      toast({ title: `Feature "${key}" ${value ? 'ativada' : 'desativada'}` });
    },
    onError: () => toast({ title: 'Erro ao alterar feature flag', variant: 'destructive' }),
  });

  // System health checks
  const { data: healthChecks, isLoading: isCheckingHealth, refetch: recheckHealth } = useQuery({
    queryKey: ['admin-health-checks'],
    queryFn: async (): Promise<HealthCheck[]> => {
      const checks: HealthCheck[] = [];

      // Check Supabase connection
      try {
        const start = Date.now();
        await supabase.from('profiles').select('id').limit(1);
        const ms = Date.now() - start;
        checks.push({
          name: 'Banco de Dados (Supabase)',
          status: ms < 500 ? 'ok' : 'warning',
          message: ms < 500 ? `Conectado (${ms}ms)` : `Lento (${ms}ms)`,
          icon: Database,
        });
      } catch {
        checks.push({ name: 'Banco de Dados (Supabase)', status: 'error', message: 'Sem conexão', icon: Database });
      }

      // Check Auth
      try {
        const { data: { session } } = await supabase.auth.getSession();
        checks.push({
          name: 'Autenticação',
          status: session ? 'ok' : 'warning',
          message: session ? 'Sessão ativa' : 'Sem sessão',
          icon: Lock,
        });
      } catch {
        checks.push({ name: 'Autenticação', status: 'error', message: 'Erro', icon: Lock });
      }

      // Check Storage
      try {
        const { data } = await supabase.storage.listBuckets();
        checks.push({
          name: 'Storage',
          status: 'ok',
          message: `${data?.length ?? 0} buckets`,
          icon: Server,
        });
      } catch {
        checks.push({ name: 'Storage', status: 'warning', message: 'Não verificado', icon: Server });
      }

      // Check AwesomeAPI (exchange rate)
      try {
        const res = await fetch('https://economia.awesomeapi.com.br/json/last/USD-BRL', { signal: AbortSignal.timeout(3000) });
        checks.push({
          name: 'API de Câmbio (AwesomeAPI)',
          status: res.ok ? 'ok' : 'warning',
          message: res.ok ? 'Online' : `HTTP ${res.status}`,
          icon: Globe,
        });
      } catch {
        checks.push({ name: 'API de Câmbio (AwesomeAPI)', status: 'warning', message: 'Sem resposta (gratuita)', icon: Globe });
      }

      return checks;
    },
    staleTime: 30_000,
  });

  const grouped = FEATURE_FLAGS.reduce((acc, f) => {
    if (!acc[f.category]) acc[f.category] = [];
    acc[f.category].push(f);
    return acc;
  }, {} as Record<string, FeatureFlag[]>);

  return (
    <AdminLayout>
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-8">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Sistema & Configurações</h2>
          <p className="text-muted-foreground text-sm mt-1">Controle de features, saúde do sistema e configurações globais da plataforma.</p>
        </div>

        {/* Health Checks */}
        <Card className="border border-border  bg-card/50 backdrop-blur-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle className="text-lg flex items-center gap-2">
              <Server className="w-5 h-5 text-primary" /> Saúde do Sistema
            </CardTitle>
            <Button variant="outline" size="sm" onClick={() => recheckHealth()} disabled={isCheckingHealth} className="rounded-xl gap-1.5 h-8">
              {isCheckingHealth ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
              Verificar
            </Button>
          </CardHeader>
          <CardContent>
            {isCheckingHealth ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="w-6 h-6 animate-spin text-primary/50" />
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {(healthChecks ?? []).map((check, i) => {
                  const Icon = check.icon;
                  return (
                    <motion.div
                      key={check.name}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.05 }}
                      className="flex items-center gap-3 p-3 rounded-xl bg-muted/40"
                    >
                      <Icon className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{check.name}</p>
                        <p className="text-xs text-muted-foreground">{check.message}</p>
                      </div>
                      {check.status === 'ok' && <CheckCircle2 className="w-4 h-4 text-income flex-shrink-0" />}
                      {check.status === 'warning' && <AlertTriangle className="w-4 h-4 text-amber-500 flex-shrink-0" />}
                      {check.status === 'error' && <XCircle className="w-4 h-4 text-expense flex-shrink-0" />}
                    </motion.div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Feature Flags */}
        <Card className="border border-border  bg-card/50 backdrop-blur-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg flex items-center gap-2">
              <Zap className="w-5 h-5 text-primary" /> Feature Flags
            </CardTitle>
            <p className="text-xs text-muted-foreground">Ative ou desative funcionalidades para todos os usuários da plataforma.</p>
          </CardHeader>
          <CardContent className="space-y-6">
            {isLoading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="w-6 h-6 animate-spin text-primary/50" />
              </div>
            ) : (
              Object.entries(grouped).map(([category, features]) => {
                const cat = CATEGORY_LABELS[category];
                return (
                  <div key={category} className="space-y-3">
                    <div className="flex items-center gap-2">
                      <Badge className={`text-xs ${cat.color} border-0`}>{cat.label}</Badge>
                      <Separator className="flex-1" />
                    </div>
                    <div className="space-y-2">
                      {features.map(f => {
                        const Icon = f.icon;
                        const enabled = flags[f.key] ?? true;
                        return (
                          <div key={f.key} className="flex items-center justify-between p-3 rounded-xl bg-muted/30 hover:bg-muted/50 transition-colors">
                            <div className="flex items-center gap-3">
                              <div className={`p-2 rounded-lg ${enabled ? 'bg-primary/10' : 'bg-muted'}`}>
                                <Icon className={`w-4 h-4 ${enabled ? 'text-primary' : 'text-muted-foreground'}`} />
                              </div>
                              <div>
                                <div className="flex items-center gap-2">
                                  <p className="text-sm font-medium">{f.label}</p>
                                  {f.requiresExternal && (
                                    <Badge variant="outline" className="text-xs text-amber-500 border-amber-500/30">
                                      Requer: {f.requiresExternal}
                                    </Badge>
                                  )}
                                </div>
                                <p className="text-xs text-muted-foreground">{f.description}</p>
                              </div>
                            </div>
                            <Switch
                              checked={enabled}
                              disabled={isToggling}
                              onCheckedChange={v => toggleFlag({ key: f.key, value: v })}
                            />
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>

        {/* External APIs Status */}
        <Card className="border border-border  bg-card/50 backdrop-blur-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg flex items-center gap-2">
              <Globe className="w-5 h-5 text-primary" /> APIs Externas
            </CardTitle>
            <p className="text-xs text-muted-foreground">Status das integrações externas necessárias para funcionalidades avançadas.</p>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {[
                { name: 'AwesomeAPI (Câmbio)', status: 'ready', note: 'Gratuita, sem chave necessária', url: 'https://docs.awesomeapi.com.br' },
                { name: 'OpenAI / Gemini (IA Generativa)', status: 'pending', note: 'Requer chave de API — configure em variáveis de ambiente', url: 'https://platform.openai.com' },
                { name: 'Pluggy (Open Finance)', status: 'pending', note: 'Requer contrato e CNPJ — decisão de negócio', url: 'https://pluggy.ai' },
                { name: 'SEFAZ (Scanner NF-e)', status: 'pending', note: 'API pública, requer implementação por estado', url: 'https://www.nfe.fazenda.gov.br' },
              ].map((api, i) => (
                <div key={api.name} className="flex items-center gap-3 p-3 rounded-xl bg-muted/30">
                  <div className={`w-2 h-2 rounded-full flex-shrink-0 ${api.status === 'ready' ? 'bg-income' : 'bg-amber-500'}`} />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium">{api.name}</p>
                    <p className="text-xs text-muted-foreground">{api.note}</p>
                  </div>
                  <Badge variant={api.status === 'ready' ? 'outline' : 'secondary'} className={`text-xs flex-shrink-0 ${api.status === 'ready' ? 'text-income border-income/30' : ''}`}>
                    {api.status === 'ready' ? 'Pronto' : 'Pendente'}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </AdminLayout>
  );
}


