import { getErrorMessage } from '@/lib/network-error';
import { useFinance } from '@/contexts/FinanceContext';
import { useTransactions } from '@/features/transactions/hooks/useTransactions';
import { useAccounts } from '@/features/accounts/hooks/useAccounts';
import { useBudgets } from '@/features/budgets/hooks/useBudgets';
import { useCategories } from '@/shared/hooks/useCategories';
import { useProfile } from '@/shared/hooks/useProfile';
import { useMonthCloseouts } from '@/hooks/useMonthCloseouts';
import { MonthSelector } from '@/shared/components/MonthSelector';
import { motion } from 'framer-motion';
import { CheckCircle2, AlertCircle, Clock, Wallet, PieChart, Edit2, FileDown, Trophy, TrendingUp, TrendingDown, History, AlertTriangle, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useState, useMemo, useEffect } from 'react';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { formatCurrency } from '@/lib/format';

const MonthCloseoutPage = () => {
  const { currentMonth } = useFinance();
  const { transactions, allTransactions, isLoading: txLoading, isError: txError, refetch: txRefetch, bulkTogglePaid } = useTransactions(currentMonth);
  const { accounts, isLoading: accLoading } = useAccounts();
  const { budgets, isError: budgetError, refetch: budgetRefetch } = useBudgets(currentMonth);
  const { categories } = useCategories();
  const { profile } = useProfile();
  const { user } = useAuth();
  const { closeouts, addCloseout, migrateFromLocalStorage } = useMonthCloseouts();
  const showValues = !(profile?.hide_values);

  const { toast } = useToast();
  const [adjustDialog, setAdjustDialog] = useState<{ id: string; name: string; balance: number } | null>(null);
  const [newBalance, setNewBalance] = useState('');
  const [showCloseConfirm, setShowCloseConfirm] = useState(false);

  // Migrar na primeira vez
  useEffect(() => {
    if (user) migrateFromLocalStorage();
  }, [user]);

  const isLoading = txLoading || accLoading;

  // Pending transactions
  const pendingTxs = transactions.filter((t: any) => !t.paid);
  const pendingOk = pendingTxs.length === 0;

  // Account balances
  const activeAccounts = accounts.filter(a => !a.archived);

  // Budget summary
  const getSpent = (catId: string) =>
    transactions
      .filter((t: any) => t.type === 'expense' && t.category_id === catId)
      .reduce((s: number, t: any) => s + Number(t.amount), 0);

  const budgetItems = budgets.map((b: any) => {
    const spent = getSpent(b.category_id);
    const planned = Number(b.planned_amount);
    return { ...b, spent, planned, exceeded: spent > planned };
  });
  const exceededBudgets = budgetItems.filter(b => b.exceeded);
  const budgetOk = exceededBudgets.length === 0;
  const allOk = pendingOk && budgetOk;

  // Totals
  const income = transactions.filter((t: any) => t.type === 'income').reduce((s: number, t: any) => s + Number(t.amount), 0);
  const expense = transactions.filter((t: any) => t.type === 'expense').reduce((s: number, t: any) => s + Number(t.amount), 0);
  const totalBalance = activeAccounts.reduce((s, a) => s + Number(a.balance), 0);
  const paidCount = transactions.filter((t: any) => t.paid).length;
  const totalCount = transactions.length;

  // Previous month comparison
  const prevMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1);
  const prevEnd = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 0);
  const prevTxs = useMemo(() => allTransactions.filter((t: any) => {
    const d = new Date(t.date);
    return d >= prevMonth && d <= prevEnd;
  }), [allTransactions, currentMonth]);
  const prevIncome = prevTxs.filter((t: any) => t.type === 'income').reduce((s: number, t: any) => s + Number(t.amount), 0);
  const prevExpense = prevTxs.filter((t: any) => t.type === 'expense').reduce((s: number, t: any) => s + Number(t.amount), 0);

  const incomeChange = prevIncome > 0 ? ((income - prevIncome) / prevIncome) * 100 : 0;
  const expenseChange = prevExpense > 0 ? ((expense - prevExpense) / prevExpense) * 100 : 0;

  // Month score (0-100)
  const budgetScore = budgetItems.length > 0
    ? (budgetItems.filter(b => !b.exceeded).length / budgetItems.length) * 50
    : 50;
  const paymentScore = totalCount > 0 ? (paidCount / totalCount) * 50 : 50;
  const monthScore = Math.round(budgetScore + paymentScore);

  // Closeout from database
  const alreadyClosed = closeouts.some(c => c.month === currentMonth.getMonth() && c.year === currentMonth.getFullYear());

  const handleCloseMonth = async () => {
    if (pendingTxs.length > 0) {
      try {
        await bulkTogglePaid.mutateAsync({ ids: pendingTxs.map((t: any) => t.id), paid: true });
      } catch (e: unknown) {
        toast({ title: 'Erro', description: getErrorMessage(e), variant: 'destructive' });
        return;
      }
    }
    try {
      await addCloseout.mutateAsync({
        month: currentMonth.getMonth(),
        year: currentMonth.getFullYear(),
        score: monthScore,
        pending_count: pendingTxs.length,
        paid_count: paidCount,
      });
      toast({ title: 'Mês fechado! ✅', description: `Score: ${monthScore}/100` });
      setShowCloseConfirm(false);
    } catch (e: unknown) {
      toast({ title: 'Erro', description: getErrorMessage(e), variant: 'destructive' });
    }
  };

  const handleAdjustBalance = async () => {
    if (!adjustDialog || !newBalance) return;
    try {
      const { error } = await supabase
        .from('accounts')
        .update({ balance: parseFloat(newBalance) })
        .eq('id', adjustDialog.id);
      if (error) throw error;
      toast({ title: 'Saldo ajustado!', description: `${adjustDialog.name} → ${formatCurrency(parseFloat(newBalance))}` });
      setAdjustDialog(null);
      setNewBalance('');
    } catch (e: unknown) {
      toast({ title: 'Erro', description: getErrorMessage(e), variant: 'destructive' });
    }
  };

  // Export PDF
  const exportPDF = () => {
    const monthLabel = currentMonth.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
    const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Fechamento - ${monthLabel}</title>
<style>body{font-family:'Segoe UI',Arial,sans-serif;max-width:800px;margin:0 auto;padding:40px 20px;color:#1a1a2e}h1{font-size:24px;margin-bottom:4px}h2{font-size:16px;margin-top:24px;margin-bottom:8px;color:#444;border-bottom:2px solid #eee;padding-bottom:4px}.subtitle{color:#888;font-size:14px;margin-bottom:24px}.status{padding:12px 16px;border-radius:8px;margin-bottom:20px;font-weight:600}.status-ok{background:#d1fae5;color:#065f46}.status-warn{background:#fef3c7;color:#92400e}table{width:100%;border-collapse:collapse;margin-bottom:16px;font-size:13px}th{text-align:left;padding:8px 4px;border-bottom:2px solid #ddd;font-size:12px;color:#666;text-transform:uppercase}td{padding:6px 4px;border-bottom:1px solid #eee}.text-right{text-align:right}.text-green{color:#059669}.text-red{color:#dc2626}.summary-grid{display:grid;grid-template-columns:1fr 1fr 1fr;gap:12px;margin-bottom:20px}.summary-card{background:#f9fafb;border-radius:8px;padding:12px;text-align:center}.summary-label{font-size:11px;color:#888;text-transform:uppercase}.summary-value{font-size:18px;font-weight:700;margin-top:4px}@media print{body{padding:20px}}</style></head><body>
<h1>Ÿ“Š Fechamento de Mês</h1><p class="subtitle">${monthLabel} €” Score: ${monthScore}/100</p>
<div class="status ${allOk ? 'status-ok' : 'status-warn'}">${allOk ? 'œ… Mês OK' : `š️ ${pendingTxs.length} pendentes, ${exceededBudgets.length} orçamentos excedidos`}</div>
<div class="summary-grid"><div class="summary-card"><div class="summary-label">Receitas</div><div class="summary-value text-green">${formatCurrency(income)}</div></div><div class="summary-card"><div class="summary-label">Despesas</div><div class="summary-value text-red">${formatCurrency(expense)}</div></div><div class="summary-card"><div class="summary-label">Patrimônio</div><div class="summary-value">${formatCurrency(totalBalance)}</div></div></div>
<h2>Ÿ Saldos</h2><table><thead><tr><th>Conta</th><th class="text-right">Saldo</th></tr></thead><tbody>${activeAccounts.map(a => `<tr><td>${a.name}</td><td class="text-right ${Number(a.balance) >= 0 ? 'text-green' : 'text-red'}">${formatCurrency(Number(a.balance))}</td></tr>`).join('')}</tbody></table>
<h2>Ÿ“Š Orçamento</h2>${budgetItems.length === 0 ? '<p>Nenhum orçamento.</p>' : `<table><thead><tr><th>Categoria</th><th class="text-right">Planejado</th><th class="text-right">Gasto</th><th class="text-right">%</th></tr></thead><tbody>${budgetItems.map((b: any) => { const cat = b.category; const pct = b.planned > 0 ? ((b.spent / b.planned) * 100).toFixed(0) : '0'; return `<tr><td>${cat?.icon || 'Ÿ“'} ${cat?.name || 'Categoria'}</td><td class="text-right">${formatCurrency(b.planned)}</td><td class="text-right ${b.exceeded ? 'text-red' : ''}">${formatCurrency(b.spent)}</td><td class="text-right ${b.exceeded ? 'text-red' : ''}">${pct}%</td></tr>`; }).join('')}</tbody></table>`}
<p style="margin-top:40px;font-size:11px;color:#aaa;text-align:center">Gerado por FinançasPro em ${new Date().toLocaleDateString('pt-BR')}</p></body></html>`;
    const win = window.open('', '_blank', 'noopener,noreferrer');
    if (!win) return; win.document.write(html); win.document.close(); setTimeout(() => win.print(), 500);
  };

  if (isLoading) {
    return (
      <div className="p-6 space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-32 w-full rounded-2xl" />
        <Skeleton className="h-32 w-full rounded-2xl" />
      </div>
    );
  }

  if (txError || budgetError) {
    return (
      <div className="p-6 max-w-4xl mx-auto">
        <div className="flex flex-col items-center justify-center py-20 text-center gap-4">
          <div className="w-16 h-16 rounded-full bg-destructive/10 flex items-center justify-center">
            <AlertTriangle className="w-8 h-8 text-destructive" />
          </div>
          <h3 className="text-lg font-semibold text-foreground">
            Ops, algo deu errado ao carregar o fechamento do mês.
          </h3>
          <p className="text-sm text-muted-foreground max-w-sm">
            Não foi possível buscar seus dados. Verifique sua conexão e tente novamente.
          </p>
          <Button onClick={() => { txRefetch(); budgetRefetch(); }} variant="outline" className="rounded-xl gap-2">
            <RefreshCw className="w-4 h-4" /> Tentar novamente
          </Button>
        </div>
      </div>
    );
  }

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 }} className="p-6 max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-1">
        <h1 className="font-display text-2xl font-bold">Fechamento de Mês</h1>
        <div className="flex items-center gap-2">
          <Button onClick={exportPDF} variant="outline" size="sm" className="rounded-xl gap-2">
            <FileDown className="w-4 h-4" /> Exportar PDF
          </Button>
          <Button
            onClick={() => setShowCloseConfirm(true)}
            size="sm"
            className="rounded-xl gap-2 gradient-primary text-primary-foreground"
            disabled={alreadyClosed}
          >
            <CheckCircle2 className="w-4 h-4" /> {alreadyClosed ? 'Mês Fechado' : 'Fechar Mês'}
          </Button>
        </div>
      </div>
      <p className="text-sm text-muted-foreground mb-4">Checklist de conciliação mensal</p>

      <div className="bg-card rounded-xl border p-3 mb-6">
        <MonthSelector />
      </div>

      {/* Score + Status */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
          className={`rounded-2xl p-5 border ${allOk ? 'bg-income/10 border-income/30' : 'bg-warning/10 border-warning/30'}`}>
          <div className="flex items-center gap-3">
            {allOk ? <CheckCircle2 className="w-8 h-8 text-income" /> : <AlertCircle className="w-8 h-8 text-warning" />}
            <div>
              <p className="font-bold text-lg">{allOk ? 'Mês OK ✅' : 'Pendências encontradas'}</p>
              <p className="text-sm text-muted-foreground">
                {allOk ? 'Todas as verificações estão em dia.' : `${pendingTxs.length} pendentes, ${exceededBudgets.length} orçamentos excedidos`}
              </p>
            </div>
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}
          className="rounded-2xl p-5 border bg-card flex items-center gap-4">
          <div className={`w-16 h-16 rounded-full flex items-center justify-center text-xl font-bold ${monthScore >= 70 ? 'bg-income/20 text-income' : monthScore >= 40 ? 'bg-warning/20 text-warning' : 'bg-expense/20 text-expense'}`}>
            {monthScore}
          </div>
          <div>
            <p className="font-bold text-sm flex items-center gap-1"><Trophy className="w-4 h-4" /> Score do Mês</p>
            <p className="text-xs text-muted-foreground">{monthScore >= 70 ? 'Excelente!' : monthScore >= 40 ? 'Pode melhorar' : 'Atenção necessária'}</p>
            <p className="text-[10px] text-muted-foreground mt-0.5">{paidCount}/{totalCount} pagos • {budgetItems.filter(b => !b.exceeded).length}/{budgetItems.length} orçamentos OK</p>
          </div>
        </motion.div>
      </div>

      {/* Summary Cards with comparison */}
      <div className="grid grid-cols-3 gap-3 mb-6">
        <div className="bg-card rounded-xl border p-4 text-center  ">
          <p className="text-xs text-muted-foreground">Receitas</p>
          <p className="font-bold text-income">{showValues ? formatCurrency(income) : '••••••'}</p>
          {prevIncome > 0 && (
            <p className={`text-[10px] flex items-center justify-center gap-0.5 mt-1 ${incomeChange >= 0 ? 'text-income' : 'text-expense'}`}>
              {incomeChange >= 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
              {Math.abs(incomeChange).toFixed(0)}% vs anterior
            </p>
          )}
        </div>
        <div className="bg-card rounded-xl border p-4 text-center  ">
          <p className="text-xs text-muted-foreground">Despesas</p>
          <p className="font-bold text-expense">{showValues ? formatCurrency(expense) : '••••••'}</p>
          {prevExpense > 0 && (
            <p className={`text-[10px] flex items-center justify-center gap-0.5 mt-1 ${expenseChange <= 0 ? 'text-income' : 'text-expense'}`}>
              {expenseChange <= 0 ? <TrendingDown className="w-3 h-3" /> : <TrendingUp className="w-3 h-3" />}
              {Math.abs(expenseChange).toFixed(0)}% vs anterior
            </p>
          )}
        </div>
        <div className="bg-card rounded-xl border p-4 text-center  ">
          <p className="text-xs text-muted-foreground">Patrimônio</p>
          <p className={`font-bold ${totalBalance >= 0 ? 'text-income' : 'text-expense'}`}>{showValues ? formatCurrency(totalBalance) : '••••••'}</p>
        </div>
      </div>

      <div className="space-y-4">
        {/* Pending Transactions */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="bg-card rounded-xl border p-5">
          <div className="flex items-center gap-3 mb-3">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center ${pendingOk ? 'bg-income/20' : 'bg-expense/20'}`}>
              <Clock className={`w-4 h-4 ${pendingOk ? 'text-income' : 'text-expense'}`} />
            </div>
            <div className="flex-1">
              <p className="font-semibold text-sm">Transações Pendentes</p>
              <p className="text-xs text-muted-foreground">{pendingOk ? 'Todas pagas!' : `${pendingTxs.length} transação(ões) não paga(s)`}</p>
            </div>
            {pendingOk ? <CheckCircle2 className="w-5 h-5 text-income" /> : <AlertCircle className="w-5 h-5 text-expense" />}
          </div>
          {pendingTxs.length > 0 && (
            <div className="space-y-2 mt-3 pt-3 border-t">
              {pendingTxs.slice(0, 5).map((tx: any) => (
                <div key={tx.id} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-sm">{tx.category?.icon || '📝'}</span>
                    <span className="text-sm">{tx.description}</span>
                  </div>
                  <span className="text-sm font-medium text-expense">{showValues ? formatCurrency(Number(tx.amount)) : '••••'}</span>
                </div>
              ))}
              {pendingTxs.length > 5 && <p className="text-xs text-muted-foreground">...e mais {pendingTxs.length - 5}</p>}
            </div>
          )}
        </motion.div>

        {/* Account Balances */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="bg-card rounded-xl border p-5">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-8 h-8 rounded-full flex items-center justify-center bg-primary/20">
              <Wallet className="w-4 h-4 text-primary" />
            </div>
            <div className="flex-1">
              <p className="font-semibold text-sm">Saldos das Contas</p>
              <p className="text-xs text-muted-foreground">Confira se batem com o banco</p>
            </div>
          </div>
          <div className="space-y-2 mt-3 pt-3 border-t">
            {activeAccounts.map(acc => (
              <div key={acc.id} className="flex items-center justify-between">
                <span className="text-sm">{acc.name}</span>
                <div className="flex items-center gap-2">
                  <span className={`text-sm font-medium ${Number(acc.balance) >= 0 ? 'text-income' : 'text-expense'}`}>
                    {showValues ? formatCurrency(Number(acc.balance)) : '••••••'}
                  </span>
                  <button onClick={() => { setAdjustDialog({ id: acc.id, name: acc.name, balance: Number(acc.balance) }); setNewBalance(String(acc.balance)); }} className="p-1 rounded-lg hover:bg-secondary" title="Ajustar saldo">
                    <Edit2 className="w-3.5 h-3.5 text-muted-foreground" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Budget Summary */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="bg-card rounded-xl border p-5">
          <div className="flex items-center gap-3 mb-3">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center ${budgetOk ? 'bg-income/20' : 'bg-warning/20'}`}>
              <PieChart className={`w-4 h-4 ${budgetOk ? 'text-income' : 'text-warning'}`} />
            </div>
            <div className="flex-1">
              <p className="font-semibold text-sm">Resumo do Orçamento</p>
              <p className="text-xs text-muted-foreground">{budgetOk ? 'Nenhum orçamento excedido' : `${exceededBudgets.length} categoria(s) excedida(s)`}</p>
            </div>
            {budgetOk ? <CheckCircle2 className="w-5 h-5 text-income" /> : <AlertCircle className="w-5 h-5 text-warning" />}
          </div>
          {budgetItems.length > 0 && (
            <div className="space-y-2 mt-3 pt-3 border-t">
              {budgetItems.map((b: any) => {
                const cat = b.category;
                const pct = b.planned > 0 ? Math.min((b.spent / b.planned) * 100, 100) : 0;
                return (
                  <div key={b.id} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-sm">{cat?.icon || '📝'}</span>
                      <span className="text-sm">{cat?.name || 'Categoria'}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`text-xs font-medium ${b.exceeded ? 'text-expense' : 'text-income'}`}>{pct.toFixed(0)}%</span>
                      <span className="text-xs text-muted-foreground">{formatCurrency(b.spent)} / {formatCurrency(b.planned)}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </motion.div>

        {/* Closeout History */}
        {closeouts.length > 0 && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }} className="bg-card rounded-xl border p-5">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-8 h-8 rounded-full flex items-center justify-center bg-primary/20">
                <History className="w-4 h-4 text-primary" />
              </div>
              <p className="font-semibold text-sm">Histórico de Fechamentos</p>
            </div>
            <div className="space-y-2 mt-3 pt-3 border-t">
              {closeouts.slice(0, 6).map((c) => {
                const monthNames = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
                return (
                  <div key={c.id} className="flex items-center justify-between">
                    <span className="text-sm">{monthNames[c.month]} {c.year}</span>
                    <div className="flex items-center gap-2">
                      <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${c.score >= 70 ? 'bg-income/10 text-income' : c.score >= 40 ? 'bg-warning/10 text-warning' : 'bg-expense/10 text-expense'}`}>
                        {c.score}/100
                      </span>
                      <span className="text-[10px] text-muted-foreground">{new Date(c.created_at).toLocaleDateString('pt-BR')}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </motion.div>
        )}
      </div>

      {/* Adjust Balance Dialog */}
      <Dialog open={!!adjustDialog} onOpenChange={() => setAdjustDialog(null)}>
        <DialogContent className="rounded-2xl">
          <DialogHeader>
            <DialogTitle>Ajustar Saldo — {adjustDialog?.name}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Saldo atual: <strong>{adjustDialog ? formatCurrency(adjustDialog.balance) : ''}</strong>
            </p>
            <Input type="number" value={newBalance} onChange={e => setNewBalance(e.target.value)} placeholder="Novo saldo" className="bg-secondary border-0 h-12 rounded-xl" />
            <Button onClick={handleAdjustBalance} className="w-full h-12 rounded-xl gradient-primary text-primary-foreground font-semibold">
              Confirmar Ajuste
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Close Month Confirmation */}
      <Dialog open={showCloseConfirm} onOpenChange={setShowCloseConfirm}>
        <DialogContent className="rounded-2xl">
          <DialogHeader>
            <DialogTitle>Fechar Mês?</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Isso vai marcar <strong>{pendingTxs.length} transação(ões) pendente(s)</strong> como pagas e registrar o fechamento com score <strong>{monthScore}/100</strong>.
            </p>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setShowCloseConfirm(false)} className="flex-1 rounded-xl">Cancelar</Button>
              <Button onClick={handleCloseMonth} className="flex-1 rounded-xl gradient-primary text-primary-foreground">Confirmar</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </motion.div>
  );
};

export default MonthCloseoutPage;


