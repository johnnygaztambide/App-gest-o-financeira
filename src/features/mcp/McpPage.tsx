import { getErrorMessage } from '@/lib/network-error';
import { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Key, Plus, Trash2, ShieldCheck, ShieldOff, Copy,
  CheckCircle2, XCircle, Clock, AlertTriangle, Activity, Zap,
  RefreshCw, Terminal, BookOpen, ExternalLink, ChevronRight,
  Link2, Lock, ClipboardPaste,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { useMcpKeys, useMcpPendingApprovals, useMcpActionLog, McpScope } from '@/hooks/useMcpKeys';
import { useToast } from '@/hooks/use-toast';
import { format, formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL ?? '';
const PROJECT_ID = import.meta.env.VITE_SUPABASE_PROJECT_ID ?? '';

// ━━ URLs ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

function mcpServerUrl() {
  return `${SUPABASE_URL}/functions/v1/mcp-server`;
}

function mcpDisplayUrl() {
  const custom = import.meta.env.VITE_MCP_DISPLAY_URL;
  return custom || mcpServerUrl();
}

function oauthMetaUrl() {
  return `${SUPABASE_URL}/functions/v1/mcp-oauth/.well-known/oauth-authorization-server`;
}

function oauthAuthorizeUrl() {
  return `${SUPABASE_URL}/functions/v1/mcp-oauth/authorize`;
}

function oauthTokenUrl() {
  return `${SUPABASE_URL}/functions/v1/mcp-oauth/token`;
}

function protectedResourceUrl() {
  return `${SUPABASE_URL}/functions/v1/mcp-server/.well-known/oauth-protected-resource`;
}

// ━━ Copiar com feedback ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

function useCopyFeedback(timeoutMs = 2000) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const copy = useCallback(async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), timeoutMs);
      return true;
    } catch {
      return false;
    }
  }, [timeoutMs]);

  return { copiedId, copy };
}

// ━━ Campo copiável ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

function CopyField({ label, value, id }: { label: string; value: string; id: string }) {
  const { copiedId, copy } = useCopyFeedback();
  const isCopied = copiedId === id;

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <Label className="text-xs text-muted-foreground font-medium">{label}</Label>
        <button
          onClick={() => copy(value, id)}
          className={`flex items-center gap-1 text-xs px-2 py-0.5 rounded-md transition-all duration-200 ${
            isCopied
              ? 'bg-emerald-500/15 text-emerald-400'
              : 'bg-muted/50 text-muted-foreground hover:bg-primary/10 hover:text-primary'
          }`}
        >
          {isCopied ? (
            <>
              <CheckCircle2 className="w-3 h-3" />
              Copiado!
            </>
          ) : (
            <>
              <Copy className="w-3 h-3" />
              Copiar
            </>
          )}
        </button>
      </div>
      <code className="block w-full text-xs font-mono bg-background border rounded-lg px-3 py-2 break-all select-all">
        {value}
      </code>
    </div>
  );
}

// ━━ Scope info ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

