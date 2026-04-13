import { lazy, Suspense } from 'react';
import { useAccounts } from '@/hooks/useAccounts';
import { useProfile } from '@/hooks/useProfile';
import { useCategories } from '@/hooks/useCategories';
import { useTransactions } from '@/hooks/useTransactions';
import { useFinance } from '@/contexts/FinanceContext';
import { useIsMobile } from '@/hooks/use-mobile';
import { ConfirmDeleteDialog } from '@/components/ConfirmDeleteDialog';
import { ResponsiveSheet } from '@/components/ui/responsive-sheet';
import { MonthSelector } from '@/components/MonthSelector';
import { AddTransactionSheet } from '@/components/AddTransactionSheet';
import { motion } from 'framer-motion';
import {
  Plus, Wallet, PiggyBank, Building2, TrendingUp, Trash2, Archive, ArchiveRestore, Scale,
  ArrowLeftRight, ArrowDownLeft, MoreHorizontal, ChevronRight, ChevronLeft, CreditCard,
  Eye, EyeOff, Download, ExternalLink, Star, History,
} from 'lucide-react';
import { Carousel, CarouselApi, CarouselContent, CarouselItem } from "@/components/ui/carousel";
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { useState, useMemo } from 'react';
import { useToast } from '@/hooks/use-toast';
import { Skeleton } from '@/components/ui/skeleton';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { EmptyState } from '@/components/EmptyState';

// Lazy load sub-pages for inline rendering
const VaultPageContent = lazy(() => import('@/pages/VaultPage'));
const NetWorthPageContent = lazy(() => import('@/pages/NetWorthPage'));
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell,
} from 'recharts';

const formatCurrency = (v: number) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v);

const formatCompact = (v: number) => {
  if (v >= 1000) return `R$ ${(v / 1000).toFixed(1)}k`;
  return `R$ ${v.toFixed(0)}`;
};

const typeLabels: Record<string, string> = {
  checking: 'Corrente',
  savings: 'Poupança',
  wallet: 'Carteira',
  investment: 'Investimento',
};

const typeIcons: Record<string, typeof Wallet> = {
  checking: Building2,
  savings: PiggyBank,
  wallet: Wallet,
  investment: TrendingUp,
};

// Gradient presets for account cards
const gradientPresets = [
  ['#00FF7F', '#33FF99', '#66FFB3'], // verde
  ['#00CC66', '#33FF99', '#66FFB3'], // verde escuro
  ['#00FF99', '#33FFB3', '#66FFCC'], // verde-água
  ['#3b82f6', '#60a5fa', '#93c5fd'], // blue
  ['#10b981', '#34d399', '#6ee7b7'], // emerald
  ['#f59e0b', '#fbbf24', '#fde68a'], // amber
];

const DONUT_COLORS = ['#00FF7F', '#33FF99', '#66FFB3', '#99FFCC', '#CCFFE6', '#E6FFF2', '#00CC66', '#00DD77'];

