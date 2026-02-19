import { useProfile } from '@/hooks/useProfile';
import { useAuth } from '@/contexts/AuthContext';
import { useCategories } from '@/hooks/useCategories';
import { useTheme } from 'next-themes';
import { motion } from 'framer-motion';
import { User, Camera, Loader2, LogOut, Tag, Trash2, Plus, Calculator, Sun, Moon, Monitor, ChevronRight, KeyRound, UserX, Eye, EyeOff, ExternalLink, Minimize2, Download, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ResponsiveSheet } from '@/components/ui/responsive-sheet';
import { useState, useRef, useEffect } from 'react';
import { useToast } from '@/hooks/use-toast';
import { Skeleton } from '@/components/ui/skeleton';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { supabase } from '@/integrations/supabase/client';
import { useQueryClient } from '@tanstack/react-query';
import { ConfirmDeleteDialog } from '@/components/ConfirmDeleteDialog';
import { useNavigate } from 'react-router-dom';

const SettingsPage = () => {
  const { profile, isLoading, updateProfile, uploadAvatar } = useProfile();
  const { user, signOut } = useAuth();
  const { categories, isLoading: catsLoading, seedDefaultCategories, addCategory } = useCategories();
  const { toast } = useToast();
  const { theme, setTheme } = useTheme();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Change password state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [changingPassword, setChangingPassword] = useState(false);
  const [showChangePassword, setShowChangePassword] = useState(false);
  
  // Delete account state
  const [showDeleteAccount, setShowDeleteAccount] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');

  const [fullName, setFullName] = useState('');
  const [currency, setCurrency] = useState('BRL');
  const [showAddCat, setShowAddCat] = useState(false);
  const [catName, setCatName] = useState('');
  const [catIcon, setCatIcon] = useState('📦');
  const [catType, setCatType] = useState('expense');
  const [catColor, setCatColor] = useState('#6B7280');
  const [catParentId, setCatParentId] = useState('');
  const [deleteCatId, setDeleteCatId] = useState<string | null>(null);

  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name || '');
      setCurrency(profile.currency);
    }
  }, [profile]);

  const handleSave = async () => {
    try {
      await updateProfile.mutateAsync({ full_name: fullName, currency });
      toast({ title: 'Perfil atualizado!' });
    } catch (e: any) {
      toast({ title: 'Erro', description: e.message, variant: 'destructive' });
    }
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      await uploadAvatar.mutateAsync(file);
      toast({ title: 'Avatar atualizado!' });
    } catch (e: any) {
      toast({ title: 'Erro', description: e.message, variant: 'destructive' });
    }
  };

  const handleSeedCategories = async () => {
    try {
      await seedDefaultCategories.mutateAsync();
      toast({ title: 'Categorias padrão criadas!' });
    } catch (e: any) {
      toast({ title: 'Erro', description: e.message, variant: 'destructive' });
    }
  };

  const handleAddCategory = async () => {
    if (!catName.trim()) return;
    try {
      await addCategory.mutateAsync({
        name: catName,
        icon: catIcon,
        type: catType,
        color: catColor,
        parent_id: catParentId || null,
      });
      setShowAddCat(false);
      setCatName('');
      setCatIcon('📦');
      setCatParentId('');
      toast({ title: 'Categoria criada!' });
    } catch (e: any) {
      toast({ title: 'Erro', description: e.message, variant: 'destructive' });
    }
  };

  const handleDeleteCategory = async () => {
    if (!deleteCatId) return;
    try {
      const { error } = await supabase.from('categories').delete().eq('id', deleteCatId);
      if (error) throw error;
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      toast({ title: 'Categoria removida' });
    } catch (e: any) {
      toast({ title: 'Erro', description: e.message, variant: 'destructive' });
    }
    setDeleteCatId(null);
  };

  const handleChangePassword = async () => {
    if (newPassword !== confirmNewPassword) {
      toast({ title: 'As senhas não coincidem', variant: 'destructive' });
      return;
    }
    if (newPassword.length < 6) {
      toast({ title: 'A senha deve ter pelo menos 6 caracteres', variant: 'destructive' });
      return;
    }
    setChangingPassword(true);
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) {
      toast({ title: 'Erro ao alterar senha', description: error.message, variant: 'destructive' });
    } else {
      toast({ title: 'Senha alterada com sucesso!' });
      setShowChangePassword(false);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
    }
    setChangingPassword(false);
  };

  const handleDeleteAccount = async () => {
    if (deleteConfirmText !== 'EXCLUIR') {
      toast({ title: 'Digite EXCLUIR para confirmar', variant: 'destructive' });
      return;
    }
    try {
      // Delete all user data
      const userId = user!.id;
      await supabase.from('transactions').delete().eq('user_id', userId);
      await supabase.from('budgets').delete().eq('user_id', userId);
      await supabase.from('goals').delete().eq('user_id', userId);
      await supabase.from('accounts').delete().eq('user_id', userId);
      await supabase.from('credit_cards').delete().eq('user_id', userId);
      await supabase.from('categories').delete().eq('user_id', userId);
      await supabase.from('transaction_rules').delete().eq('user_id', userId);
      await supabase.from('invoice_payments').delete().eq('user_id', userId);
      await supabase.from('profiles').delete().eq('id', userId);
      await signOut();
      toast({ title: 'Conta excluída', description: 'Todos os seus dados foram removidos.' });
    } catch (e: any) {
      toast({ title: 'Erro ao excluir conta', description: e.message, variant: 'destructive' });
    }
  };

  // Group categories by parent
  const parentCategories = categories.filter(c => !c.parent_id);
  const getChildren = (parentId: string) => categories.filter(c => c.parent_id === parentId);

  const commonEmojis = ['🍔', '🚗', '🏠', '💊', '📚', '🎮', '🛍️', '📱', '💰', '💻', '📈', '📦', '✈️', '🎬', '⚽', '👕', '🐱', '💡', '🔧', '🎁'];

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background pb-24">
        <div className="px-5 pt-12 space-y-4">
          <Skeleton className="h-8 w-40" />
          <Skeleton className="h-20 w-full rounded-2xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-24">
      <div className="px-5 pt-8 md:pt-0">
        <h1 className="font-display text-2xl font-bold mb-6">Configurações</h1>

        {/* Profile - compact, links to /profile */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="glass-card rounded-2xl p-5 mb-4">
          <button onClick={() => navigate('/profile')} className="flex items-center gap-4 w-full text-left">
            <Avatar className="w-14 h-14">
              <AvatarImage src={profile?.avatar_url || ''} />
              <AvatarFallback className="bg-primary/10 text-primary text-xl">
                {fullName?.charAt(0)?.toUpperCase() || <User className="w-6 h-6" />}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1">
              <p className="font-medium">{fullName || 'Seu nome'}</p>
              <p className="text-xs text-muted-foreground">{user?.email}</p>
            </div>
            <ExternalLink className="w-4 h-4 text-muted-foreground" />
          </button>
        </motion.div>

        {/* Categories with hierarchy */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="glass-card rounded-2xl p-5 mb-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Tag className="w-4 h-4 text-primary" />
              <h3 className="font-display font-semibold text-sm">Categorias</h3>
            </div>
            <Button onClick={() => setShowAddCat(true)} size="sm" variant="outline" className="rounded-xl text-xs h-8">
              <Plus className="w-3 h-3 mr-1" /> Nova
            </Button>
          </div>

          {categories.length === 0 ? (
            <div>
              <p className="text-sm text-muted-foreground mb-3">Nenhuma categoria encontrada.</p>
              <Button onClick={handleSeedCategories} disabled={seedDefaultCategories.isPending} variant="outline" className="rounded-xl w-full">
                {seedDefaultCategories.isPending ? 'Criando...' : 'Criar categorias padrão'}
              </Button>
            </div>
          ) : (
            <div className="space-y-1">
              {parentCategories.map(c => {
                const children = getChildren(c.id);
                return (
                  <div key={c.id}>
                    <div className="flex items-center justify-between p-2 rounded-lg bg-secondary group">
                      <div className="flex items-center gap-2">
                        <span>{c.icon}</span>
                        <span className="text-xs font-medium">{c.name}</span>
                        <span className="text-[10px] text-muted-foreground px-1.5 py-0.5 rounded bg-card">
                          {c.type === 'income' ? 'Receita' : 'Despesa'}
                        </span>
                        {children.length > 0 && (
                          <span className="text-[10px] text-muted-foreground">{children.length} sub</span>
                        )}
                      </div>
                      <button
                        onClick={() => setDeleteCatId(c.id)}
                        className="p-1 rounded hover:bg-destructive/10 opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <Trash2 className="w-3 h-3 text-destructive" />
                      </button>
                    </div>
                    {children.map(child => (
                      <div key={child.id} className="flex items-center justify-between p-2 pl-8 rounded-lg bg-secondary/50 group ml-4 mt-0.5">
                        <div className="flex items-center gap-2">
                          <ChevronRight className="w-3 h-3 text-muted-foreground" />
                          <span>{child.icon}</span>
                          <span className="text-xs font-medium">{child.name}</span>
                        </div>
                        <button
                          onClick={() => setDeleteCatId(child.id)}
                          className="p-1 rounded hover:bg-destructive/10 opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <Trash2 className="w-3 h-3 text-destructive" />
                        </button>
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
          )}
        </motion.div>

        {/* Accounting Mode */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className="glass-card rounded-2xl p-5 mb-4">
          <div className="flex items-center gap-2 mb-3">
            <Calculator className="w-4 h-4 text-primary" />
            <h3 className="font-display font-semibold text-sm">Modo de Contabilidade</h3>
          </div>
          <div className="space-y-3">
            <div className="flex items-center justify-between p-3 rounded-xl bg-secondary">
              <div>
                <p className="text-sm font-medium">Regime de Caixa</p>
                <p className="text-xs text-muted-foreground">Considera apenas transações marcadas como pagas</p>
              </div>
              <Switch
                checked={localStorage.getItem('accounting_mode') !== 'accrual'}
                onCheckedChange={(checked) => {
                  localStorage.setItem('accounting_mode', checked ? 'cash' : 'accrual');
                  toast({ title: `Modo alterado para ${checked ? 'Caixa' : 'Competência'}` });
                }}
              />
            </div>
            <p className="text-[11px] text-muted-foreground">
              <strong>Caixa:</strong> só conta dinheiro efetivamente movimentado (pago). <br />
              <strong>Competência:</strong> conta pelo período do gasto, independente do pagamento.
            </p>
          </div>
        </motion.div>

        {/* Monthly Report Toggle */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.155 }} className="glass-card rounded-2xl p-5 mb-4">
          <div className="flex items-center gap-2 mb-3">
            <Download className="w-4 h-4 text-primary" />
            <h3 className="font-display font-semibold text-sm">Relatório Mensal</h3>
          </div>
          <div className="flex items-center justify-between p-3 rounded-xl bg-secondary">
            <div>
              <p className="text-sm font-medium">Gerar relatório mensal</p>
              <p className="text-xs text-muted-foreground">Resumo automático do mês anterior com receitas, despesas e top categorias</p>
            </div>
            <Switch
              checked={(profile as any)?.monthly_report_enabled ?? false}
              onCheckedChange={async (checked) => {
                try {
                  await updateProfile.mutateAsync({ monthly_report_enabled: checked } as any);
                  toast({ title: checked ? 'Relatório mensal ativado' : 'Relatório mensal desativado' });
                } catch (e: any) {
                  toast({ title: 'Erro', description: e.message, variant: 'destructive' });
                }
              }}
            />
          </div>
        </motion.div>

        {/* Compact Mode */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.16 }} className="glass-card rounded-2xl p-5 mb-4">
          <div className="flex items-center gap-2 mb-3">
            <Minimize2 className="w-4 h-4 text-primary" />
            <h3 className="font-display font-semibold text-sm">Modo Compacto</h3>
          </div>
          <div className="flex items-center justify-between p-3 rounded-xl bg-secondary">
            <div>
              <p className="text-sm font-medium">Visualização compacta</p>
              <p className="text-xs text-muted-foreground">Reduz espaçamento e tamanho de fonte nas listas</p>
            </div>
            <Switch
              checked={(profile as any)?.compact_mode ?? false}
              onCheckedChange={async (checked) => {
                try {
                  await updateProfile.mutateAsync({ compact_mode: checked } as any);
                  toast({ title: checked ? 'Modo compacto ativado' : 'Modo compacto desativado' });
                } catch (e: any) {
                  toast({ title: 'Erro', description: e.message, variant: 'destructive' });
                }
              }}
            />
          </div>
        </motion.div>

        {/* Theme */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.17 }} className="glass-card rounded-2xl p-5 mb-4">
          <div className="flex items-center gap-2 mb-3">
            <Sun className="w-4 h-4 text-primary" />
            <h3 className="font-display font-semibold text-sm">Aparência</h3>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {[
              { value: 'light', label: 'Claro', icon: Sun },
              { value: 'dark', label: 'Escuro', icon: Moon },
              { value: 'system', label: 'Sistema', icon: Monitor },
            ].map(opt => {
              const Icon = opt.icon;
              const active = theme === opt.value;
              return (
                <button
                  key={opt.value}
                  onClick={() => setTheme(opt.value)}
                  className={`flex flex-col items-center gap-1.5 p-3 rounded-xl border transition-all ${active ? 'bg-primary/10 border-primary/30 text-primary' : 'border-border text-muted-foreground hover:bg-secondary'
                    }`}
                >
                  <Icon className="w-5 h-5" />
                  <span className="text-xs font-medium">{opt.label}</span>
                </button>
              );
            })}
          </div>

          {/* Accent Color */}
          <div className="mt-4">
            <p className="text-xs text-muted-foreground font-medium mb-2">Cor de destaque</p>
            <div className="flex gap-2">
              {[
                { name: 'violet', hsl: '262 83% 58%', bg: '#8B5CF6' },
                { name: 'blue', hsl: '217 91% 60%', bg: '#3B82F6' },
                { name: 'green', hsl: '142 71% 45%', bg: '#22C55E' },
                { name: 'orange', hsl: '25 95% 53%', bg: '#F97316' },
                { name: 'pink', hsl: '330 81% 60%', bg: '#EC4899' },
              ].map(color => {
                const current = localStorage.getItem('accent_color') || 'violet';
                return (
                  <button
                    key={color.name}
                    onClick={() => {
                      localStorage.setItem('accent_color', color.name);
                      document.documentElement.style.setProperty('--primary', color.hsl);
                      toast({ title: `Cor alterada para ${color.name}` });
                    }}
                    className={`w-8 h-8 rounded-full border-2 transition-all ${current === color.name ? 'border-foreground scale-110' : 'border-transparent'}`}
                    style={{ backgroundColor: color.bg }}
                  />
                );
              })}
            </div>
          </div>
        </motion.div>

        {/* Change Password */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.19 }} className="glass-card rounded-2xl p-5 mb-4">
          <div className="flex items-center gap-2 mb-3">
            <KeyRound className="w-4 h-4 text-primary" />
            <h3 className="font-display font-semibold text-sm">Segurança</h3>
          </div>
          {!showChangePassword ? (
            <Button onClick={() => setShowChangePassword(true)} variant="outline" className="w-full rounded-xl">
              Alterar senha
            </Button>
          ) : (
            <div className="space-y-3">
              <div>
                <Label className="text-xs text-muted-foreground">Nova senha</Label>
                <Input type="password" value={newPassword} onChange={e => setNewPassword(e.target.value)} placeholder="••••••••" className="mt-1 bg-secondary border-0 h-12 rounded-xl" minLength={6} />
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">Confirmar nova senha</Label>
                <Input type="password" value={confirmNewPassword} onChange={e => setConfirmNewPassword(e.target.value)} placeholder="••••••••" className="mt-1 bg-secondary border-0 h-12 rounded-xl" minLength={6} />
              </div>
              <div className="flex gap-2">
                <Button onClick={() => setShowChangePassword(false)} variant="outline" className="flex-1 rounded-xl">Cancelar</Button>
                <Button onClick={handleChangePassword} disabled={changingPassword} className="flex-1 rounded-xl gradient-primary text-primary-foreground">
                  {changingPassword ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Salvar'}
                </Button>
              </div>
            </div>
          )}
        </motion.div>

        {/* Backup / Export Import */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.18 }} className="glass-card rounded-2xl p-5 mb-4">
          <div className="flex items-center gap-2 mb-3">
            <Download className="w-4 h-4 text-primary" />
            <h3 className="font-display font-semibold text-sm">Backup de Dados</h3>
          </div>
          <div className="space-y-3">
            <Button
              variant="outline"
              className="w-full rounded-xl gap-2"
              onClick={async () => {
                try {
                  const userId = user!.id;
                  const [accs, cats, txs, budgets, goalsList, cardsList, watchlistsList] = await Promise.all([
                    supabase.from('accounts').select('*').eq('user_id', userId),
                    supabase.from('categories').select('*').eq('user_id', userId),
                    supabase.from('transactions').select('*').eq('user_id', userId),
                    supabase.from('budgets').select('*').eq('user_id', userId),
                    supabase.from('goals').select('*').eq('user_id', userId),
                    supabase.from('credit_cards').select('*').eq('user_id', userId),
                    supabase.from('watchlists').select('*').eq('user_id', userId),
                  ]);
                  const backup = {
                    version: 1,
                    exported_at: new Date().toISOString(),
                    accounts: accs.data || [],
                    categories: cats.data || [],
                    transactions: txs.data || [],
                    budgets: budgets.data || [],
                    goals: goalsList.data || [],
                    credit_cards: cardsList.data || [],
                    watchlists: watchlistsList.data || [],
                  };
                  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `finset-backup-${new Date().toISOString().slice(0, 10)}.json`;
                  a.click();
                  URL.revokeObjectURL(url);
                  toast({ title: 'Backup exportado com sucesso!' });
                } catch (e: any) {
                  toast({ title: 'Erro ao exportar', description: e.message, variant: 'destructive' });
                }
              }}
            >
              <Download className="w-4 h-4" /> Exportar backup JSON
            </Button>
            <div>
              <input
                type="file"
                accept=".json"
                className="hidden"
                id="import-backup"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  try {
                    const text = await file.text();
                    const data = JSON.parse(text);
                    if (!data.version || !data.accounts || !data.transactions) {
                      toast({ title: 'Arquivo inválido', description: 'O arquivo não é um backup válido do FinSet.', variant: 'destructive' });
                      return;
                    }
                    const userId = user!.id;
                    let imported = 0;
                    for (const acc of data.accounts) {
                      const { error } = await supabase.from('accounts').upsert({ ...acc, user_id: userId });
                      if (!error) imported++;
                    }
                    for (const cat of data.categories) {
                      await supabase.from('categories').upsert({ ...cat, user_id: userId });
                    }
                    for (const tx of data.transactions) {
                      await supabase.from('transactions').upsert({ ...tx, user_id: userId });
                    }
                    for (const b of data.budgets) {
                      await supabase.from('budgets').upsert({ ...b, user_id: userId });
                    }
                    for (const g of data.goals) {
                      await supabase.from('goals').upsert({ ...g, user_id: userId });
                    }
                    for (const c of data.credit_cards) {
                      await supabase.from('credit_cards').upsert({ ...c, user_id: userId });
                    }
                    for (const w of data.watchlists) {
                      await supabase.from('watchlists').upsert({ ...w, user_id: userId });
                    }
                    queryClient.invalidateQueries();
                    toast({ title: 'Backup importado!', description: `Dados restaurados com sucesso.` });
                  } catch (e: any) {
                    toast({ title: 'Erro ao importar', description: e.message, variant: 'destructive' });
                  }
                  e.target.value = '';
                }}
              />
              <Button variant="outline" className="w-full rounded-xl gap-2" onClick={() => document.getElementById('import-backup')?.click()}>
                <Upload className="w-4 h-4" /> Importar backup JSON
              </Button>
            </div>
            <p className="text-[11px] text-muted-foreground">
              Exporte todos os seus dados como JSON para backup. Importe para restaurar.
            </p>
          </div>
        </motion.div>

        {/* Logout */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="space-y-3">
          <Button onClick={signOut} variant="outline" className="w-full h-12 rounded-xl border-destructive/30 text-destructive hover:bg-destructive/10">
            <LogOut className="w-4 h-4 mr-2" /> Sair da conta
          </Button>

          {/* Delete Account */}
          {!showDeleteAccount ? (
            <button onClick={() => setShowDeleteAccount(true)} className="w-full text-center text-xs text-muted-foreground hover:text-destructive transition-colors py-2">
              <UserX className="w-3.5 h-3.5 inline mr-1" /> Excluir minha conta
            </button>
          ) : (
            <div className="glass-card rounded-2xl p-4 border-destructive/30">
              <p className="text-sm font-medium text-destructive mb-2">⚠️ Ação irreversível</p>
              <p className="text-xs text-muted-foreground mb-3">
                Todos os seus dados serão excluídos permanentemente. Digite <strong>EXCLUIR</strong> para confirmar.
              </p>
              <Input value={deleteConfirmText} onChange={e => setDeleteConfirmText(e.target.value)} placeholder="EXCLUIR" className="mb-3 bg-secondary border-0 h-10 rounded-xl" />
              <div className="flex gap-2">
                <Button onClick={() => { setShowDeleteAccount(false); setDeleteConfirmText(''); }} variant="outline" size="sm" className="flex-1 rounded-xl">Cancelar</Button>
                <Button onClick={handleDeleteAccount} disabled={deleteConfirmText !== 'EXCLUIR'} variant="destructive" size="sm" className="flex-1 rounded-xl">
                  Excluir conta
                </Button>
              </div>
            </div>
          )}
        </motion.div>
      </div>

      {/* Add Category Sheet with parent selector */}
      <ResponsiveSheet open={showAddCat} onOpenChange={setShowAddCat} title="Nova Categoria">
        <div className="space-y-4">
          <div>
            <Label className="text-xs text-muted-foreground">Nome</Label>
            <Input value={catName} onChange={e => setCatName(e.target.value)} placeholder="Ex: Pets" className="mt-1 bg-secondary border-0 h-12 rounded-xl" />
          </div>
          <div>
            <Label className="text-xs text-muted-foreground">Categoria pai (opcional)</Label>
            <Select value={catParentId} onValueChange={setCatParentId}>
              <SelectTrigger className="mt-1 bg-secondary border-0 h-12 rounded-xl"><SelectValue placeholder="Nenhuma (categoria raiz)" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="">Nenhuma (raiz)</SelectItem>
                {parentCategories.map(c => (
                  <SelectItem key={c.id} value={c.id}>{c.icon} {c.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs text-muted-foreground">Ícone</Label>
            <div className="flex flex-wrap gap-2 mt-1">
              {commonEmojis.map(emoji => (
                <button
                  key={emoji}
                  onClick={() => setCatIcon(emoji)}
                  className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg transition-all ${catIcon === emoji ? 'bg-primary/20 border-2 border-primary/30 scale-110' : 'bg-secondary hover:bg-secondary/80'
                    }`}
                >
                  {emoji}
                </button>
              ))}
            </div>
          </div>
          <div>
            <Label className="text-xs text-muted-foreground">Tipo</Label>
            <Select value={catType} onValueChange={setCatType}>
              <SelectTrigger className="mt-1 bg-secondary border-0 h-12 rounded-xl"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="expense">Despesa</SelectItem>
                <SelectItem value="income">Receita</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs text-muted-foreground">Cor</Label>
            <Input type="color" value={catColor} onChange={e => setCatColor(e.target.value)} className="mt-1 h-12 rounded-xl w-20" />
          </div>
          <Button onClick={handleAddCategory} disabled={addCategory.isPending} className="w-full h-12 rounded-xl gradient-primary text-primary-foreground font-semibold">
            {addCategory.isPending ? 'Salvando...' : 'Criar Categoria'}
          </Button>
        </div>
      </ResponsiveSheet>
      {/* Confirm Delete Category */}
      <ConfirmDeleteDialog
        open={!!deleteCatId}
        onOpenChange={() => setDeleteCatId(null)}
        onConfirm={handleDeleteCategory}
        title="Excluir categoria"
        description="Deseja excluir esta categoria? Transações associadas perderão a categoria."
      />
    </div>
  );
};

export default SettingsPage;