const SCOPE_INFO: Record<McpScope, { label: string; description: string; color: string }> = {
  read:   { label: 'Leitura',  description: 'Consultar dados, relatórios e resumos',        color: 'bg-blue-500/10 text-blue-400 border-blue-500/20' },
  write:  { label: 'Escrita',  description: 'Criar e editar transações, metas, orçamentos', color: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' },
  delete: { label: 'Exclusão', description: 'Deletar registros (requer confirmação no app)',color: 'bg-amber-500/10 text-amber-400 border-amber-500/20' },
  admin:  { label: 'Admin',    description: 'Configurações do perfil e ações críticas',     color: 'bg-rose-500/10 text-rose-400 border-rose-500/20' },
};

const RISK_COLORS: Record<string, string> = {
  medium:   'bg-amber-500/10 text-amber-400 border-amber-500/20',
  high:     'bg-orange-500/10 text-orange-400 border-orange-500/20',
  critical: 'bg-rose-500/10 text-rose-400 border-rose-500/20',
};

const RISK_LABELS: Record<string, string> = {
  medium: 'Médio', high: 'Alto', critical: 'Crítico',
};

// ━━ Create Key Form ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

function CreateKeyForm({ onClose }: { onClose: () => void }) {
  const { createKey } = useMcpKeys();
  const { toast } = useToast();
  const [name, setName] = useState('');
  const [scopes, setScopes] = useState<McpScope[]>(['read']);
  const [expiresIn, setExpiresIn] = useState('never');
  const [generatedKey, setGeneratedKey] = useState<string | null>(null);

  const toggleScope = (scope: McpScope) => {
    setScopes(prev => prev.includes(scope) ? prev.filter(s => s !== scope) : [...prev, scope]);
  };

  const handleCreate = async () => {
    if (!name.trim() || scopes.length === 0) return;
    try {
      const rawKey = await createKey.mutateAsync({
        name: name.trim(),
        scopes,
        expiresInDays: expiresIn === 'never' ? undefined : Number(expiresIn),
      });
      setGeneratedKey(rawKey);
    } catch (e: unknown) {
      toast({ title: 'Erro ao criar key', description: getErrorMessage(e), variant: 'destructive' });
    }
  };

  if (generatedKey) {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-2 p-3 rounded-xl bg-income/10 border border-income/20">
          <CheckCircle2 className="w-5 h-5 text-income flex-shrink-0" />
          <p className="text-sm font-medium text-income">API Key criada!</p>
        </div>
        <div className="p-4 rounded-xl bg-destructive/5 border border-destructive/20 space-y-3">
          <p className="text-xs text-muted-foreground flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-500 flex-shrink-0" />
            Copie agora — esta key não será exibida novamente
          </p>
          <code className="block w-full text-xs font-mono bg-background px-3 py-2.5 rounded-lg break-all leading-relaxed select-all">
            {generatedKey}
          </code>
          <Button
            size="sm"
            variant="outline"
            className="w-full rounded-xl gap-1.5"
            onClick={() => { navigator.clipboard.writeText(generatedKey); toast({ title: 'Key copiada!' }); }}
          >
            <ClipboardPaste className="w-3.5 h-3.5" /> Copiar key completa
          </Button>
        </div>
        <Button onClick={onClose} className="w-full rounded-xl">Fechar</Button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div>
        <Label className="text-xs text-muted-foreground">Nome da integração</Label>
        <Input
          value={name}
          onChange={e => setName(e.target.value)}
          placeholder="Ex: Kiro Assistant, Claude Desktop"
          className="mt-1 bg-secondary border-0 rounded-xl"
        />
      </div>
      <div>
        <Label className="text-xs text-muted-foreground mb-2 block">Escopos de permissão</Label>
        <div className="space-y-2">
          {(Object.entries(SCOPE_INFO) as [McpScope, any][]).map(([scope, info]) => (
            <label key={scope} className="flex items-start gap-3 p-3 rounded-xl bg-muted/30 cursor-pointer hover:bg-muted/50 transition-colors">
              <Checkbox checked={scopes.includes(scope)} onCheckedChange={() => toggleScope(scope)} className="mt-0.5" />
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium">{info.label}</span>
                  <Badge variant="outline" className={`text-xs ${info.color}`}>{scope}</Badge>
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">{info.description}</p>
              </div>
            </label>
          ))}
        </div>
      </div>
      <div>
        <Label className="text-xs text-muted-foreground">Expiração</Label>
        <Select value={expiresIn} onValueChange={setExpiresIn}>
          <SelectTrigger className="mt-1 bg-secondary border-0 rounded-xl"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="never">Nunca expira</SelectItem>
            <SelectItem value="30">30 dias</SelectItem>
            <SelectItem value="90">90 dias</SelectItem>
            <SelectItem value="365">1 ano</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="flex gap-2">
        <Button variant="outline" onClick={onClose} className="flex-1 rounded-xl">Cancelar</Button>
        <Button
          onClick={handleCreate}
          disabled={!name.trim() || scopes.length === 0 || createKey.isPending}
          className="flex-1 rounded-xl gap-1"
        >
          {createKey.isPending ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Key className="w-4 h-4" />}
          Gerar Key
        </Button>
      </div>
    </div>
  );
}

// ━━ Approval Card ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

function ApprovalCard({ approval, onResolve }: { approval: any; onResolve: (id: string, action: 'approve' | 'reject') => void }) {
  const [loading, setLoading] = useState<'approve' | 'reject' | null>(null);
  const expiresIn = formatDistanceToNow(new Date(approval.expires_at), { locale: ptBR, addSuffix: true });

  const handle = async (action: 'approve' | 'reject') => {
    setLoading(action);
    await onResolve(approval.id, action);
    setLoading(null);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: -20 }}
      className={`border rounded-2xl overflow-hidden ${
        approval.risk_level === 'critical' ? 'border-rose-500/40 bg-rose-500/5' :
        approval.risk_level === 'high' ? 'border-orange-500/30 bg-orange-500/5' :
        'border-amber-500/20 bg-amber-500/5'
      }`}
    >
      <div className="p-4">
        <div className="flex items-start justify-between gap-3 mb-3">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <code className="text-sm font-mono font-bold text-foreground">{approval.tool_name}</code>
              <Badge variant="outline" className={`text-xs ${RISK_COLORS[approval.risk_level]}`}>
                {RISK_LABELS[approval.risk_level]}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
              <Clock className="w-3 h-3" /> Expira {expiresIn}
            </p>
          </div>
        </div>
        <div className="p-3 rounded-xl bg-background/60 mb-3">
          <p className="text-xs font-medium text-foreground mb-1">{approval.risk_reason}</p>
          {Object.keys(approval.arguments).length > 0 && (
            <pre className="text-xs text-muted-foreground mt-2 overflow-x-auto">
              {JSON.stringify(approval.arguments, null, 2)}
            </pre>
          )}
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => handle('reject')} disabled={!!loading}
            className="flex-1 rounded-xl gap-1 border-destructive/30 text-destructive hover:bg-destructive/10">
            {loading === 'reject' ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <XCircle className="w-3.5 h-3.5" />}
            Rejeitar
          </Button>
          <Button size="sm" onClick={() => handle('approve')} disabled={!!loading} className="flex-1 rounded-xl gap-1">
            {loading === 'approve' ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
            Aprovar
          </Button>
        </div>
      </div>
    </motion.div>
  );
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// MAIN PAGE
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

