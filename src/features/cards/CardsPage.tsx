import { useCards } from '@/features/cards/hooks/useCards';
import { useTransactions } from '@/features/transactions/hooks/useTransactions';
import { useAccounts } from '@/features/accounts/hooks/useAccounts';
import { useProfile } from '@/shared/hooks/useProfile';
import { useFinance } from '@/contexts/FinanceContext';
import { motion } from 'framer-motion';
import { CreditCard as CardIcon, Plus, Trash2, Banknote, ChevronLeft, ChevronRight, AlertTriangle, RefreshCw, Wallet, Building2, PiggyBank, TrendingUp, Star } from 'lucide-react';
import { Carousel, CarouselApi, CarouselContent, CarouselItem } from '@/components/ui/carousel';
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
import { ConfirmDeleteDialog } from '@/shared/components/ConfirmDeleteDialog';
import { EmptyState } from '@/shared/components/EmptyState';
import { formatCurrency } from '@/lib/format';

const typeLabels: Record<string, string> = { checking: 'Corrente', savings: 'Poupança', wallet: 'Carteira', investment: 'Investimento' };
const typeIcons: Record<string, typeof Wallet> = { checking: Building2, savings: PiggyBank, wallet: Wallet, investment: TrendingUp };
const gradientPresets = [
  ['#00FF7F', '#33FF99', '#66FFB3'], ['#00CC66', '#33FF99', '#66FFB3'],
  ['#00FF99', '#33FFB3', '#66FFCC'], ['#3b82f6', '#60a5fa', '#93c5fd'],
  ['#10b981', '#34d399', '#6ee7b7'], ['#f59e0b', '#fbbf24', '#fde68a'],
];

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
  const [carouselApi, setCarouselApi] = useState<CarouselApi>();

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


  const activeCards = cards.filter(c => !c.archived);
  const activeAccounts = accounts.filter(a => !a.archived);
  const totalInvoice = activeCards.reduce((s, c) => s + getCardInvoice(c.id, currentMonth), 0);
  const totalLimit = activeCards.reduce((s, c) => s + Number(c.card_limit || 0), 0);
  const totalUsagePct = totalLimit > 0 ? Math.min((totalInvoice / totalLimit) * 100, 100) : 0;
  const C = 'bg-card rounded-2xl shadow-[0_2px_16px_rgba(0,0,0,0.05)] transition-shadow duration-300';

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Cartões</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Gerencie seus cartões, faturas e limites</p>
        </div>
        <Button onClick={() => setShowAdd(true)} className="bg-primary text-primary-foreground rounded-lg gap-2 shadow-sm hover:shadow-md transition-all">
          <Plus className="w-4 h-4" /> Novo Cartão
        </Button>
      </div>

      {/* ROW 1: Resumo + Carrossel Contas */}
      <div className="grid grid-cols-12 gap-5">
        {/* Resumo dos Cartões */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className={`col-span-12 lg:col-span-5 ${C} p-6`}>
          <h2 className="font-bold text-base text-foreground mb-4">Resumo dos Cartões</h2>
          <div className="space-y-4">
            <div>
              <p className="text-xs text-muted-foreground">Fatura Total (mês atual)</p>
              <p className={`text-2xl font-bold mt-0.5 ${totalInvoice > 0 ? 'text-expense' : 'text-foreground'}`}>
                {showValues ? formatCurrency(totalInvoice) : '••••••'}
              </p>
            </div>
            <div>
              <div className="flex justify-between text-xs text-muted-foreground mb-1.5">
                <span>Uso do limite total</span>
                <span>{totalUsagePct.toFixed(0)}%</span>
              </div>
              <div className="h-2 bg-secondary rounded-full overflow-hidden">
                <motion.div initial={{ width: 0 }} animate={{ width: `${totalUsagePct}%` }} transition={{ duration: 0.8 }}
                  className={`h-full rounded-full ${totalUsagePct > 80 ? 'bg-expense' : totalUsagePct > 50 ? 'bg-warning' : 'bg-primary'}`} />
              </div>
              <div className="flex justify-between text-[11px] text-muted-foreground mt-1">
                <span>{showValues ? formatCurrency(totalInvoice) : '••••'} usado</span>
                <span>Limite: {showValues ? formatCurrency(totalLimit) : '••••'}</span>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 pt-1">
              <div className="bg-muted/40 rounded-xl p-3 text-center">
                <p className="text-lg font-bold text-foreground">{activeCards.length}</p>
                <p className="text-[10px] text-muted-foreground">Cartões ativos</p>
              </div>
              <div className="bg-muted/40 rounded-xl p-3 text-center">
                <p className="text-base font-bold text-income">{showValues ? formatCurrency(Math.max(0, totalLimit - totalInvoice)) : '••••'}</p>
                <p className="text-[10px] text-muted-foreground">Disponível</p>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Carrossel Contas */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }} className="col-span-12 lg:col-span-7">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="font-bold text-base text-foreground">Suas Contas</h2>
              <p className="text-xs text-muted-foreground">{activeAccounts.length} {activeAccounts.length === 1 ? 'conta' : 'contas'}</p>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="icon" className="h-8 w-8 rounded-full bg-background/50 backdrop-blur-sm border-border" onClick={() => carouselApi?.scrollPrev()}>
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button variant="outline" size="icon" className="h-8 w-8 rounded-full bg-background/50 backdrop-blur-sm border-border" onClick={() => carouselApi?.scrollNext()}>
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
          <Carousel setApi={setCarouselApi} opts={{ align: 'start', loop: true }} className="w-full">
            <CarouselContent className="-ml-3">
              {activeAccounts.map((acc, i) => {
                const gradient = gradientPresets[i % gradientPresets.length];
                const AccIcon = typeIcons[acc.type] || Wallet;
                return (
                  <CarouselItem key={acc.id} className="pl-3 basis-1/2 md:basis-1/3 xl:basis-1/4">
                    <div
                      className="relative h-[190px] rounded-2xl p-4 text-white flex flex-col justify-between overflow-hidden"
                      style={{ background: `linear-gradient(135deg, ${acc.color || gradient[0]}, ${acc.color ? acc.color + 'cc' : gradient[1]}, ${acc.color ? acc.color + '99' : gradient[2]})` }}
                    >
                      <div className="absolute -top-6 -right-6 w-24 h-24 rounded-full bg-white/10" />
                      <div className="absolute -bottom-4 -left-4 w-16 h-16 rounded-full bg-white/5" />
                      <AccIcon className="relative z-10 w-6 h-6 text-white/60" />
                      <div className="relative z-10">
                        <p className="text-[10px] text-white/60 uppercase tracking-wider mb-0.5">{typeLabels[acc.type] || acc.type}</p>
                        <p className="text-sm font-semibold text-white/90 truncate">{acc.name}</p>
                        <p className="text-lg font-bold tracking-tight mt-1">{showValues ? formatCurrency(Number(acc.balance)) : '••••'}</p>
                      </div>
                    </div>
                  </CarouselItem>
                );
              })}
            </CarouselContent>
          </Carousel>
        </motion.div>
      </div>

      {/* ROW 2: Cartões de Crédito */}
      {activeCards.length > 0 ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {activeCards.map((card, i) => {
            const cardMonth = getCardMonth(card.id);
            const invoiceTotal = getCardInvoice(card.id, cardMonth);
            const usagePercent = Number(card.card_limit) > 0 ? Math.min((invoiceTotal / Number(card.card_limit)) * 100, 100) : 0;
            const cardTxs = getCardTxsForMonth(card.id, cardMonth);
            const status = getInvoiceStatus(card, cardMonth);
            const installmentTxs = cardTxs.filter((t: any) => t.total_installments && t.total_installments > 1);
            return (
              <motion.div key={card.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 + i * 0.05 }} className={`${C} overflow-hidden`}>
                <div className="p-5 text-white relative overflow-hidden" style={{ background: `linear-gradient(135deg, ${card.color}, ${card.color}aa)` }}>
                  <div className="absolute -top-8 -right-8 w-36 h-36 rounded-full bg-white/10" />
                  <div className="absolute -bottom-6 -left-6 w-24 h-24 rounded-full bg-white/5" />
                  <div className="relative z-10 flex justify-between items-start mb-6">
                    <div>
                      <p className="text-xs text-white/60 uppercase tracking-widest">{card.brand || 'CARTÃO'}</p>
                      <p className="font-bold text-lg mt-1">{card.name}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button onClick={() => setDeleteId(card.id)} className="p-1.5 rounded-lg hover:bg-white/15 transition-colors"><Trash2 className="w-4 h-4 text-white/60" /></button>
                      <CardIcon className="w-8 h-8 text-white/30" />
                    </div>
                  </div>
                  <p className="relative z-10 text-white/70 text-sm tracking-[0.3em]">•••• •••• •••• {card.last_digits || '0000'}</p>
                  <div className="relative z-10 flex justify-between text-xs text-white/50 mt-3">
                    <span>Fecha dia {card.closing_day}</span>
                    <span>Vence dia {card.due_day}</span>
                  </div>
                </div>
                <div className="p-5">
                  <div className="flex items-center justify-between mb-4">
                    <button onClick={() => navigateCardMonth(card.id, -1)} className="p-1.5 rounded-lg hover:bg-secondary transition-colors"><ChevronLeft className="w-4 h-4 text-muted-foreground" /></button>
                    <div className="text-center">
                      <span className="text-sm font-semibold capitalize">{cardMonth.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}</span>
                      <span className={`ml-2 text-[10px] px-2 py-0.5 rounded-full font-medium ${status.color}`}>{status.label}</span>
                    </div>
                    <button onClick={() => navigateCardMonth(card.id, 1)} className="p-1.5 rounded-lg hover:bg-secondary transition-colors"><ChevronRight className="w-4 h-4 text-muted-foreground" /></button>
                  </div>
                  <div className="grid grid-cols-3 gap-3 mb-4">
                    <div className="bg-muted/40 rounded-xl p-3 text-center">
                      <p className="text-[10px] text-muted-foreground mb-1">Fatura</p>
                      <p className={`text-sm font-bold ${invoiceTotal > 0 ? 'text-expense' : 'text-foreground'}`}>{showValues ? formatCurrency(invoiceTotal) : '••••'}</p>
                    </div>
                    <div className="bg-muted/40 rounded-xl p-3 text-center">
                      <p className="text-[10px] text-muted-foreground mb-1">Limite</p>
                      <p className="text-sm font-bold text-foreground">{showValues ? formatCurrency(Number(card.card_limit)) : '••••'}</p>
                    </div>
                    <div className="bg-muted/40 rounded-xl p-3 text-center">
                      <p className="text-[10px] text-muted-foreground mb-1">Disponível</p>
                      <p className="text-sm font-bold text-income">{showValues ? formatCurrency(Math.max(0, Number(card.card_limit) - invoiceTotal)) : '••••'}</p>
                    </div>
                  </div>
                  <div className="mb-4">
                    <div className="flex justify-between text-[11px] text-muted-foreground mb-1.5"><span>Uso do limite</span><span>{usagePercent.toFixed(0)}%</span></div>
                    <div className="h-2 bg-secondary rounded-full overflow-hidden">
                      <motion.div initial={{ width: 0 }} animate={{ width: `${usagePercent}%` }} transition={{ duration: 0.8 }}
                        className={`h-full rounded-full ${usagePercent > 80 ? 'bg-expense' : usagePercent > 50 ? 'bg-warning' : 'bg-primary'}`} />
                    </div>
                  </div>
                  {invoiceTotal > 0 && status.label !== 'Paga' && (
                    <Button onClick={() => setShowPayInvoice(card.id)} variant="outline" className="w-full rounded-xl border-primary/30 text-primary hover:bg-primary/10 mb-4">
                      <Banknote className="w-4 h-4 mr-2" /> Pagar Fatura
                    </Button>
                  )}
                  {cardTxs.length > 0 && (
                    <div className="border-t border-border/50 pt-3">
                      <p className="text-xs font-semibold text-muted-foreground mb-2">Lançamentos ({cardTxs.length})</p>
                      <div className="space-y-1 max-h-[160px] overflow-y-auto pr-1">
                        {cardTxs.map((tx: any) => (
                          <div key={tx.id} className="flex items-center justify-between py-1.5">
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="text-sm">{tx.category?.icon || '📦'}</span>
                              <div className="min-w-0">
                                <p className="text-sm font-medium truncate">{tx.description}</p>
                                {tx.total_installments > 1 && <p className="text-[10px] text-muted-foreground">{tx.current_installment}/{tx.total_installments}x</p>}
                              </div>
                            </div>
                            <span className="text-sm font-semibold text-expense shrink-0">-{showValues ? formatCurrency(Number(tx.amount)) : '••••'}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  {installmentTxs.length > 0 && (
                    <div className="border-t border-border/50 pt-3 mt-3">
                      <p className="text-xs font-semibold text-muted-foreground mb-2">Parcelamentos ({installmentTxs.length})</p>
                      {installmentTxs.map((tx: any) => (
                        <div key={tx.id} className="flex items-center justify-between py-1 text-xs">
                          <span className="truncate text-foreground">{tx.description}</span>
                          <span className="text-muted-foreground shrink-0 ml-2">{tx.current_installment}/{tx.total_installments}x</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
      ) : (
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className={`${C} py-12`}>
          <EmptyState icon={CardIcon} title="Nenhum cartão" description="Adicione seus cartões de crédito para acompanhar faturas e limites em um só lugar." actionLabel="Adicionar cartão" onAction={() => setShowAdd(true)} />
        </motion.div>
      )}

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