const AccountsPage = () => {
  const isMobile = useIsMobile();
  const { currentMonth } = useFinance();
  const { accounts, isLoading, addAccount, updateAccount, deleteAccount, toggleFavorite } = useAccounts();
  const { addTransaction, transactions, allTransactions } = useTransactions(currentMonth);
  const { categories } = useCategories();
  const { profile, updateProfile } = useProfile();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [showAdd, setShowAdd] = useState(false);
  const showValues = !(profile?.hide_values);
  const [showAdjust, setShowAdjust] = useState<string | null>(null);
  const [adjustBalance, setAdjustBalance] = useState('');
  const [name, setName] = useState('');
  const [type, setType] = useState('checking');
  const [balance, setBalance] = useState('');
  const [color, setColor] = useState('#3B82F6');
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [statsTab, setStatsTab] = useState<'income' | 'expense'>('income');
  const [showArchived, setShowArchived] = useState(false);
  // Sub-navigation tab (Contas / Cofre / Patrimônio)
  const [searchParams, setSearchParams] = useSearchParams();
  const subTab = searchParams.get('tab') || 'accounts';
  // Transfer between accounts
  const [showTransfer, setShowTransfer] = useState(false);
  const [transferFrom, setTransferFrom] = useState('');
  const [transferTo, setTransferTo] = useState('');
  const [transferAmount, setTransferAmount] = useState('');
  // Request income shortcut
  const [showRequest, setShowRequest] = useState(false);
  // Carousel API
  const [api, setApi] = useState<CarouselApi>();

  const activeAccounts = accounts.filter(a => !a.archived);
  const archivedAccounts = accounts.filter(a => a.archived);
  const totalBalance = activeAccounts.filter(a => a.include_in_total).reduce((s, a) => s + Number(a.balance), 0);

  // Description dinâmica para deletar conta com transações vinculadas
  const deleteAccountDescription = (() => {
    if (!deleteId) return 'Deseja excluir esta conta? Essa ação não pode ser desfeita.';
    const acc = accounts.find(a => a.id === deleteId);
    if (!acc) return 'Deseja excluir esta conta? Essa ação não pode ser desfeita.';
    const accountTxs = allTransactions.filter(t => t.account_id === deleteId);
    if (accountTxs.length > 0) {
      return `A conta "${acc.name}" possui ${accountTxs.length} transações vinculadas. As transações serão mantidas mas ficarão sem conta vinculada. Deseja continuar?`;
    }
    return `Deseja excluir a conta "${acc.name}"? Essa ação não pode ser desfeita.`;
  })();

  // Chart data: group transactions by day
  const chartData = useMemo(() => {
    const m = currentMonth.getMonth();
    const y = currentMonth.getFullYear();
    const daysInMonth = new Date(y, m + 1, 0).getDate();
    const days: { day: string; income: number; expense: number }[] = [];

    for (let d = 1; d <= daysInMonth; d++) {
      const dayStr = `${d}`;
      const dateStr = `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const dayTxs = (transactions || []).filter((t: any) => t.date === dateStr);
      const income = dayTxs.filter((t: any) => t.type === 'income').reduce((s: number, t: any) => s + Number(t.amount), 0);
      const expense = dayTxs.filter((t: any) => t.type === 'expense').reduce((s: number, t: any) => s + Number(t.amount), 0);
      days.push({ day: dayStr, income, expense });
    }
    return days;
  }, [transactions, currentMonth]);

  // Statistics: category breakdown
  const statsData = useMemo(() => {
    const filtered = (transactions || []).filter((t: any) => t.type === statsTab);
    const total = filtered.reduce((s: number, t: any) => s + Number(t.amount), 0);
    const byCat: Record<string, { name: string; icon: string; color: string; amount: number }> = {};
    filtered.forEach((t: any) => {
      const catId = t.category_id || 'other';
      const cat = t.category || categories.find(c => c.id === catId);
      const key = catId;
      if (!byCat[key]) {
        byCat[key] = {
          name: cat?.name || 'Outros',
          icon: cat?.icon || '📦',
          color: cat?.color || '#94a3b8',
          amount: 0,
        };
      }
      byCat[key].amount += Number(t.amount);
    });
    const items = Object.values(byCat).sort((a, b) => b.amount - a.amount);
    return { total, items };
  }, [transactions, categories, statsTab]);

  // Recent transactions (last 6)
  const recentTxs = useMemo(() => {
    return (transactions || []).slice(0, 6);
  }, [transactions]);

  const handleAdd = async () => {
    if (!name.trim()) return;
    try {
      await addAccount.mutateAsync({ name, type, balance: parseFloat(balance) || 0, color });
      setShowAdd(false); setName(''); setBalance('');
      toast({ title: 'Conta criada!' });
    } catch (e: any) {
      toast({ title: 'Erro', description: e.message, variant: 'destructive' });
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await deleteAccount.mutateAsync(deleteId);
      toast({ title: 'Conta removida' });
    } catch (e: any) {
      toast({ title: 'Erro', description: e.message, variant: 'destructive' });
    }
    setDeleteId(null);
  };

  const handleToggleArchive = async (id: string, archived: boolean) => {
    try {
      await updateAccount.mutateAsync({ id, archived: !archived });
      const acc = accounts.find(a => a.id === id);
      toast({
        title: !archived ? 'Conta arquivada' : 'Conta restaurada',
        description: acc ? `"${acc.name}" foi ${!archived ? 'arquivada' : 'restaurada'} com sucesso.` : undefined,
      });
    } catch (e: any) {
      toast({ title: 'Erro', description: e.message, variant: 'destructive' });
    }
  };

  const handleAdjustBalance = async () => {
    if (!showAdjust || !adjustBalance) return;
    const acc = accounts.find(a => a.id === showAdjust);
    if (!acc) return;
    const realBalance = parseFloat(adjustBalance);
    const diff = realBalance - Number(acc.balance);
    if (diff === 0) { toast({ title: 'Saldo já está correto' }); return; }
    try {
      await addTransaction.mutateAsync({
        type: diff > 0 ? 'income' : 'expense',
        description: 'Ajuste de saldo',
        amount: Math.abs(diff),
        date: new Date().toISOString().split('T')[0],
        account_id: showAdjust,
        card_id: null, category_id: null, paid: true, is_recurring: false,
        notes: `Ajuste automático: saldo de ${formatCurrency(Number(acc.balance))} para ${formatCurrency(realBalance)}`,
        tags: ['ajuste'],
      });
      toast({ title: 'Saldo ajustado!', description: `Diferença de ${formatCurrency(Math.abs(diff))} registrada.` });
      setShowAdjust(null); setAdjustBalance('');
    } catch (e: any) {
      toast({ title: 'Erro', description: e.message, variant: 'destructive' });
    }
  };

  const getMethodLabel = (tx: any) => {
    if (tx.card_id) {
      return `Cartão`;
    }
    if (tx.account_id) {
      const acc = accounts.find(a => a.id === tx.account_id);
      return acc?.name || 'Conta';
    }
    return '—';
  };

  // Transfer between accounts handler
  const handleTransfer = async () => {
    if (!transferFrom || !transferTo || !transferAmount || transferFrom === transferTo) return;
    const amount = parseFloat(transferAmount);
    if (isNaN(amount) || amount <= 0) return;
    const fromAcc = accounts.find(a => a.id === transferFrom);
    const toAcc = accounts.find(a => a.id === transferTo);
    if (!fromAcc || !toAcc) return;
    try {
      const today = new Date().toISOString().split('T')[0];
      // Debit from origin
      await addTransaction.mutateAsync({
        type: 'expense',
        description: `Transferência para ${toAcc.name}`,
        amount,
        date: today,
        account_id: transferFrom,
        card_id: null, category_id: null, paid: true, is_recurring: false,
        notes: `Transferência entre contas`,
        tags: ['transferência'],
      });
      // Credit to destination
      await addTransaction.mutateAsync({
        type: 'income',
        description: `Transferência de ${fromAcc.name}`,
        amount,
        date: today,
        account_id: transferTo,
        card_id: null, category_id: null, paid: true, is_recurring: false,
        notes: `Transferência entre contas`,
        tags: ['transferência'],
      });
      toast({
        title: 'Transferência realizada!',
        description: `${formatCurrency(amount)} de ${fromAcc.name} para ${toAcc.name}`,
      });
      setShowTransfer(false);
      setTransferFrom(''); setTransferTo(''); setTransferAmount('');
    } catch (e: any) {
      toast({ title: 'Erro na transferência', description: e.message, variant: 'destructive' });
    }
  };

  // Toggle hide values
  const handleToggleHideValues = async () => {
    try {
      await updateProfile.mutateAsync({ hide_values: !profile?.hide_values });
      toast({ title: profile?.hide_values ? 'Valores visíveis' : 'Valores ocultos' });
    } catch (e: any) {
      toast({ title: 'Erro', description: e.message, variant: 'destructive' });
    }
  };

  // Toggle account include_in_total
  const handleToggleIncludeInTotal = async (id: string, current: boolean) => {
    try {
      await updateAccount.mutateAsync({ id, include_in_total: !current });
    } catch (e: any) {
      toast({ title: 'Erro', description: e.message, variant: 'destructive' });
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background pb-24">
        <div className="px-5 pt-12 space-y-4">
          <Skeleton className="h-8 w-40" />
          <Skeleton className="h-24 w-full rounded-2xl" />
          <Skeleton className="h-20 w-full rounded-2xl" />
          <Skeleton className="h-20 w-full rounded-2xl" />
        </div>
      </div>
    );
  }

  // ==================== DESKTOP VIEW ====================
  if (!isMobile) {
    return (
      <div className="p-6 lg:p-8 max-w-[1400px] mx-auto">
        {/* Page Header */}
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight">Carteira</h1>
            <p className="text-sm text-muted-foreground mt-0.5">Visão geral dos seus saldos, cofre e patrimônio</p>
          </div>
          <Button onClick={() => setShowAdd(true)} className="gradient-primary text-primary-foreground rounded-xl gap-2">
            <Plus className="w-4 h-4" /> Nova conta
          </Button>
        </div>

        {/* Sub-navigation tabs */}
        <div className="flex gap-1 mb-6 bg-secondary/50 rounded-xl p-1 w-fit">
          <button
            onClick={() => setSearchParams({})}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              subTab === 'accounts' ? 'font-semibold bg-background shadow-sm text-foreground' : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            Contas
          </button>
          <button
            onClick={() => setSearchParams({ tab: 'vault' })}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              subTab === 'vault' ? 'font-semibold bg-background shadow-sm text-foreground' : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            Cofre & Garantias
          </button>
          <button
            onClick={() => setSearchParams({ tab: 'patrimonio' })}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              subTab === 'patrimonio' ? 'font-semibold bg-background shadow-sm text-foreground' : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            Patrimônio
          </button>
        </div>

        {/* Sub-tab content: Cofre & Garantias */}
        {subTab === 'vault' && (
          <Suspense fallback={<div className="space-y-4"><Skeleton className="h-40 rounded-2xl" /><Skeleton className="h-40 rounded-2xl" /></div>}>
            <VaultPageContent />
          </Suspense>
        )}

        {/* Sub-tab content: Patrimônio */}
        {subTab === 'patrimonio' && (
          <Suspense fallback={<div className="space-y-4"><Skeleton className="h-40 rounded-2xl" /><Skeleton className="h-40 rounded-2xl" /></div>}>
            <NetWorthPageContent />
          </Suspense>
        )}

        {/* Sub-tab content: Contas (original content) */}
        {subTab === 'accounts' && (<>
        {/* Top Row: Total Balance + Account Cards */}
        <div className="grid grid-cols-12 gap-6 mb-6">
          {/* Total Balance Card */}
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            className="col-span-12 lg:col-span-6 bg-card rounded-2xl border p-6"
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-base">Saldo total</h2>
              <Popover>
                <PopoverTrigger asChild>
                  <button className="text-xs text-muted-foreground border rounded-lg px-3 py-1.5 hover:bg-secondary transition-colors">
                    Todas as contas ▾
                  </button>
                </PopoverTrigger>
                <PopoverContent className="w-60 p-2" align="end">
                  <p className="text-xs font-semibold text-muted-foreground px-2 py-1.5">Incluir no total</p>
                  {activeAccounts.map(acc => (
                    <button
                      key={acc.id}
                      onClick={() => handleToggleIncludeInTotal(acc.id, acc.include_in_total)}
                      className="w-full flex items-center justify-between px-2 py-2 rounded-lg hover:bg-muted/50 transition-colors text-sm"
                    >
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-sm border flex items-center justify-center" style={{ borderColor: acc.color || '#94a3b8', backgroundColor: acc.include_in_total ? (acc.color || '#94a3b8') : 'transparent' }}>
                          {acc.include_in_total && <span className="text-white text-[8px]">✓</span>}
                        </div>
                        <span>{acc.name}</span>
                      </div>
                      <span className="text-xs text-muted-foreground">{formatCurrency(Number(acc.balance))}</span>
                    </button>
                  ))}
                </PopoverContent>
              </Popover>
            </div>

            <div className="mb-1">
              <span className="text-3xl font-display font-bold tracking-tight">
                {showValues ? formatCurrency(totalBalance).split(',')[0] : '••••••'}
              </span>
              {showValues && (
                <span className="text-3xl font-display font-bold text-muted-foreground/50">
                  ,{formatCurrency(totalBalance).split(',')[1]}
                </span>
              )}
            </div>
            <p className="text-xs text-muted-foreground mb-6">
              Seu capital é composto por {activeAccounts.length} fonte{activeAccounts.length !== 1 ? 's' : ''}
            </p>

            <div className="flex items-center gap-2">
              <Button onClick={() => setShowTransfer(true)} variant="outline" size="sm" className="rounded-xl text-xs gap-1.5 border-primary/20 text-primary hover:bg-primary/5">
                <ArrowLeftRight className="w-3.5 h-3.5" /> Transferir
              </Button>
              <Button onClick={() => setShowRequest(true)} variant="outline" size="sm" className="rounded-xl text-xs gap-1.5 border-primary/20 text-primary hover:bg-primary/5">
                <ArrowDownLeft className="w-3.5 h-3.5" /> Receber
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="icon" className="rounded-xl h-8 w-8 border-border">
                    <MoreHorizontal className="w-4 h-4 text-muted-foreground" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                  <DropdownMenuItem onClick={handleToggleHideValues} className="gap-2 text-xs">
                    {showValues ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    {showValues ? 'Ocultar valores' : 'Mostrar valores'}
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => navigate('/transactions')} className="gap-2 text-xs">
                    <ExternalLink className="w-3.5 h-3.5" /> Ver transações
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => toast({ title: 'Em breve', description: 'Funcionalidade de exportação será adicionada.' })} className="gap-2 text-xs">
                    <Download className="w-3.5 h-3.5" /> Exportar relatório
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </motion.div>

          {/* Your Accounts — Gradient Cards */}
          <div className="col-span-12 lg:col-span-6">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h2 className="font-semibold text-base">Suas contas</h2>
                <p className="text-xs text-muted-foreground">{activeAccounts.length} itens</p>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="icon"
                  className="h-8 w-8 rounded-full bg-background/50 backdrop-blur-sm border-border"
                  onClick={() => api?.scrollPrev()}
                  disabled={!api?.canScrollPrev()}
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  className="h-8 w-8 rounded-full bg-background/50 backdrop-blur-sm border-border"
                  onClick={() => api?.scrollNext()}
                  disabled={!api?.canScrollNext()}
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>

            <Carousel
              setApi={setApi}
              opts={{
                align: "start",
                loop: false,
              }}
              className="w-full"
            >
              <CarouselContent className="-ml-4">
                {activeAccounts.map((acc, i) => {
                  const gradient = gradientPresets[i % gradientPresets.length];
                  const Icon = typeIcons[acc.type] || Wallet;
                  return (
                    <CarouselItem key={acc.id} className="pl-4 basis-1/2 xl:basis-1/3">
                      <motion.div
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: i * 0.1 }}
                        className="relative h-[140px] rounded-2xl p-4 text-white flex flex-col justify-between overflow-hidden cursor-pointer group"
                        style={{
                          background: `linear-gradient(135deg, ${acc.color || gradient[0]}, ${acc.color ? acc.color + 'cc' : gradient[1]}, ${acc.color ? acc.color + '99' : gradient[2]})`,
                        }}
                      >
                        {/* Decorative circles */}
                        <div className="absolute -top-6 -right-6 w-24 h-24 rounded-full bg-white/10" />
                        <div className="absolute -bottom-4 -left-4 w-16 h-16 rounded-full bg-white/5" />

                        <div className="relative z-10">
                          <p className="text-xl font-bold tracking-tight">
                            {showValues ? formatCurrency(Number(acc.balance)) : '••••••'}
                          </p>
                        </div>

                        <div className="relative z-10 flex items-end justify-between">
                          <div>
                            <p className="text-[10px] text-white/60 uppercase tracking-wider">{typeLabels[acc.type] || acc.type}</p>
                            <p className="text-xs font-medium text-white/90">{acc.name}</p>
                          </div>
                          <Icon className="w-6 h-6 text-white/40" />
                        </div>

                        {/* Hover overlay with action buttons */}
                        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors rounded-2xl flex items-center justify-center gap-2 opacity-0 group-hover:opacity-100">
                          <button
                            onClick={(e) => { e.stopPropagation(); toggleFavorite.mutateAsync({ id: acc.id, is_favorite: !(acc as any).is_favorite }); }}
                            className="p-2 rounded-xl bg-white/20 backdrop-blur-sm hover:bg-white/30 transition-colors"
                            aria-label={`${(acc as any).is_favorite ? 'Desfavoritar' : 'Favoritar'} conta`}
                            title={(acc as any).is_favorite ? 'Desfavoritar' : 'Favoritar'}
                          >
                            <Star className={`w-4 h-4 ${(acc as any).is_favorite ? 'text-yellow-300 fill-yellow-300' : 'text-white'}`} />
                          </button>
                          <button
                            onClick={(e) => { e.stopPropagation(); setShowAdjust(acc.id); setAdjustBalance(String(acc.balance)); }}
                            className="p-2 rounded-xl bg-white/20 backdrop-blur-sm hover:bg-white/30 transition-colors"
                            title="Ajustar saldo"
                          >
                            <Scale className="w-4 h-4 text-white" />
                          </button>
                          <button
                            onClick={(e) => { e.stopPropagation(); handleToggleArchive(acc.id, acc.archived); }}
                            className="p-2 rounded-xl bg-white/20 backdrop-blur-sm hover:bg-white/30 transition-colors"
                            title="Arquivar"
                          >
                            <Archive className="w-4 h-4 text-white" />
                          </button>
                          <button
                            onClick={(e) => { e.stopPropagation(); setDeleteId(acc.id); }}
                            className="p-2 rounded-xl bg-white/20 backdrop-blur-sm hover:bg-red-500/40 transition-colors"
                            title="Excluir"
                          >
                            <Trash2 className="w-4 h-4 text-white" />
                          </button>
                        </div>
                      </motion.div>
                    </CarouselItem>
                  );
                })}

                {/* Add card placeholder */}
                <CarouselItem className="pl-4 basis-1/2 xl:basis-1/3">
                  <motion.button
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.3 }}
                    onClick={() => setShowAdd(true)}
                    className="w-full h-[140px] rounded-2xl border-2 border-dashed border-border flex flex-col items-center justify-center gap-2 text-muted-foreground hover:border-primary/40 hover:text-primary transition-colors"
                  >
                    <Plus className="w-6 h-6" />
                    <span className="text-xs font-medium">Add account</span>
                  </motion.button>
                </CarouselItem>
              </CarouselContent>
            </Carousel>
          </div>
        </div>

        {/* Middle Row: Chart + Statistics */}
        <div className="grid grid-cols-12 gap-6 mb-6">
          {/* Transactions Overview Chart */}
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="col-span-7 bg-card rounded-2xl border p-6"
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-base">Transactions overview</h3>
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-3 text-xs">
                  <span className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-primary" />
                    Income
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-primary/30" />
                    Expenses
                  </span>
                </div>
                <div className="scale-75 origin-right">
                  <MonthSelector />
                </div>
              </div>
            </div>

            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={chartData} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="incomeGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="expenseGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.1} />
                    <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                <XAxis
                  dataKey="day"
                  tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
                  axisLine={false}
                  tickLine={false}
                  interval="preserveStartEnd"
                />
                <YAxis
                  tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => formatCompact(v)}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'hsl(var(--card))',
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '12px',
                    fontSize: '12px',
                  }}
                  formatter={(value: number) => formatCurrency(value)}
                  labelFormatter={(label) => `Dia ${label}`}
                />
                <Area
                  type="monotone"
                  dataKey="income"
                  stroke="hsl(var(--primary))"
                  strokeWidth={2}
                  fill="url(#incomeGrad)"
                  name="Receitas"
                />
                <Area
                  type="monotone"
                  dataKey="expense"
                  stroke="hsl(var(--primary))"
                  strokeWidth={1.5}
                  strokeOpacity={0.4}
                  fill="url(#expenseGrad)"
                  name="Despesas"
                />
              </AreaChart>
            </ResponsiveContainer>
          </motion.div>

          {/* Statistics - Donut Chart */}
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="col-span-5 bg-card rounded-2xl border p-6"
          >
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-semibold text-base">Estatísticas</h3>
              <div className="flex items-center gap-3 text-xs">
                <span className="text-muted-foreground">
                  {currentMonth.toLocaleDateString('pt-BR', { month: 'short', year: 'numeric' })}
                </span>
                <button onClick={() => navigate('/stats')} className="text-primary text-xs font-medium flex items-center gap-0.5 hover:underline">
                  Detalhes <ChevronRight className="w-3 h-3" />
                </button>
              </div>
            </div>

            {/* Tabs */}
            <div className="flex gap-4 mb-4">
              <button
                onClick={() => setStatsTab('income')}
                className={`text-xs font-medium pb-1 border-b-2 transition-colors ${statsTab === 'income' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'
                  }`}
              >
                Receitas
              </button>
              <button
                onClick={() => setStatsTab('expense')}
                className={`text-xs font-medium pb-1 border-b-2 transition-colors ${statsTab === 'expense' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'
                  }`}
              >
                Despesas
              </button>
            </div>

            {/* Donut */}
            <div className="flex items-center gap-4">
              <div className="relative w-[150px] h-[150px] flex-shrink-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={statsData.items.length > 0 ? statsData.items : [{ name: 'Sem dados', amount: 1 }]}
                      cx="50%"
                      cy="50%"
                      innerRadius={45}
                      outerRadius={70}
                      dataKey="amount"
                      stroke="none"
                      paddingAngle={2}
                    >
                      {(statsData.items.length > 0 ? statsData.items : [{ name: 'Sem dados', amount: 1, color: '#e5e7eb' }]).map((entry, idx) => (
                        <Cell key={idx} fill={entry.color || DONUT_COLORS[idx % DONUT_COLORS.length]} />
                      ))}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
                {/* Center label */}
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <p className="text-[10px] text-muted-foreground">
                    Total {statsTab === 'income' ? 'receitas' : 'despesas'}
                  </p>
                  <p className="text-lg font-bold font-display">
                    {showValues ? formatCurrency(statsData.total).split(',')[0] : '••••••'}
                  </p>
                  {showValues && (
                    <span className="text-xs text-muted-foreground">
                      ,{formatCurrency(statsData.total).split(',')[1]}
                    </span>
                  )}
                </div>
              </div>

              {/* Legend — sem scroll */}
              <div className="flex-1 space-y-1.5">
                {statsData.items.map((item, idx) => {
                  const pct = statsData.total > 0 ? ((item.amount / statsData.total) * 100).toFixed(0) : 0;
                  return (
                    <div key={idx} className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-2 h-2 rounded-full flex-shrink-0"
                          style={{ backgroundColor: item.color || DONUT_COLORS[idx % DONUT_COLORS.length] }}
                        />
                        <span className="truncate text-muted-foreground">{item.icon} {item.name}</span>
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0 ml-2">
                        <span className="text-muted-foreground">{pct}%</span>
                        <span className="font-medium">{showValues ? formatCurrency(item.amount) : '••••'}</span>
                      </div>
                    </div>
                  );
                })}
                {statsData.items.length === 0 && (
                  <div className="py-4">
                    <EmptyState
                      icon={TrendingUp}
                      title="Sem dados"
                      description="Não há movimentanças nesta categoria para exibir estatísticas."
                    />
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        </div>

        {/* Bottom Row: Recent Transactions */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-card rounded-2xl border p-6"
        >
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-base">Transações Recentes</h3>
            <button
              onClick={() => navigate('/transactions')}
              className="text-xs text-primary font-medium flex items-center gap-1 hover:underline"
            >
              Ver todas <ChevronRight className="w-3 h-3" />
            </button>
          </div>

          {recentTxs.length > 0 ? (
            <table className="w-full text-sm">
              <thead>
                <tr className="text-[11px] uppercase tracking-wider text-muted-foreground">
                  <th className="text-left pb-3 font-medium">Data</th>
                  <th className="text-right pb-3 font-medium">Valor</th>
                  <th className="text-left pb-3 pl-6 font-medium">Descrição</th>
                  <th className="text-left pb-3 font-medium">Método</th>
                  <th className="text-left pb-3 font-medium">Categoria</th>
                </tr>
              </thead>
              <tbody>
                {recentTxs.map((tx: any, i: number) => (
                  <motion.tr
                    key={tx.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.25 + i * 0.03 }}
                    className="border-t border-border/50 hover:bg-muted/20 transition-colors"
                  >
                    <td className="py-3 text-xs text-muted-foreground whitespace-nowrap">
                      {new Date(tx.date + 'T12:00:00').toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })}
                    </td>
                    <td className={`py-3 text-right font-semibold ${tx.type === 'income' ? 'text-income' : 'text-expense'}`}>
                      {tx.type === 'income' ? '+' : '-'}{showValues ? formatCurrency(Number(tx.amount)) : '••••'}
                    </td>
                    <td className="py-3 pl-6">
                      <div className="flex items-center gap-2">
                        <span className="text-base">{tx.category?.icon || '📦'}</span>
                        <span className="font-medium">{tx.description}</span>
                      </div>
                    </td>
                    <td className="py-3 text-xs text-muted-foreground">{getMethodLabel(tx)}</td>
                    <td className="py-3 text-xs text-muted-foreground">{tx.category?.name || '—'}</td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          ) : (
            <EmptyState
              icon={History}
              title="Sem histórico"
              description="Suas transações recentes aparecerão aqui assim que você começar a usar o app."
              actionLabel="Novo lançamento"
              onAction={() => setShowRequest(true)}
            />
          )}
        </motion.div>

        {/* Archived accounts section */}
        {archivedAccounts.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="mt-6 bg-card rounded-2xl border p-5"
          >
            <button
              onClick={() => setShowArchived(!showArchived)}
              className="w-full flex items-center justify-between group"
            >
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-muted">
                  <Archive className="w-4 h-4 text-muted-foreground" />
                </div>
                <div className="text-left">
                  <h3 className="font-semibold text-sm">Archived accounts</h3>
                  <p className="text-xs text-muted-foreground">{archivedAccounts.length} account{archivedAccounts.length !== 1 ? 's' : ''} archived</p>
                </div>
              </div>
              <ChevronRight className={`w-4 h-4 text-muted-foreground transition-transform duration-200 ${showArchived ? 'rotate-90' : ''}`} />
            </button>

            {showArchived && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                className="mt-4 space-y-2"
              >
                {archivedAccounts.map((acc) => {
                  const Icon = typeIcons[acc.type] || Wallet;
                  return (
                    <div key={acc.id} className="flex items-center justify-between p-3 rounded-xl bg-muted/30 hover:bg-muted/50 transition-colors">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-lg flex items-center justify-center" style={{ backgroundColor: acc.color || '#94a3b8' }}>
                          <Icon className="w-4 h-4 text-white" />
                        </div>
                        <div>
                          <p className="text-sm font-medium">{acc.name}</p>
                          <p className="text-xs text-muted-foreground">{typeLabels[acc.type] || acc.type}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        <span className="text-sm font-semibold">
                          {showValues ? formatCurrency(Number(acc.balance)) : '••••••'}
                        </span>
                        <div className="flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 px-3 text-xs rounded-lg text-primary hover:bg-primary/10"
                            onClick={() => handleToggleArchive(acc.id, acc.archived)}
                          >
                            <ArchiveRestore className="w-3.5 h-3.5 mr-1" />
                            Restore
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 px-3 text-xs rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30"
                            onClick={() => setDeleteId(acc.id)}
                          >
                            <Trash2 className="w-3.5 h-3.5 mr-1" />
                            Delete
                          </Button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </motion.div>
            )}
          </motion.div>
        )}

        {/* Empty state */}
        {accounts.length === 0 && (
          <div className="text-center py-16 text-muted-foreground">
            <Wallet className="w-14 h-14 mx-auto mb-4 opacity-20" />
            <p className="text-base font-medium">No accounts yet</p>
            <p className="text-sm mt-1">Add your first account to get started</p>
            <Button onClick={() => setShowAdd(true)} className="mt-4 gradient-primary text-primary-foreground rounded-xl gap-2">
              <Plus className="w-4 h-4" /> Add account
            </Button>
          </div>
        )}

        {/* Close accounts sub-tab */}
        </>)}

        {/* Sheets & Dialogs */}
        <ResponsiveSheet open={showAdd} onOpenChange={setShowAdd} title="Nova Conta">
          <div className="space-y-4">
            <div>
              <Label className="text-xs text-muted-foreground">Nome</Label>
              <Input value={name} onChange={e => setName(e.target.value)} placeholder="Ex: Nubank" className="mt-1 bg-secondary border-0 h-12 rounded-xl" />
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">Tipo</Label>
              <Select value={type} onValueChange={setType}>
                <SelectTrigger className="mt-1 bg-secondary border-0 h-12 rounded-xl"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="checking">Conta Corrente</SelectItem>
                  <SelectItem value="savings">Poupança</SelectItem>
                  <SelectItem value="wallet">Carteira</SelectItem>
                  <SelectItem value="investment">Investimento</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">Saldo Inicial (R$)</Label>
              <Input type="number" value={balance} onChange={e => setBalance(e.target.value)} placeholder="0,00" className="mt-1 bg-secondary border-0 h-12 rounded-xl" />
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">Cor</Label>
              <Input type="color" value={color} onChange={e => setColor(e.target.value)} className="mt-1 h-12 rounded-xl w-20" />
            </div>
            <Button onClick={handleAdd} disabled={addAccount.isPending} className="w-full h-12 rounded-xl gradient-primary text-primary-foreground font-semibold">
              {addAccount.isPending ? 'Salvando...' : 'Criar Conta'}
            </Button>
          </div>
        </ResponsiveSheet>

        <ResponsiveSheet open={!!showAdjust} onOpenChange={() => { setShowAdjust(null); setAdjustBalance(''); }} title="Ajustar Saldo" maxHeight="max-h-[60vh]">
          {showAdjust && (() => {
            const acc = accounts.find(a => a.id === showAdjust);
            if (!acc) return null;
            const diff = adjustBalance ? parseFloat(adjustBalance) - Number(acc.balance) : 0;
            return (
              <div className="space-y-4">
                <div className="glass-card rounded-xl p-3 text-center">
                  <p className="text-xs text-muted-foreground">Saldo atual de {acc.name}</p>
                  <p className="text-lg font-bold text-balance">{formatCurrency(Number(acc.balance))}</p>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Saldo real no banco (R$)</Label>
                  <Input type="number" value={adjustBalance} onChange={e => setAdjustBalance(e.target.value)} className="mt-1 bg-secondary border-0 h-12 rounded-xl" />
                </div>
                {diff !== 0 && adjustBalance && (
                  <div className={`text-sm text-center p-2 rounded-xl ${diff > 0 ? 'bg-income/10 text-income' : 'bg-expense/10 text-expense'}`}>
                    Diferença: {diff > 0 ? '+' : ''}{formatCurrency(diff)}
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Será criado um lançamento de {diff > 0 ? 'receita' : 'despesa'} automático
                    </p>
                  </div>
                )}
                <Button onClick={handleAdjustBalance} disabled={!adjustBalance || parseFloat(adjustBalance) === Number(acc?.balance)} className="w-full h-12 rounded-xl gradient-primary text-primary-foreground font-semibold">
                  Confirmar Ajuste
                </Button>
              </div>
            );
          })()}
        </ResponsiveSheet>

        {/* Transfer Sheet */}
        <ResponsiveSheet
          open={showTransfer}
          onOpenChange={(v) => { setShowTransfer(v); if (!v) { setTransferFrom(''); setTransferTo(''); setTransferAmount(''); } }}
          title="Transferência entre contas"
        >
          <div className="space-y-4">
            <div>
              <Label className="text-xs text-muted-foreground">Conta de origem</Label>
              <Select value={transferFrom} onValueChange={setTransferFrom}>
                <SelectTrigger className="mt-1 bg-secondary border-0 h-12 rounded-xl"><SelectValue placeholder="Selecione..." /></SelectTrigger>
                <SelectContent>
                  {activeAccounts.map(acc => (
                    <SelectItem key={acc.id} value={acc.id} disabled={acc.id === transferTo}>
                      {acc.name} — {formatCurrency(Number(acc.balance))}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">Conta de destino</Label>
              <Select value={transferTo} onValueChange={setTransferTo}>
                <SelectTrigger className="mt-1 bg-secondary border-0 h-12 rounded-xl"><SelectValue placeholder="Selecione..." /></SelectTrigger>
                <SelectContent>
                  {activeAccounts.map(acc => (
                    <SelectItem key={acc.id} value={acc.id} disabled={acc.id === transferFrom}>
                      {acc.name} — {formatCurrency(Number(acc.balance))}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">Valor (R$)</Label>
              <Input
                type="number"
                value={transferAmount}
                onChange={e => setTransferAmount(e.target.value)}
                placeholder="0,00"
                className="mt-1 bg-secondary border-0 h-12 rounded-xl"
              />
            </div>
            {transferFrom && transferTo && transferAmount && parseFloat(transferAmount) > 0 && (
              <div className="bg-muted/50 rounded-xl p-3 text-sm space-y-1">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">De:</span>
                  <span className="font-medium">{accounts.find(a => a.id === transferFrom)?.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Para:</span>
                  <span className="font-medium">{accounts.find(a => a.id === transferTo)?.name}</span>
                </div>
                <div className="flex justify-between border-t border-border/50 pt-1 mt-1">
                  <span className="text-muted-foreground">Valor:</span>
                  <span className="font-bold text-primary">{formatCurrency(parseFloat(transferAmount))}</span>
                </div>
              </div>
            )}
            <Button
              onClick={handleTransfer}
              disabled={!transferFrom || !transferTo || !transferAmount || transferFrom === transferTo || parseFloat(transferAmount) <= 0}
              className="w-full h-12 rounded-xl gradient-primary text-primary-foreground font-semibold"
            >
              Confirmar Transferência
            </Button>
          </div>
        </ResponsiveSheet>

        {/* Request (Add income) */}
        <AddTransactionSheet open={showRequest} onOpenChange={setShowRequest} />

        <ConfirmDeleteDialog
          open={!!deleteId}
          onOpenChange={() => setDeleteId(null)}
          onConfirm={handleDelete}
          title="Excluir conta"
          description={deleteAccountDescription}
          isPending={deleteAccount.isPending}
        />
      </div>
    );
  }

  // ==================== MOBILE VIEW (preserved) ====================
  return (
    <div className="min-h-screen bg-background pb-24">
      <div className="px-5 pt-8 md:pt-0">
        <div className="flex items-center justify-between mb-6">
          <h1 className="font-display text-2xl font-bold">Contas</h1>
          <Button onClick={() => setShowAdd(true)} size="sm" className="gradient-primary text-primary-foreground rounded-xl">
            <Plus className="w-4 h-4 mr-1" /> Nova Conta
          </Button>
        </div>

        {/* Total */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="glass-card rounded-2xl p-5 mb-6">
          <p className="text-sm text-muted-foreground">Saldo total</p>
          <p className={`text-3xl font-display font-bold text-balance mt-1 ${totalBalance >= 0 ? 'text-income' : 'text-expense'}`}>
            {showValues ? formatCurrency(totalBalance) : '••••••'}
          </p>
        </motion.div>

        {/* Account list */}
        <div className="space-y-3">
          {activeAccounts.map((acc, i) => {
            const Icon = typeIcons[acc.type] || Wallet;
            return (
              <motion.div
                key={acc.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.05 }}
                className="glass-card rounded-2xl p-4 flex items-center justify-between"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ backgroundColor: acc.color + '20' }}>
                    <Icon className="w-5 h-5" style={{ color: acc.color }} />
                  </div>
                  <div>
                    <p className="font-medium text-sm">{acc.name}</p>
                    <p className="text-xs text-muted-foreground">{typeLabels[acc.type] || acc.type}</p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <p className={`font-semibold text-balance ${Number(acc.balance) >= 0 ? 'text-income' : 'text-expense'}`}>
                    {showValues ? formatCurrency(Number(acc.balance)) : '••••••'}
                  </p>
                  <button onClick={() => { setShowAdjust(acc.id); setAdjustBalance(String(acc.balance)); }} className="p-1.5 rounded-lg hover:bg-secondary" title="Ajustar saldo">
                    <Scale className="w-3.5 h-3.5 text-muted-foreground" />
                  </button>
                  <button onClick={() => handleToggleArchive(acc.id, acc.archived)} className="p-1.5 rounded-lg hover:bg-secondary">
                    <Archive className="w-3.5 h-3.5 text-muted-foreground" />
                  </button>
                  <button onClick={() => setDeleteId(acc.id)} className="p-1.5 rounded-lg hover:bg-destructive/10">
                    <Trash2 className="w-3.5 h-3.5 text-destructive" />
                  </button>
                </div>
              </motion.div>
            );
          })}
        </div>

        {/* Archived */}
        {accounts.filter(a => a.archived).length > 0 && (
          <div className="mt-6">
            <h3 className="font-display font-semibold text-sm mb-3 text-muted-foreground">Arquivadas</h3>
            <div className="space-y-2">
              {accounts.filter(a => a.archived).map(acc => (
                <div key={acc.id} className="glass-card rounded-2xl p-4 flex items-center justify-between opacity-60">
                  <p className="text-sm">{acc.name}</p>
                  <div className="flex items-center gap-2">
                    <p className="text-sm text-balance">{showValues ? formatCurrency(Number(acc.balance)) : '••••••'}</p>
                    <button onClick={() => handleToggleArchive(acc.id, acc.archived)} className="text-xs text-primary">Restaurar</button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {accounts.length === 0 && (
          <div className="text-center py-12 text-muted-foreground">
            <Wallet className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p className="text-sm">Nenhuma conta cadastrada</p>
            <p className="text-xs mt-1">Adicione sua primeira conta para começar</p>
          </div>
        )}
      </div>

      {/* Sheets */}
      <ResponsiveSheet open={showAdd} onOpenChange={setShowAdd} title="Nova Conta">
        <div className="space-y-4">
          <div>
            <Label className="text-xs text-muted-foreground">Nome</Label>
            <Input value={name} onChange={e => setName(e.target.value)} placeholder="Ex: Nubank" className="mt-1 bg-secondary border-0 h-12 rounded-xl" />
          </div>
          <div>
            <Label className="text-xs text-muted-foreground">Tipo</Label>
            <Select value={type} onValueChange={setType}>
              <SelectTrigger className="mt-1 bg-secondary border-0 h-12 rounded-xl"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="checking">Conta Corrente</SelectItem>
                <SelectItem value="savings">Poupança</SelectItem>
                <SelectItem value="wallet">Carteira</SelectItem>
                <SelectItem value="investment">Investimento</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs text-muted-foreground">Saldo Inicial (R$)</Label>
            <Input type="number" value={balance} onChange={e => setBalance(e.target.value)} placeholder="0,00" className="mt-1 bg-secondary border-0 h-12 rounded-xl" />
          </div>
          <div>
            <Label className="text-xs text-muted-foreground">Cor</Label>
            <Input type="color" value={color} onChange={e => setColor(e.target.value)} className="mt-1 h-12 rounded-xl w-20" />
          </div>
          <Button onClick={handleAdd} disabled={addAccount.isPending} className="w-full h-12 rounded-xl gradient-primary text-primary-foreground font-semibold">
            {addAccount.isPending ? 'Salvando...' : 'Criar Conta'}
          </Button>
        </div>
      </ResponsiveSheet>

      <ResponsiveSheet open={!!showAdjust} onOpenChange={() => { setShowAdjust(null); setAdjustBalance(''); }} title="Ajustar Saldo" maxHeight="max-h-[60vh]">
        {showAdjust && (() => {
          const acc = accounts.find(a => a.id === showAdjust);
          if (!acc) return null;
          const diff = adjustBalance ? parseFloat(adjustBalance) - Number(acc.balance) : 0;
          return (
            <div className="space-y-4">
              <div className="glass-card rounded-xl p-3 text-center">
                <p className="text-xs text-muted-foreground">Saldo atual de {acc.name}</p>
                <p className="text-lg font-bold text-balance">{formatCurrency(Number(acc.balance))}</p>
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">Saldo real no banco (R$)</Label>
                <Input type="number" value={adjustBalance} onChange={e => setAdjustBalance(e.target.value)} className="mt-1 bg-secondary border-0 h-12 rounded-xl" />
              </div>
              {diff !== 0 && adjustBalance && (
                <div className={`text-sm text-center p-2 rounded-xl ${diff > 0 ? 'bg-income/10 text-income' : 'bg-expense/10 text-expense'}`}>
                  Diferença: {diff > 0 ? '+' : ''}{formatCurrency(diff)}
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Será criado um lançamento de {diff > 0 ? 'receita' : 'despesa'} automático
                  </p>
                </div>
              )}
              <Button onClick={handleAdjustBalance} disabled={!adjustBalance || parseFloat(adjustBalance) === Number(acc?.balance)} className="w-full h-12 rounded-xl gradient-primary text-primary-foreground font-semibold">
                Confirmar Ajuste
              </Button>
            </div>
          );
        })()}
      </ResponsiveSheet>

      <ConfirmDeleteDialog
        open={!!deleteId}
        onOpenChange={() => setDeleteId(null)}
        onConfirm={handleDelete}
        title="Excluir conta"
        description={deleteAccountDescription}
        isPending={deleteAccount.isPending}
      />
    </div>
  );
};

export default AccountsPage;