export default function McpPage() {
  const { keys, isLoading: keysLoading, revokeKey, deleteKey } = useMcpKeys();
  const { approvals, isLoading: approvalsLoading, resolve } = useMcpPendingApprovals();
  const { data: logs = [], isLoading: logsLoading } = useMcpActionLog(100);
  const { toast } = useToast();
  const [showCreate, setShowCreate] = useState(false);

  const handleResolve = async (id: string, action: 'approve' | 'reject') => {
    try {
      await resolve.mutateAsync({ approvalId: id, action });
      toast({ title: action === 'approve' ? 'Ação aprovada!' : 'Ação rejeitada.' });
    } catch (e: unknown) {
      toast({ title: 'Erro', description: getErrorMessage(e), variant: 'destructive' });
    }
  };

  // ━━ Dados para o Grok ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  const grokFields = [
    { label: 'URL do Servidor',       value: mcpDisplayUrl(),           id: 'url-grok',         hint: 'Cole aqui no campo "URL do servidor"' },
    { label: 'ID do Cliente',         value: 'finza-mcp',               id: 'client-id',        hint: 'Campo "ID do Cliente"' },
    { label: 'Endpoint de Autorização',value: oauthAuthorizeUrl(),        id: 'auth-url',         hint: 'Campo "Endpoint de Autorização"' },
    { label: 'Endpoint do Token',     value: oauthTokenUrl(),            id: 'token-url',        hint: 'Campo "Endpoint do Token"' },
    { label: 'Escopos',               value: 'read write',              id: 'scopes',           hint: 'Campo "Escopos" (digite e pressione Enter)' },
  ];

  return (
    <div className="space-y-6 pb-8 max-w-3xl mx-auto">
      {/* Header */}
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-primary/10">
              <Zap className="w-5 h-5 text-primary" />
            </div>
            Conectar IA Externa
          </h1>
          <p className="text-sm text-muted-foreground mt-1.5 ml-1">
            Conecte o Grok, Claude Desktop ou qualquer cliente MCP ao seu Poupmi
          </p>
        </div>
        {approvals.length > 0 && (
          <Badge variant="destructive" className="gap-1 animate-pulse">
            <AlertTriangle className="w-3.5 h-3.5" />
            {approvals.length} aprovação{approvals.length > 1 ? 'ões' : ''} pendente{approvals.length > 1 ? 's' : ''}
          </Badge>
        )}
      </div>

      <Tabs defaultValue="grok">
        <TabsList className="mb-4 grid w-full grid-cols-4">
          <TabsTrigger value="grok" className="gap-1.5 text-xs sm:text-sm">
            <Link2 className="w-3.5 h-3.5" /> Conectar
          </TabsTrigger>
          <TabsTrigger value="keys" className="gap-1.5 text-xs sm:text-sm">
            <Key className="w-3.5 h-3.5" /> API Keys
          </TabsTrigger>
          <TabsTrigger value="approvals" className="gap-1.5 relative text-xs sm:text-sm">
            <ShieldCheck className="w-3.5 h-3.5" /> Aprovações
            {approvals.length > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 bg-destructive text-white text-[9px] font-bold rounded-full flex items-center justify-center">
                {approvals.length}
              </span>
            )}
          </TabsTrigger>
          <TabsTrigger value="log" className="gap-1.5 text-xs sm:text-sm">
            <Activity className="w-3.5 h-3.5" /> Log
          </TabsTrigger>
        </TabsList>

        {/* ━━ ABA: CONECTAR (Grok / Qualquer cliente) ━━ */}
        <TabsContent value="grok" className="space-y-5">

          {/* Passo 1: URL principal */}
          <Card className="border-primary/25 bg-primary/[0.03]">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <div className="w-6 h-6 rounded-full bg-primary text-primary-foreground text-xs font-bold flex items-center justify-center flex-shrink-0">1</div>
                URL do Servidor MCP
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-xs text-muted-foreground">
                Copie esta URL e cole no campo <strong>"URL do servidor"</strong> do seu cliente (Grok, Claude, etc.)
              </p>
              <div className="relative group">
                <code className="block w-full text-sm font-mono bg-background border-2 border-primary/20 rounded-xl px-4 py-3 break-all select-all pr-24">
                  {mcpDisplayUrl()}
                </code>
                <button
                  onClick={() => { navigator.clipboard.writeText(mcpDisplayUrl()); toast({ title: 'URL copiada! Cole no Grok.' }); }}
                  className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1.5 px-3 py-1.5 bg-primary text-primary-foreground text-xs font-medium rounded-lg hover:bg-primary/90 transition-colors"
                >
                  <Copy className="w-3.5 h-3.5" /> Copiar
                </button>
              </div>
            </CardContent>
          </Card>

          {/* Passo 2: Credenciais OAuth (Grok pede isso automaticamente) */}
          <Card className="border-border">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <div className="w-6 h-6 rounded-full bg-primary text-primary-foreground text-xs font-bold flex items-center justify-center flex-shrink-0">2</div>
                <Lock className="w-4 h-4 text-amber-400" />
                Credenciais OAuth (Grok / clientes PKCE)
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-xs text-muted-foreground">
                Após colar a URL acima, o Grok vai detectar que precisa de OAuth e mostrar um formulário.
                Copie cada valor abaixo para o campo correspondente:
              </p>

              <div className="grid gap-3">
                {grokFields.map((field) => (
                  <div key={field.id} className="p-3 rounded-xl bg-muted/30 border border-border/50 hover:border-primary/20 transition-colors group">
                    <CopyField {...field} />
                    <p className="text-[11px] text-muted-foreground mt-1 pl-0.5 italic">{field.hint}</p>
                  </div>
                ))}
              </div>

              <div className="p-3 rounded-xl bg-amber-500/5 border border-amber-500/20 text-xs text-amber-300/80">
                <strong>Dica:</strong> No campo "Método de Autenticação de Token", deixe selecionado <code className="bg-muted px-1 rounded">nenhum (somente PKCE)</code>.
                Não preencha "Segredo do Cliente".
              </div>
            </CardContent>
          </Card>

          {/* Passo 3: Login */}
          <Card className="border-border">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <div className="w-6 h-6 rounded-full bg-primary text-primary-foreground text-xs font-bold flex items-center justify-center flex-shrink-0">3</div>
                Login e autorização
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <ol className="space-y-2 text-sm text-muted-foreground list-decimal list-inside">
                <li>Clique em <strong>"Salvar &amp; Conectar"</strong> no Grok</li>
                <li>Vai abrir uma página de login do Poupmi — entre com seu e-mail</li>
                <li>Receba o código de 6 dígitos por e-mail e digite na página</li>
                <li>O Grok será conectado automaticamente</li>
              </ol>
              <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-500/5 border border-emerald-500/20 text-xs text-emerald-400">
                <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                Pronto! Agora pode pedir ao Grok: <em>"Qual é meu saldo este mês?"</em>
              </div>
            </CardContent>
          </Card>

        </TabsContent>

        {/* ━━ ABA: API KEYS ━━ */}
        <TabsContent value="keys" className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">{keys.length} key{keys.length !== 1 ? 's' : ''}</p>
            <Button onClick={() => setShowCreate(true)} size="sm" className="rounded-xl gap-1">
              <Plus className="w-4 h-4" /> Nova API Key
            </Button>
          </div>

          <AnimatePresence>
            {showCreate && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
                <Card className="border-primary/30">
                  <CardHeader className="pb-2"><CardTitle className="text-base">Criar nova API Key</CardTitle></CardHeader>
                  <CardContent><CreateKeyForm onClose={() => setShowCreate(false)} /></CardContent>
                </Card>
              </motion.div>
            )}
          </AnimatePresence>

          {keysLoading ? (
            <div className="space-y-2">{[1,2].map(i => <div key={i} className="h-20 rounded-2xl bg-muted/40 animate-pulse" />)}</div>
          ) : keys.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <Key className="w-10 h-10 mx-auto mb-3 opacity-30" />
              <p className="text-sm">Nenhuma API Key criada</p>
              <p className="text-xs mt-1">Use a aba "Conectar" com OAuth (recomendado), ou crie uma key manualmente para clientes que suportam Bearer token direto.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {keys.map(key => (
                <div key={key.id} className={`p-4 rounded-2xl border ${key.revoked ? 'opacity-50 bg-muted/20 border-border/30' : 'bg-card border-border'}`}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-semibold text-sm">{key.name}</p>
                        {key.revoked && <Badge variant="destructive" className="text-xs">Revogada</Badge>}
                      </div>
                      <code className="text-xs text-muted-foreground font-mono">{key.key_prefix}</code>
                      <div className="flex flex-wrap gap-1 mt-2">
                        {key.scopes.map(s => (
                          <Badge key={s} variant="outline" className={`text-xs ${SCOPE_INFO[s]?.color}`}>{SCOPE_INFO[s]?.label}</Badge>
                        ))}
                      </div>
                      <p className="text-xs text-muted-foreground mt-1.5">
                        Criada {format(new Date(key.created_at), 'dd/MM/yyyy', { locale: ptBR })}
                        {key.last_used_at && ` · Último uso ${formatDistanceToNow(new Date(key.last_used_at), { locale: ptBR, addSuffix: true })}`}
                      </p>
                    </div>
                    <div className="flex gap-1.5 flex-shrink-0">
                      {!key.revoked && (
                        <Button variant="ghost" size="sm" className="h-8 gap-1 text-xs rounded-lg text-amber-500 hover:bg-amber-500/10"
                          onClick={() => { revokeKey.mutate(key.id); toast({ title: 'Key revogada' }); }}>
                          <ShieldOff className="w-3.5 h-3.5" /> Revogar
                        </Button>
                      )}
                      <Button variant="ghost" size="sm" className="h-8 w-8 p-0 rounded-lg text-destructive hover:bg-destructive/10"
                        onClick={() => { deleteKey.mutate(key.id); toast({ title: 'Key removida' }); }}>
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        {/* ━━ ABA: APROVAÇÕES ━━ */}
        <TabsContent value="approvals" className="space-y-4">
          {approvalsLoading ? (
            <div className="space-y-2">{[1,2].map(i => <div key={i} className="h-32 rounded-2xl bg-muted/40 animate-pulse" />)}</div>
          ) : approvals.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <ShieldCheck className="w-10 h-10 mx-auto mb-3 opacity-30 text-income" />
              <p className="text-sm">Nenhuma aprovação pendente</p>
              <p className="text-xs mt-1">Ações sensíveis solicitadas por IAs aparecerão aqui</p>
            </div>
          ) : (
            <AnimatePresence mode="popLayout">
              {approvals.map(a => <ApprovalCard key={a.id} approval={a} onResolve={handleResolve} />)}
            </AnimatePresence>
          )}
        </TabsContent>

        {/* �•��•��•��•��•� ABA: LOG �•��•��•��•��•� */}
        <TabsContent value="log" className="space-y-3">
          {logsLoading ? (
            <div className="space-y-2">{[1,2,3,4,5].map(i => <div key={i} className="h-12 rounded-xl bg-muted/40 animate-pulse" />)}</div>
          ) : logs.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <Activity className="w-10 h-10 mx-auto mb-3 opacity-30" />
              <p className="text-sm">Nenhuma ação registrada ainda</p>
            </div>
          ) : (
            <div className="space-y-1.5">
              {logs.map(log => (
                <div key={log.id} className={`flex items-center gap-3 p-3 rounded-xl ${log.success ? 'bg-muted/30' : 'bg-destructive/5 border border-destructive/20'}`}>
                  {log.success ? <CheckCircle2 className="w-4 h-4 text-income flex-shrink-0" /> : <XCircle className="w-4 h-4 text-destructive flex-shrink-0" />}
                  <div className="flex-1 min-w-0">
                    <code className="text-xs font-mono font-medium">{log.tool_name}</code>
                    {log.error_message && <p className="text-xs text-destructive truncate">{log.error_message}</p>}
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="text-xs text-muted-foreground">{formatDistanceToNow(new Date(log.created_at), { locale: ptBR, addSuffix: true })}</p>
                    {log.duration_ms > 0 && <p className="text-xs text-muted-foreground">{log.duration_ms}ms</p>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
