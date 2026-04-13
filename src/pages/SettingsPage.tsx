import { IconPicker, renderIcon } from '@/components/IconPicker';
import { useProfile } from '@/hooks/useProfile';
import { useAuth } from '@/contexts/AuthContext';
import { useCategories } from '@/hooks/useCategories';
import { useTransactions } from '@/hooks/useTransactions';
import { useFinance } from '@/contexts/FinanceContext';
import { useTheme } from 'next-themes';
import { motion, AnimatePresence } from 'framer-motion';
import {
  User, Camera, Tag, Trash2, Plus, ChevronRight, KeyRound,
  Smartphone, Laptop, Mail, ChevronDown
} from 'lucide-react';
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
import { useNavigate, useParams } from 'react-router-dom';
import { Checkbox } from '@/components/ui/checkbox';
import { cn } from '@/lib/utils';
import { FamilyGroupTab } from '@/components/FamilyGroupTab';
import { BackupTab } from '@/components/BackupTab';

type SettingsTab = 'profile' | 'general' | 'preferences' | 'categories' | 'security' | 'family' | 'backup';

const SettingsPage = () => {
  const { profile, isLoading, updateProfile, uploadAvatar } = useProfile();
  const { user, signOut } = useAuth();
  const { categories, isLoading: catsLoading, seedDefaultCategories, addCategory } = useCategories();
  const { currentMonth } = useFinance();
  const { allTransactions } = useTransactions(currentMonth);
  const { toast } = useToast();
  const { theme, setTheme } = useTheme();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { tab } = useParams<{ tab: string }>();
  const activeTab = (tab as SettingsTab) || 'general';
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Existing states
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [changingPassword, setChangingPassword] = useState(false);
  const [showDeleteAccount, setShowDeleteAccount] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [fullName, setFullName] = useState('');
  const [currency, setCurrency] = useState('BRL');
  const [showAddCat, setShowAddCat] = useState(false);
  const [catName, setCatName] = useState('');
  const [catIcon, setCatIcon] = useState('FaTags');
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

  // Handlers (preserved)
  const handleSaveProfile = async () => {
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

  const handleAddCategory = async () => {
    if (!catName.trim()) return;
    try {
      await addCategory.mutateAsync({
        name: catName, icon: catIcon, type: catType, color: catColor, parent_id: catParentId || null,
      });
      setShowAddCat(false);
      setCatName('');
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
    setChangingPassword(true);
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) {
      toast({ title: 'Erro ao alterar senha', description: error.message, variant: 'destructive' });
    } else {
      toast({ title: 'Senha alterada com sucesso!' });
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

  if (isLoading) return <div className="p-8"><Skeleton className="h-full w-full rounded-2xl" /></div>;

  return (
    <div className="animate-in fade-in duration-500 mb-8 max-w-5xl mx-auto">
      {/* Content Area */}
      <main className="bg-background/50 relative">
        <div className="p-2 md:p-8">
          {/* Internal Header / Breadcrumbs */}
          <div className="flex items-center gap-2 text-sm text-muted-foreground mb-8">
            <span className="font-medium">Settings</span>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="text-foreground font-semibold capitalize">{activeTab}</span>
          </div>

          <AnimatePresence mode="wait">
            {activeTab === 'general' && (
              <motion.div 
                key="general"
                initial={{ opacity: 0, y: 10 }} 
                animate={{ opacity: 1, y: 0 }} 
                exit={{ opacity: 0, y: -10 }}
                className="space-y-12"
              >
                {/* My Notifications Section */}
                <section>
                  <h2 className="text-xl font-bold tracking-tight mb-6">My Notifications</h2>
                  <div className="space-y-4">
                    <p className="text-xs font-semibold text-muted-foreground/80 mb-4">Notify me when...</p>
                    <div className="grid gap-3">
                      {[
                        { id: 'prod', label: 'Daily productivity update', checked: true },
                        { id: 'event', label: 'New event created', checked: true },
                        { id: 'team', label: 'When added on new team', checked: true }
                      ].map(item => (
                        <div key={item.id} className="flex items-center gap-3">
                          <Checkbox id={item.id} defaultChecked={item.checked} className="rounded-[4px] border-primary/30" />
                          <label htmlFor={item.id} className="text-sm font-medium text-muted-foreground cursor-pointer leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">{item.label}</label>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="grid gap-6 mt-10">
                    <div className="flex items-center justify-between group">
                      <div>
                        <h4 className="text-sm font-bold flex items-center gap-2">Mobile push notifications <Smartphone className="w-3.5 h-3.5 text-muted-foreground/50" /></h4>
                        <p className="text-xs text-muted-foreground mt-0.5">Receive push notification whenever your organisation requires your attentions</p>
                      </div>
                      <Switch checked={true} />
                    </div>
                    
                    <div className="flex items-center justify-between group">
                      <div>
                        <h4 className="text-sm font-bold flex items-center gap-2">Desktop Notification <Laptop className="w-3.5 h-3.5 text-muted-foreground/50" /></h4>
                        <p className="text-xs text-muted-foreground mt-0.5">Receive desktop notification whenever your organisation requires your attentions</p>
                      </div>
                      <Switch checked={true} />
                    </div>

                    <div className="flex items-center justify-between group opacity-60">
                      <div>
                        <h4 className="text-sm font-bold flex items-center gap-2">Email Notification <Mail className="w-3.5 h-3.5 text-muted-foreground/50" /></h4>
                        <p className="text-xs text-muted-foreground mt-0.5">Receive email whenever your organisation requires your attentions</p>
                      </div>
                      <Switch checked={false} />
                    </div>
                  </div>
                </section>

                <div className="h-px bg-border/50" />

                {/* My Settings Section */}
                <section>
                  <h2 className="text-xl font-bold tracking-tight mb-6">My Settings</h2>
                  
                  <div className="grid gap-8">
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="text-sm font-bold">Appearance</h4>
                        <p className="text-xs text-muted-foreground mt-0.5">Customize how you theams looks on your device.</p>
                      </div>
                      <Select value={theme} onValueChange={setTheme}>
                        <SelectTrigger className="w-[140px] h-9 bg-secondary border-0 rounded-lg text-xs font-semibold">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="rounded-xl border-border/50 shadow-xl">
                          <SelectItem value="light" className="text-xs">Light</SelectItem>
                          <SelectItem value="dark" className="text-xs">Dark</SelectItem>
                          <SelectItem value="system" className="text-xs">System</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="text-sm font-bold">Two-factor authentication</h4>
                        <p className="text-xs text-muted-foreground mt-0.5">Keep your account secure by enabling 2FA via SMS or using a temporary one-time passcode (TOTP).</p>
                      </div>
                      <Switch defaultChecked={true} />
                    </div>

                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="text-sm font-bold">Language</h4>
                        <p className="text-xs text-muted-foreground mt-0.5">Customize how you theams looks on your device.</p>
                      </div>
                      <Select defaultValue="pt">
                        <SelectTrigger className="w-[140px] h-9 bg-secondary border-0 rounded-lg text-xs font-semibold">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="rounded-xl border-border/50 shadow-xl">
                          <SelectItem value="pt" className="text-xs">Portuguese (PT)</SelectItem>
                          <SelectItem value="en" className="text-xs">English (US)</SelectItem>
                          <SelectItem value="es" className="text-xs">Spanish (ES)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </section>
              </motion.div>
            )}

            {activeTab === 'profile' && (
              <motion.div key="profile" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-8">
                <section>
                  <h2 className="text-xl font-bold tracking-tight mb-8">My Profile</h2>
                  <div className="flex items-center gap-8 mb-10">
                    <div className="relative group cursor-pointer" onClick={() => fileInputRef.current?.click()}>
                      <Avatar className="w-24 h-24 border-4 border-background shadow-2xl ring-1 ring-border">
                        <AvatarImage src={profile?.avatar_url || ''} />
                        <AvatarFallback className="bg-primary/5 text-primary text-2xl font-bold">
                          {fullName?.charAt(0)?.toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div className="absolute inset-0 flex items-center justify-center bg-black/40 rounded-full opacity-0 group-hover:opacity-100 transition-opacity">
                        <Camera className="w-8 h-8 text-white" />
                      </div>
                      <input type="file" ref={fileInputRef} onChange={handleAvatarUpload} className="hidden" accept="image/*" />
                    </div>
                    <div className="flex-1 space-y-4">
                      <div>
                        <Label className="text-xs font-bold text-muted-foreground/60 uppercase tracking-wider">Full Name</Label>
                        <Input value={fullName} onChange={e => setFullName(e.target.value)} className="mt-1 bg-secondary border-0 h-10 rounded-xl" />
                      </div>
                      <div>
                        <Label className="text-xs font-bold text-muted-foreground/60 uppercase tracking-wider">Email Address</Label>
                        <Input value={user?.email} disabled className="mt-1 bg-secondary/50 border-0 h-10 rounded-xl opacity-60" />
                      </div>
                      <Button onClick={handleSaveProfile} className="h-10 rounded-xl px-6 bg-primary font-bold shadow-lg shadow-primary/20">Save Profile</Button>
                    </div>
                  </div>
                </section>
              </motion.div>
            )}

            {activeTab === 'categories' && (
              <motion.div key="categories" initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} className="space-y-8">
                <header className="flex items-center justify-between mb-8">
                  <div>
                    <h2 className="text-xl font-bold tracking-tight">Category Manager</h2>
                    <p className="text-sm text-muted-foreground mt-1">Organize your transaction classification system.</p>
                  </div>
                  <Button onClick={() => setShowAddCat(true)} className="h-10 rounded-xl px-6 bg-primary font-bold flex items-center gap-2">
                    <Plus className="w-4 h-4" /> New Category
                  </Button>
                </header>

                <div className="grid gap-3">
                  {categories.filter(c => !c.parent_id).map(c => (
                    <div key={c.id} className="bg-secondary/30 rounded-2xl p-4 border border-border/30">
                      <div className="flex items-center justify-between mb-3 group">
                        <div className="flex items-center gap-3">
                          <span className="text-xl w-10 h-10 flex items-center justify-center bg-background rounded-xl shadow-sm">{renderIcon(c.icon)}</span>
                          <div>
                            <p className="text-sm font-bold">{c.name}</p>
                            <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-widest">{c.type}</p>
                          </div>
                        </div>
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          className="opacity-0 group-hover:opacity-100 h-8 w-8 text-destructive"
                          onClick={() => setDeleteCatId(c.id)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                      
                      <div className="pl-12 grid gap-2">
                        {categories.filter(child => child.parent_id === c.id).map(child => (
                          <div key={child.id} className="flex items-center justify-between p-2 rounded-xl bg-background/40 hover:bg-background/80 transition-colors group">
                            <div className="flex items-center gap-3">
                              <span className="text-lg w-6 flex justify-center">{renderIcon(child.icon)}</span>
                              <span className="text-xs font-medium">{child.name}</span>
                            </div>
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              className="opacity-0 group-hover:opacity-100 h-6 w-6 text-destructive"
                              onClick={() => setDeleteCatId(child.id)}
                            >
                              <Trash2 className="w-3 h-3" />
                            </Button>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}

            {/* Other tabs placeholders for fidelity */}
            {['security', 'preferences'].includes(activeTab) && (
              <motion.div key="security" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-8">
                {activeTab === 'security' ? (
                  <section>
                    <h2 className="text-xl font-bold mb-6">Segurança e Senha</h2>
                    <div className="glass-card p-6 rounded-2xl space-y-4">
                      <div className="space-y-2">
                        <Label>Nova Senha</Label>
                        <Input type="password" value={newPassword} onChange={e => setNewPassword(e.target.value)} className="bg-secondary border-0 h-11" />
                      </div>
                      <div className="space-y-2">
                        <Label>Confirmar Senha</Label>
                        <Input type="password" value={confirmNewPassword} onChange={e => setConfirmNewPassword(e.target.value)} className="bg-secondary border-0 h-11" />
                      </div>
                      <Button onClick={handleChangePassword} className="w-full h-11 bg-primary font-bold">Atualizar Senha</Button>
                    </div>
                    
                    <div className="mt-12 p-6 border border-destructive/20 rounded-2xl bg-destructive/5">
                      <h4 className="text-sm font-bold text-destructive mb-2">Excluir Conta</h4>
                      <p className="text-xs mb-4">Esta ação é irreversível. Todos os seus dados serão apagados permanentemente.</p>
                      <Button variant="destructive" onClick={() => setShowDeleteAccount(true)} className="h-10 rounded-xl">Excluir Tudo</Button>
                    </div>
                  </section>
                ) : (
                  <section>
                    <h2 className="text-xl font-bold mb-6">Preferências</h2>
                    <div className="space-y-6">
                      <div className="flex items-center justify-between">
                        <Label>Moeda Base</Label>
                        <Select value={currency} onValueChange={setCurrency}>
                          <SelectTrigger className="w-[120px] bg-secondary border-0"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="BRL">BRL (R$)</SelectItem>
                            <SelectItem value="USD">USD ($)</SelectItem>
                            <SelectItem value="EUR">EUR (€)</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      {/* Add more from previously existing logic */}
                    </div>
                  </section>
                )}
              </motion.div>
            )}

            {activeTab === 'family' && (
              <motion.div key="family" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                <FamilyGroupTab />
              </motion.div>
            )}

            {activeTab === 'backup' && (
              <motion.div key="backup" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                <BackupTab />
              </motion.div>
            )}

          </AnimatePresence>
        </div>
      </main>

      {/* Preservation of Modals */}
      <ResponsiveSheet open={showAddCat} onOpenChange={setShowAddCat} title="Nova Categoria">
        <div className="space-y-4 p-4">
          <div className="flex gap-4">
            <div className="shrink-0 flex flex-col">
              <Label className="text-xs font-bold uppercase mb-1">Ícone</Label>
              <IconPicker value={catIcon} onChange={setCatIcon} className="h-12 w-12 rounded-xl bg-secondary" />
            </div>
            <div className="flex-1"><Label className="text-xs font-bold uppercase mb-1">Nome</Label><Input value={catName} onChange={e => setCatName(e.target.value)} className="bg-secondary border-0 h-12 rounded-xl" /></div>
          </div>
          <div><Label className="text-xs font-bold uppercase mb-1">Tipo</Label>
            <Select value={catType} onValueChange={setCatType}>
              <SelectTrigger className="mt-1 bg-secondary border-0 h-12 rounded-xl"><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="expense">Despesa</SelectItem><SelectItem value="income">Receita</SelectItem></SelectContent>
            </Select>
          </div>
          <Button onClick={handleAddCategory} className="w-full h-12 rounded-xl bg-primary font-bold">Criar Categoria</Button>
        </div>
      </ResponsiveSheet>

      <ConfirmDeleteDialog
        open={!!deleteCatId} onOpenChange={() => setDeleteCatId(null)} onConfirm={handleDeleteCategory}
        title="Excluir Categoria?"
        description={(() => {
          if (!deleteCatId) return 'Isso removerá a categoria de todas as transações associadas.';
          const cat = categories.find(c => c.id === deleteCatId);
          if (!cat) return 'Isso removerá a categoria de todas as transações associadas.';
          const catTxs = allTransactions.filter(t => t.category_id === deleteCatId);
          if (catTxs.length > 0) {
            return `A categoria "${cat.name}" é usada em ${catTxs.length} transações. As transações ficarão sem categoria. Deseja continuar?`;
          }
          return `Deseja excluir a categoria "${cat.name}"? Essa ação não pode ser desfeita.`;
        })()}
      />
    </div>
  );
};

export default SettingsPage;
