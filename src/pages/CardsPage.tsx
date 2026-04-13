import { useCards } from '@/hooks/useCards';
import { useTransactions } from '@/hooks/useTransactions';
import { useAccounts } from '@/hooks/useAccounts';
import { useProfile } from '@/hooks/useProfile';
import { useFinance } from '@/contexts/FinanceContext';
import { motion } from 'framer-motion';
import { CreditCard as CardIcon, Plus, Trash2, Banknote, ChevronLeft, ChevronRight, AlertTriangle, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ResponsiveSheet } from '@/components/ui/responsive-sheet';
import { useState } from 'react';
import { useToast } from '@/hooks/use-toast';
import { Skeleton } from '@/components/ui/skeleton';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useQuery } from '@tanstack/react-query';
import { ConfirmDeleteDialog } from '@/components/ConfirmDeleteDialog';
import { EmptyState } from '@/components/EmptyState';

const formatCurrency = (v: number) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v);

const CardsPage = () => {
  const { cards, isLoading, isError: cardsError, refetch: cardsRefetch, addCard, deleteCard } = useCards();
  const { currentMonth } = useFinance();
  const { user } = useAuth();
  const { allTransactions, addTransaction } = useTransactions(currentMonth);
  const { accounts } = useAccounts();
  const { profile } = useProfile();
  const { toast } = useToast();
  const showValues = !(profile?.hide_values);
  const [showAdd, setShowAdd] = useState(false);
  const [showPayInvoice, setShowPayInvoice] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [payAccountId, setPayAccountId] = useState('');
  const [payPartialAmount, setPayPartialAmount] = useState('');
  const [name, setName] = useState('');
  const [lastDigits, setLastDigits] = useState('');
  const [brand, setBrand] = useState('visa');
  const [limit, setLimit] = useState('');
  const [closingDay, setClosingDay] = useState('3');
  const [dueDay, setDueDay] = useState('10');
  const [color, setColor] = useState('#00FF7F');

  // Per-card month navigation
  const [cardMonths, setCardMonths] = useState<Record<string, Date>>({});

  const getCardMonth = (cardId: string) => cardMonths[cardId] || currentMonth;

  const navigateCardMonth = (cardId: string, delta: number) => {
    setCardMonths(prev => {
      const current = prev[cardId] || currentMonth;
      return { ...prev, [cardId]: new Date(current.getFullYear(), current.getMonth() + delta, 1) };
    });
  };

  // Fetch invoice payments
  const { data: invoicePayments = [], isError: invoiceError } = useQuery({
    queryKey: ['invoice_payments', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('invoice_payments')
        .select('*')
        .order('date', { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });

  const getCardInvoice = (cardId: string, month: Date) => {
    const m = month.getMonth();
    const y = month.getFullYear();
    return allTransactions
      .filter((t: any) => {
        if (t.type !== 'expense' || t.card_id !== cardId) return false;
        const td = new Date(t.date);
        return td.getMonth() === m && td.getFullYear() === y;
      })
      .reduce((s: number, t: any) => s + Number(t.amount), 0);
  };

  const getCardTxsForMonth = (cardId: string, month: Date) => {
    const m = month.getMonth();
    const y = month.getFullYear();
    return allTransactions.filter((t: any) => {
      if (t.card_id !== cardId || t.type !== 'expense') return false;
      const td = new Date(t.date);
      return td.getMonth() === m && td.getFullYear() === y;
    });
  };

  const getInvoiceStatus = (card: any, month: Date) => {
    const now = new Date();
    const m = month.getMonth() + 1;
    const y = month.getFullYear();

    // Check if paid
    const paid = invoicePayments.some((p: any) => p.card_id === card.id && p.month === m && p.year === y);
    if (paid) return { label: 'Paga', color: 'bg-income/20 text-income' };

    // Future month = open
    if (y > now.getFullYear() || (y === now.getFullYear() && m > now.getMonth() + 1)) {
      return { label: 'Aberta', color: 'bg-primary/20 text-primary' };
    }

    // Current or past month, after closing day = closed
    if (y < now.getFullYear() || (y === now.getFullYear() && m <= now.getMonth() + 1)) {
      const closingDate = new Date(y, m - 1, card.closing_day);
      if (now >= closingDate) return { label: 'Fechada', color: 'bg-warning/20 text-warning' };
      return { label: 'Aberta', color: 'bg-primary/20 text-primary' };
    }

    return { label: 'Aberta', color: 'bg-primary/20 text-primary' };
  };

  const handleAdd = async () => {
    if (!name.trim()) return;
    try {
      await addCard.mutateAsync({
        name, last_digits: lastDigits, brand,
        card_limit: parseFloat(limit) || 0,
        closing_day: parseInt(closingDay), due_day: parseInt(dueDay), color,
      });
      setShowAdd(false); setName(''); setLastDigits(''); setLimit('');
      toast({ title: 'Cartão adicionado!' });
    } catch (e: any) {
      toast({ title: 'Erro', description: e.message, variant: 'destructive' });
    }
  };

  const handlePayInvoice = async () => {
    if (!showPayInvoice || !payAccountId) return;
    const card = cards.find(c => c.id === showPayInvoice);
    const cardMonth = getCardMonth(showPayInvoice);
    const invoiceTotal = getCardInvoice(showPayInvoice, cardMonth);
    const payAmount = payPartialAmount ? parseFloat(payPartialAmount) : invoiceTotal;
    if (payAmount <= 0) {
      toast({ title: 'Valor inválido' }); return;
    }
    if (payAmount > invoiceTotal) {
      toast({ title: 'Valor maior que a fatura', variant: 'destructive' }); return;
    }
    try {
      await addTransaction.mutateAsync({
        type: 'expense',
        description: `Pagamento fatura ${card?.name || 'Cartão'}${payAmount < invoiceTotal ? ' (parcial)' : ''}`,
        amount: payAmount,
        date: new Date().toISOString().split('T')[0],
        account_id: payAccountId,
        card_id: null, category_id: null, paid: true, is_recurring: false,
      });
      // Only record full payment in invoice_payments
      if (payAmount >= invoiceTotal) {
        await supabase.from('invoice_payments').insert({
          user_id: user!.id,
          card_id: showPayInvoice,
          account_id: payAccountId,
          amount: payAmount,
          month: cardMonth.getMonth() + 1,
          year: cardMonth.getFullYear(),
        });
      }
      toast({ title: payAmount < invoiceTotal ? 'Pagamento parcial registrado!' : 'Fatura paga!', description: `${formatCurrency(payAmount)} debitado.` });
      setShowPayInvoice(null); setPayAccountId(''); setPayPartialAmount('');
    } catch (e: any) {
      toast({ title: 'Erro', description: e.message, variant: 'destructive' });
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background pb-24">
        <div className="px-5 pt-12 space-y-4">
          <Skeleton className="h-8 w-40" />
          <Skeleton className="h-48 w-full rounded-2xl" />
        </div>
      </div>
    );
  }

  if (cardsError || invoiceError) {
    return (
      <div className="p-6 max-w-4xl mx-auto">
        <div className="flex flex-col items-center justify-center py-20 text-center gap-4">
          <div className="w-16 h-16 rounded-full bg-destructive/10 flex items-center justify-center">
            <AlertTriangle className="w-8 h-8 text-destructive" />
          </div>
          <h3 className="text-lg font-semibold text-foreground">
            Ops, algo deu errado ao carregar seus cartões.
          </h3>
          <p className="text-sm text-muted-foreground max-w-sm">
            Não foi possível buscar seus dados. Verifique sua conexão e tente novamente.
          </p>
          <Button onClick={() => cardsRefetch()} variant="outline" className="rounded-xl gap-2">
            <RefreshCw className="w-4 h-4" /> Tentar novamente
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-24">
      <div className="px-5 pt-8 md:pt-0">
        <div className="flex items-center justify-between mb-6">
          <h1 className="font-display text-2xl font-bold">Cartões</h1>
          <Button onClick={() => setShowAdd(true)} size="sm" className="gradient-primary text-primary-foreground rounded-xl">
            <Plus className="w-4 h-4 mr-1" /> Novo Cartão
          </Button>
        </div>

        <div className="space-y-4">
          {cards.filter(c => !c.archived).map((card, i) => {
            const cardMonth = getCardMonth(card.id);
            const invoiceTotal = getCardInvoice(card.id, cardMonth);
            const usagePercent = Number(card.card_limit) > 0 ? Math.min((invoiceTotal / Number(card.card_limit)) * 100, 100) : 0;
            const cardTxs = getCardTxsForMonth(card.id, cardMonth);
            const status = getInvoiceStatus(card, cardMonth);

            return (
              <motion.div key={card.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }}>
                <div className="rounded-2xl p-5 text-primary-foreground relative overflow-hidden" style={{ background: `linear-gradient(135deg, ${card.color}, ${card.color}cc)` }}>
                  <div className="flex justify-between items-start mb-8">
                    <div>
                      <p className="text-xs text-primary-foreground/60 uppercase tracking-wider">{card.brand || 'CARTÃO'}</p>
                      <p className="font-display font-bold text-lg mt-1">{card.name}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button onClick={() => setDeleteId(card.id)} className="p-1.5 rounded-lg hover:bg-white/10">
                        <Trash2 className="w-4 h-4 text-primary-foreground/60" />
                      </button>
                      <CardIcon className="w-8 h-8 text-primary-foreground/40" />
                    </div>
                  </div>
                  <p className="text-primary-foreground/70 text-sm tracking-[0.3em]">•••• •••• •••• {card.last_digits || '0000'}</p>
                  <div className="mt-4 flex justify-between text-xs text-primary-foreground/60">
                    <span>Fecha dia {card.closing_day}</span>
                    <span>Vence dia {card.due_day}</span>
                  </div>
                </div>

                <div className="glass-card rounded-2xl p-4 -mt-3 mx-2">
                  {/* Month navigation */}
                  <div className="flex items-center justify-between mb-3">
                    <button onClick={() => navigateCardMonth(card.id, -1)} className="p-1 rounded-lg hover:bg-secondary">
                      <ChevronLeft className="w-4 h-4 text-muted-foreground" />
                    </button>
                    <div className="text-center">
                      <span className="text-sm font-medium">
                        {cardMonth.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}
                      </span>
                      <span className={`ml-2 text-[10px] px-2 py-0.5 rounded-full font-medium ${status.color}`}>
                        {status.label}
                      </span>
                    </div>
                    <button onClick={() => navigateCardMonth(card.id, 1)} className="p-1 rounded-lg hover:bg-secondary">
                      <ChevronRight className="w-4 h-4 text-muted-foreground" />
                    </button>
                  </div>

                  <div className="flex justify-between items-center mb-3">
                    <span className="text-sm text-muted-foreground">Fatura</span>
                    <span className="font-bold text-lg">{showValues ? formatCurrency(invoiceTotal) : '••••••'}</span>
                  </div>
                  <div className="h-2 bg-secondary rounded-full overflow-hidden mb-2">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${usagePercent}%` }}
                      transition={{ duration: 0.8 }}
                      className={`h-full rounded-full ${usagePercent > 80 ? 'bg-expense' : usagePercent > 50 ? 'bg-warning' : 'gradient-primary'}`}
                    />
                  </div>
                  <div className="flex justify-between text-xs text-muted-foreground mb-3">
                    <span>{showValues ? formatCurrency(invoiceTotal) : '••••'} usado</span>
                    <span>Limite: {showValues ? formatCurrency(Number(card.card_limit)) : '••••'}</span>
                  </div>

                  {invoiceTotal > 0 && status.label !== 'Paga' && (
                    <Button onClick={() => setShowPayInvoice(card.id)} variant="outline" className="w-full rounded-xl border-primary/30 text-primary hover:bg-primary/10">
                      <Banknote className="w-4 h-4 mr-2" /> Pagar Fatura
                    </Button>
                  )}

                  {cardTxs.length > 0 && (
                    <div className="mt-4 pt-3 border-t border-border">
                      <p className="text-xs text-muted-foreground mb-2">Lançamentos ({cardTxs.length})</p>
                      {cardTxs.map((tx: any) => (
                        <div key={tx.id} className="flex items-center justify-between py-2">
                          <div className="flex items-center gap-2">
                            <span className="text-sm">{tx.category?.icon || '📦'}</span>
                            <div>
                              <p className="text-sm font-medium">{tx.description}</p>
                              {tx.total_installments && tx.total_installments > 1 && (
                                <span className="text-[10px] text-muted-foreground">{tx.current_installment}/{tx.total_installments}x</span>
                              )}
                            </div>
                          </div>
                          <span className="text-sm font-semibold text-expense">-{showValues ? formatCurrency(Number(tx.amount)) : '••••'}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>

        {cards.length === 0 && (
          <div className="py-12">
            <EmptyState
              icon={CardIcon}
              title="Nenhum cartão"
              description="Adicione seus cartões de crédito para acompanhar faturas e limites em um só lugar."
              actionLabel="Adicionar cartão"
              onAction={() => setShowAdd(true)}
            />
          </div>
        )}
      </div>

      {/* Add Card Sheet */}
      <ResponsiveSheet open={showAdd} onOpenChange={setShowAdd} title="Novo Cartão">
        <div className="space-y-4">
          <div>
            <Label className="text-xs text-muted-foreground">Nome</Label>
            <Input value={name} onChange={e => setName(e.target.value)} placeholder="Ex: Nubank" className="mt-1 bg-secondary border-0 h-12 rounded-xl" />
          </div>
          <div>
            <Label className="text-xs text-muted-foreground">Últimos 4 dígitos</Label>
            <Input value={lastDigits} onChange={e => setLastDigits(e.target.value)} placeholder="1234" maxLength={4} className="mt-1 bg-secondary border-0 h-12 rounded-xl" />
          </div>
          <div>
            <Label className="text-xs text-muted-foreground">Bandeira</Label>
            <Select value={brand} onValueChange={setBrand}>
              <SelectTrigger className="mt-1 bg-secondary border-0 h-12 rounded-xl"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="visa">Visa</SelectItem>
                <SelectItem value="mastercard">Mastercard</SelectItem>
                <SelectItem value="elo">Elo</SelectItem>
                <SelectItem value="other">Outro</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs text-muted-foreground">Limite (R$)</Label>
            <Input type="number" value={limit} onChange={e => setLimit(e.target.value)} placeholder="5000" className="mt-1 bg-secondary border-0 h-12 rounded-xl" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs text-muted-foreground">Dia Fechamento</Label>
              <Input type="number" value={closingDay} onChange={e => setClosingDay(e.target.value)} min="1" max="31" className="mt-1 bg-secondary border-0 h-12 rounded-xl" />
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">Dia Vencimento</Label>
              <Input type="number" value={dueDay} onChange={e => setDueDay(e.target.value)} min="1" max="31" className="mt-1 bg-secondary border-0 h-12 rounded-xl" />
            </div>
          </div>
          <div>
            <Label className="text-xs text-muted-foreground">Cor</Label>
            <Input type="color" value={color} onChange={e => setColor(e.target.value)} className="mt-1 h-12 rounded-xl w-20" />
          </div>
          <Button onClick={handleAdd} disabled={addCard.isPending} className="w-full h-12 rounded-xl gradient-primary text-primary-foreground font-semibold">
            {addCard.isPending ? 'Salvando...' : 'Criar Cartão'}
          </Button>
        </div>
      </ResponsiveSheet>

      {/* Pay Invoice Sheet */}
      <ResponsiveSheet open={!!showPayInvoice} onOpenChange={() => { setShowPayInvoice(null); setPayAccountId(''); setPayPartialAmount(''); }} title="Pagar Fatura" maxHeight="max-h-[70vh]">
        {showPayInvoice && (() => {
          const invoiceTotal = getCardInvoice(showPayInvoice, getCardMonth(showPayInvoice));
          return (
            <div className="space-y-4">
              <div className="glass-card rounded-xl p-4 text-center">
                <p className="text-sm text-muted-foreground">Valor da fatura</p>
                <p className="text-2xl font-bold text-expense mt-1">{formatCurrency(invoiceTotal)}</p>
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">Valor a pagar (R$) — deixe vazio para pagar total</Label>
                <Input
                  type="number"
                  value={payPartialAmount}
                  onChange={e => setPayPartialAmount(e.target.value)}
                  placeholder={String(invoiceTotal)}
                  className="mt-1 bg-secondary border-0 h-12 rounded-xl"
                />
                {payPartialAmount && parseFloat(payPartialAmount) < invoiceTotal && (
                  <p className="text-xs text-warning mt-1">⚠️ Pagamento parcial — restará {formatCurrency(invoiceTotal - parseFloat(payPartialAmount))}</p>
                )}
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">Pagar com qual conta?</Label>
                <Select value={payAccountId} onValueChange={setPayAccountId}>
                  <SelectTrigger className="mt-1 bg-secondary border-0 h-12 rounded-xl"><SelectValue placeholder="Selecione a conta" /></SelectTrigger>
                  <SelectContent>
                    {accounts.filter(a => !a.archived).map(acc => (
                      <SelectItem key={acc.id} value={acc.id}>{acc.name} — {formatCurrency(Number(acc.balance))}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button onClick={handlePayInvoice} disabled={!payAccountId || addTransaction.isPending} className="w-full h-12 rounded-xl gradient-primary text-primary-foreground font-semibold">
                {addTransaction.isPending ? 'Processando...' : payPartialAmount && parseFloat(payPartialAmount) < invoiceTotal ? 'Pagar Parcialmente' : 'Pagar Fatura Completa'}
              </Button>
            </div>
          );
        })()}
      </ResponsiveSheet>
      {/* Confirm Delete */}
      <ConfirmDeleteDialog
        open={!!deleteId}
        onOpenChange={() => setDeleteId(null)}
        onConfirm={async () => {
          if (deleteId) {
            try {
              await deleteCard.mutateAsync(deleteId);
              toast({ title: 'Cartão removido' });
            } catch (e: any) {
              toast({ title: 'Erro', description: e.message, variant: 'destructive' });
            }
            setDeleteId(null);
          }
        }}
        title="Excluir cartão"
        description="Deseja excluir este cartão? Essa ação não pode ser desfeita."
        isPending={deleteCard.isPending}
      />
    </div>
  );
};

export default CardsPage;
