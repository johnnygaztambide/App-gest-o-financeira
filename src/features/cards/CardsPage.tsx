import { getErrorMessage } from '@/lib/network-error';
import { useCards } from '@/features/cards/hooks/useCards';
import { useTransactions } from '@/features/transactions/hooks/useTransactions';
import { useAccounts } from '@/features/accounts/hooks/useAccounts';
import { useProfile } from '@/shared/hooks/useProfile';
import { useFinance } from '@/contexts/FinanceContext';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  Banknote,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Edit3,
  Landmark,
  MoreHorizontal,
  Plus,
  ReceiptText,
  RefreshCw,
  ShieldCheck,
  Trash2,
  WalletCards,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ResponsiveSheet } from '@/components/ui/responsive-sheet';
import { useMemo, useState } from 'react';
import { useToast } from '@/hooks/use-toast';
import { Skeleton } from '@/components/ui/skeleton';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useQuery } from '@tanstack/react-query';
import { ConfirmDeleteDialog } from '@/shared/components/ConfirmDeleteDialog';
import { EmptyState } from '@/shared/components/EmptyState';
import { formatCurrency } from '@/lib/format';
import { cn } from '@/lib/utils';

const cardShell = 'rounded-[22px] bg-card text-card-foreground border border-border/60 shadow-none';
const innerPanel = 'rounded-2xl bg-muted/45';

const brandLabels: Record<string, string> = {
  visa: 'VISA',
  mastercard: 'Mastercard',
  elo: 'ELO',
  other: 'CARD',
};

const fallbackWalletCards = [
  { id: 'demo-1', name: 'Nubank', brand: 'visa', last_digits: '2684', card_limit: 12850, color: '#10261b', closing_day: 3, due_day: 10 },
  { id: 'demo-2', name: 'Inter', brand: 'mastercard', last_digits: '1040', card_limit: 3140, color: '#1f7a46', closing_day: 5, due_day: 12 },
  { id: 'demo-3', name: 'Infinite', brand: 'visa', last_digits: '9000', card_limit: 4150, color: '#25a456', closing_day: 7, due_day: 15 },
];

const fadeUp = (delay = 0) => ({
  initial: { opacity: 0, y: 14 },
  animate: { opacity: 1, y: 0 },
  transition: { delay, duration: 0.35, ease: 'easeOut' },
});

const maskValue = '••••••';

const getReadableTextColor = (hex?: string | null) => {
  if (!hex || !hex.startsWith('#')) return '#ffffff';
  const normalized = hex.replace('#', '');
  const r = parseInt(normalized.substring(0, 2), 16);
  const g = parseInt(normalized.substring(2, 4), 16);
  const b = parseInt(normalized.substring(4, 6), 16);
  return (r * 299 + g * 587 + b * 114) / 1000 > 145 ? '#1d1d1f' : '#ffffff';
};

const CardsPage = () => {
  const { cards, isLoading, isError: cardsError, refetch: cardsRefetch, addCard, updateCard, deleteCard } = useCards();
  const { currentMonth } = useFinance();
  const { user } = useAuth();
  const { allTransactions, addTransaction } = useTransactions(currentMonth);
  const { accounts } = useAccounts();
  const { profile } = useProfile();
  const { toast } = useToast();
  const showValues = !(profile?.hide_values);

  const [showEditor, setShowEditor] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showPayInvoice, setShowPayInvoice] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [activeCardId, setActiveCardId] = useState<string | null>(null);
  const [payAccountId, setPayAccountId] = useState('');
  const [payPartialAmount, setPayPartialAmount] = useState('');
  const [name, setName] = useState('');
  const [lastDigits, setLastDigits] = useState('');
  const [brand, setBrand] = useState('visa');
  const [limit, setLimit] = useState('');
  const [closingDay, setClosingDay] = useState('3');
  const [dueDay, setDueDay] = useState('10');
  const [color, setColor] = useState('#25a456');
  const [cardMonths, setCardMonths] = useState<Record<string, Date>>({});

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

  const activeCards = useMemo(() => cards.filter((card) => !card.archived), [cards]);
  const activeAccounts = useMemo(() => accounts.filter((account) => !account.archived), [accounts]);
  const selectedCard = activeCards.find((card) => card.id === activeCardId) || activeCards[0] || null;
  const visualCards = activeCards.length > 0 ? activeCards : fallbackWalletCards;

  const getCardMonth = (cardId: string) => cardMonths[cardId] || currentMonth;

  const navigateCardMonth = (cardId: string, delta: number) => {
    setCardMonths((prev) => {
      const current = prev[cardId] || currentMonth;
      return { ...prev, [cardId]: new Date(current.getFullYear(), current.getMonth() + delta, 1) };
    });
  };

  const getCardInvoice = (cardId: string, month: Date) => {
    const m = month.getMonth();
    const y = month.getFullYear();
    return allTransactions
      .filter((tx) => {
        if (tx.type !== 'expense' || tx.card_id !== cardId) return false;
        const date = new Date(`${tx.date}T00:00:00`);
        return date.getMonth() === m && date.getFullYear() === y;
      })
      .reduce((sum: number, tx: any) => sum + Number(tx.amount), 0);
  };

  const getCardTxsForMonth = (cardId: string, month: Date) => {
    const m = month.getMonth();
    const y = month.getFullYear();
    return allTransactions.filter((tx) => {
      if (tx.card_id !== cardId || tx.type !== 'expense') return false;
      const date = new Date(`${tx.date}T00:00:00`);
      return date.getMonth() === m && date.getFullYear() === y;
    });
  };

  const getInvoiceStatus = (card: any, month: Date) => {
    const now = new Date();
    const m = month.getMonth() + 1;
    const y = month.getFullYear();
    const paid = invoicePayments.some((payment: any) => payment.card_id === card.id && payment.month === m && payment.year === y);
    if (paid) return { label: 'Paga', tone: 'text-[#168a55] bg-[#e8f7ef]' };
    if (y > now.getFullYear() || (y === now.getFullYear() && m > now.getMonth() + 1)) return { label: 'Aberta', tone: 'text-[#2f68b8] bg-[#e9f1ff]' };
    const closingDate = new Date(y, m - 1, card.closing_day);
    if (now >= closingDate) return { label: 'Fechada', tone: 'text-[#b77912] bg-[#fff6dd]' };
    return { label: 'Aberta', tone: 'text-[#2f68b8] bg-[#e9f1ff]' };
  };

  const selectedMonth = selectedCard ? getCardMonth(selectedCard.id) : currentMonth;
  const selectedInvoice = selectedCard ? getCardInvoice(selectedCard.id, selectedMonth) : 0;
  const selectedTxs = selectedCard ? getCardTxsForMonth(selectedCard.id, selectedMonth) : [];
  const selectedStatus = selectedCard ? getInvoiceStatus(selectedCard, selectedMonth) : null;
  const selectedLimit = selectedCard ? Number(selectedCard.card_limit || 0) : 0;
  const selectedUsagePct = selectedLimit > 0 ? Math.min((selectedInvoice / selectedLimit) * 100, 100) : 0;
  const totalInvoice = activeCards.reduce((sum, card) => sum + getCardInvoice(card.id, currentMonth), 0);
  const totalLimit = activeCards.reduce((sum, card) => sum + Number(card.card_limit || 0), 0);
  const totalUsagePct = totalLimit > 0 ? Math.min((totalInvoice / totalLimit) * 100, 100) : 0;
  const availableLimit = Math.max(0, totalLimit - totalInvoice);

  const resetEditor = () => {
    setEditingId(null);
    setName('');
    setLastDigits('');
    setBrand('visa');
    setLimit('');
    setClosingDay('3');
    setDueDay('10');
    setColor('#25a456');
  };

  const openCreate = () => {
    resetEditor();
    setShowEditor(true);
  };

  const openEdit = (card: any) => {
    setEditingId(card.id);
    setName(card.name || '');
    setLastDigits(card.last_digits || '');
    setBrand(card.brand || 'visa');
    setLimit(String(card.card_limit || ''));
    setClosingDay(String(card.closing_day || 3));
    setDueDay(String(card.due_day || 10));
    setColor(card.color || '#25a456');
    setShowEditor(true);
  };

  const handleSaveCard = async () => {
    if (!name.trim()) return;
    const payload = {
      name,
      last_digits: lastDigits,
      brand,
      card_limit: parseFloat(limit) || 0,
      closing_day: parseInt(closingDay),
      due_day: parseInt(dueDay),
      color,
    };

    try {
      if (editingId) {
        await updateCard.mutateAsync({ id: editingId, ...payload });
        toast({ title: 'Cartão atualizado!' });
      } else {
        await addCard.mutateAsync(payload);
        toast({ title: 'Cartão adicionado!' });
      }
      setShowEditor(false);
      resetEditor();
    } catch (error: unknown) {
      toast({ title: 'Erro', description: getErrorMessage(error), variant: 'destructive' });
    }
  };

  const handlePayInvoice = async () => {
    if (!showPayInvoice || !payAccountId) return;
    const card = cards.find((item) => item.id === showPayInvoice);
    const cardMonth = getCardMonth(showPayInvoice);
    const invoiceTotal = getCardInvoice(showPayInvoice, cardMonth);
    const payAmount = payPartialAmount ? parseFloat(payPartialAmount) : invoiceTotal;
    if (payAmount <= 0 || payAmount > invoiceTotal) {
      toast({ title: 'Valor inválido', variant: 'destructive' });
      return;
    }

    try {
      await addTransaction.mutateAsync({
        type: 'expense',
        description: `Pagamento fatura ${card?.name || 'Cartão'}${payAmount < invoiceTotal ? ' (parcial)' : ''}`,
        amount: payAmount,
        date: new Date().toISOString().split('T')[0],
        account_id: payAccountId,
        card_id: null,
        category_id: null,
        paid: true,
        is_recurring: false,
      });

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
      setShowPayInvoice(null);
      setPayAccountId('');
      setPayPartialAmount('');
    } catch (error: unknown) {
      toast({ title: 'Erro', description: getErrorMessage(error), variant: 'destructive' });
    }
  };

  if (isLoading) {
    return (
      <div className="-m-4 min-h-screen bg-background p-4 md:-m-6 md:p-6">
        <Skeleton className="mb-5 h-20 rounded-[22px]" />
        <Skeleton className="h-[420px] rounded-[22px]" />
      </div>
    );
  }

  if (cardsError || invoiceError) {
    return (
      <div className="-m-4 min-h-screen bg-background p-6 md:-m-6">
        <div className="mx-auto flex max-w-2xl flex-col items-center justify-center gap-4 rounded-[22px] bg-card px-6 py-20 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#fff0ef]">
            <AlertTriangle className="h-8 w-8 text-[#e03131]" />
          </div>
          <h3 className="text-lg font-semibold">Ops, algo deu errado ao carregar seus cartões.</h3>
          <p className="max-w-sm text-sm text-[#68708a]">Não foi possível buscar seus dados. Verifique sua conexão e tente novamente.</p>
          <Button onClick={() => cardsRefetch()} variant="outline" className="rounded-full">
            <RefreshCw className="mr-2 h-4 w-4" /> Tentar novamente
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="-m-4 min-h-screen bg-background p-4 text-foreground md:-m-6 md:p-6">
      <motion.header {...fadeUp()} className="mb-6">
        <div>
          <h1 className="text-[34px] font-semibold leading-tight tracking-normal text-foreground">Cartões</h1>
          <p className="mt-2 text-[15px] text-[#6d6d6d]">Carteira digital para gerenciar limites, faturas e lançamentos.</p>
        </div>
      </motion.header>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[420px_1fr]">
        <motion.section {...fadeUp(0.04)} className="overflow-hidden rounded-[28px] bg-[radial-gradient(circle_at_76%_6%,rgba(142,226,176,.28),transparent_30%),linear-gradient(160deg,#2fb66a_0%,#218a4e_46%,#145c34_100%)] p-5 text-white shadow-none">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-xl font-semibold">My cards</h2>
              <p className="text-sm text-white/70">{activeCards.length > 0 ? `${activeCards.length} cartões ativos` : 'Carteira demonstrativa'}</p>
            </div>
            <button onClick={openCreate} className="flex h-10 items-center gap-2 rounded-full bg-white/18 px-4 text-sm font-medium backdrop-blur">
              <Plus className="h-4 w-4" /> Add new
            </button>
          </div>

          <div className="relative mx-auto h-[300px] max-w-[390px]">
            {visualCards.slice(0, 3).map((card: any, index) => {
              const isReal = activeCards.length > 0;
              const isFront = index === 0;
              const invoice = isReal ? getCardInvoice(card.id, currentMonth) : Number(card.card_limit);
              const cardText = getReadableTextColor(isFront ? '#10261b' : card.color);
              const stackTop = isFront ? 96 : index === 1 ? 54 : 18;
              const stackHeight = isFront ? 188 : 132;
              const stackWidth = isFront ? '100%' : index === 1 ? '92%' : '78%';
              const stackLeft = isFront ? '0%' : index === 1 ? '4%' : '11%';
              return (
                <button
                  key={card.id}
                  onClick={() => isReal && setActiveCardId(card.id)}
                  className="absolute rounded-[18px] p-5 text-left transition-transform hover:-translate-y-1"
                  style={{
                    top: stackTop,
                    left: stackLeft,
                    zIndex: isFront ? 30 : 20 - index,
                    width: stackWidth,
                    height: stackHeight,
                    background: isFront
                      ? 'linear-gradient(135deg, #10261b 0%, #163823 58%, #1f5b36 100%)'
                      : index === 1
                        ? 'linear-gradient(135deg, rgba(24,96,55,.96) 0%, rgba(37,164,86,.82) 100%)'
                        : 'linear-gradient(135deg, rgba(86,178,125,.92) 0%, rgba(142,226,176,.74) 100%)',
                    color: cardText,
                    clipPath: isFront ? undefined : 'polygon(0 24%, 34% 24%, 40% 0, 62% 0, 68% 24%, 100% 24%, 100% 100%, 0 100%)',
                    boxShadow: isFront ? '0 22px 44px rgba(9, 38, 25, .36)' : '0 14px 26px rgba(9, 38, 25, .20)',
                  }}
                >
                  {!isFront && (
                    <div className="flex items-center justify-between pt-7 text-sm font-semibold text-white/66">
                      <span className="flex items-center gap-2">
                        {index === 1 && (
                          <span className="flex -space-x-2">
                            <i className="h-5 w-5 rounded-full bg-[#e73d34]" />
                            <i className="h-5 w-5 rounded-full bg-[#f4b12e]" />
                          </span>
                        )}
                        {index !== 1 && brandLabels[card.brand || 'other']}
                      </span>
                      <span>{showValues ? formatCurrency(invoice) : maskValue}</span>
                    </div>
                  )}

                  {isFront && (
                    <>
                      <div className="flex items-start justify-between">
                        <div>
                          <p className="text-2xl font-bold tracking-wide">{brandLabels[card.brand || 'other']}</p>
                          <p className="mt-2 text-sm text-white/60">{card.name}</p>
                        </div>
                        <div className="grid h-12 w-14 grid-cols-2 grid-rows-3 gap-0.5 rounded-lg bg-[#d9d4cc] p-2 opacity-90">
                          <span className="rounded-sm bg-[#9f9a91]" />
                          <span className="rounded-sm bg-[#f0ede7]" />
                          <span className="col-span-2 rounded-sm bg-[#b9b4ac]" />
                          <span className="rounded-sm bg-[#f0ede7]" />
                          <span className="rounded-sm bg-[#9f9a91]" />
                        </div>
                      </div>
                      <div className="mt-11">
                        <p className="text-sm text-white/70">Balance</p>
                        <div className="mt-1 flex items-end justify-between gap-4">
                          <p className="text-[34px] font-semibold leading-none">{showValues ? formatCurrency(invoice) : maskValue}</p>
                          <span className="rounded-lg bg-[#145c34] px-3 py-1.5 text-sm font-semibold text-[#6cffaa]">↑ 3,52%</span>
                        </div>
                      </div>
                      <p className="mt-4 text-sm tracking-[0.28em] text-white/45">•••• •••• •••• {card.last_digits || '0000'}</p>
                    </>
                  )}
                </button>
              );
            })}
          </div>
        </motion.section>

        <div className="space-y-5">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {[
              { label: 'Fatura atual', value: totalInvoice, icon: ReceiptText, color: totalInvoice > 0 ? '#e03131' : 'currentColor' },
              { label: 'Limite total', value: totalLimit, icon: ShieldCheck, color: 'currentColor' },
              { label: 'Disponível', value: availableLimit, icon: WalletCards, color: '#1fa463' },
            ].map(({ label, value, icon: Icon, color }, index) => (
              <motion.div key={label} {...fadeUp(0.08 + index * 0.03)} className={cn(cardShell, 'p-4')}>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">{label}</span>
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-muted/70">
                    <Icon className="h-4 w-4" style={{ color }} />
                  </span>
                </div>
                <p className={cn('mt-4 text-[26px] font-semibold leading-none', color === 'currentColor' && 'text-foreground')} style={color === 'currentColor' ? undefined : { color }}>{showValues ? formatCurrency(value) : maskValue}</p>
              </motion.div>
            ))}
          </div>

          <motion.section {...fadeUp(0.12)} className={cn(cardShell, 'p-5')}>
            <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <div>
                <h2 className="text-xl font-semibold">{selectedCard ? selectedCard.name : 'Gestão de cartões'}</h2>
                <p className="mt-1 text-sm text-[#747474]">{selectedCard ? `${brandLabels[selectedCard.brand || 'other']} • final ${selectedCard.last_digits || '0000'}` : 'Adicione um cartão para acompanhar faturas.'}</p>
              </div>
              {selectedCard && (
                <div className="flex flex-wrap gap-2">
                  <Button onClick={() => openEdit(selectedCard)} variant="outline" className="h-10 rounded-full border-border bg-card">
                    <Edit3 className="mr-2 h-4 w-4" /> Editar
                  </Button>
                  <Button onClick={() => setDeleteId(selectedCard.id)} variant="outline" className="h-10 rounded-full border-[#ffd7d2] bg-card text-[#e03131] hover:text-[#e03131]">
                    <Trash2 className="mr-2 h-4 w-4" /> Excluir
                  </Button>
                </div>
              )}
            </div>

            {selectedCard ? (
              <>
                <div className="mb-5 flex items-center justify-between rounded-2xl bg-muted/45 p-3">
                  <button onClick={() => navigateCardMonth(selectedCard.id, -1)} className="flex h-9 w-9 items-center justify-center rounded-full bg-background">
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <div className="text-center">
                    <p className="text-sm font-semibold capitalize">{selectedMonth.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}</p>
                    {selectedStatus && <span className={cn('mt-1 inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold', selectedStatus.tone)}>{selectedStatus.label}</span>}
                  </div>
                  <button onClick={() => navigateCardMonth(selectedCard.id, 1)} className="flex h-9 w-9 items-center justify-center rounded-full bg-background">
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                  <InfoTile label="Fatura" value={selectedInvoice} color={selectedInvoice > 0 ? '#e03131' : 'currentColor'} showValues={showValues} />
                  <InfoTile label="Limite" value={selectedLimit} color="currentColor" showValues={showValues} />
                  <InfoTile label="Disponível" value={Math.max(0, selectedLimit - selectedInvoice)} color="#1fa463" showValues={showValues} />
                </div>

                <div className="mt-5">
                  <div className="mb-2 flex justify-between text-sm text-muted-foreground">
                    <span>Uso do limite</span>
                    <span>{selectedUsagePct.toFixed(0)}%</span>
                  </div>
                  <div className="h-3 overflow-hidden rounded-full bg-muted/60">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${selectedUsagePct}%` }}
                      transition={{ duration: 0.8 }}
                      className={cn('h-full rounded-full', selectedUsagePct > 80 ? 'bg-[#e03131]' : selectedUsagePct > 50 ? 'bg-[#f3b92c]' : 'bg-[#279865]')}
                    />
                  </div>
                </div>

                <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
                  <DetailPill icon={CalendarDays} label="Fechamento" value={`Dia ${selectedCard.closing_day}`} />
                  <DetailPill icon={CalendarDays} label="Vencimento" value={`Dia ${selectedCard.due_day}`} />
                  <DetailPill icon={Landmark} label="Pagamento" value={selectedInvoice > 0 ? 'Disponível' : 'Sem fatura'} />
                </div>

                {selectedInvoice > 0 && selectedStatus?.label !== 'Paga' && (
                  <Button onClick={() => setShowPayInvoice(selectedCard.id)} className="mt-5 h-11 w-full rounded-full bg-[#279865] text-white hover:bg-[#218459]">
                    <Banknote className="mr-2 h-4 w-4" /> Pagar fatura
                  </Button>
                )}
              </>
            ) : (
                <div className="flex min-h-[220px] flex-col items-center justify-center rounded-2xl bg-muted/45 px-6 text-center">
                  <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-background">
                    <CreditCard className="h-7 w-7 text-[#279865]" />
                  </div>
                  <h3 className="text-lg font-semibold">Nenhum cartão cadastrado</h3>
                  <p className="mt-2 max-w-sm text-sm text-[#68708a]">Use o botão Add new na carteira digital para criar seu primeiro cartão e começar a gerenciar faturas.</p>
                </div>
            )}
          </motion.section>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-5 xl:grid-cols-[1fr_1.1fr]">
        <motion.section {...fadeUp(0.16)} className={cn(cardShell, 'p-5')}>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold">Lançamentos da fatura</h2>
            <span className="rounded-full bg-muted/45 px-3 py-1 text-xs font-medium text-muted-foreground">{selectedTxs.length} itens</span>
          </div>
          {selectedTxs.length > 0 ? (
            <div className="space-y-2">
              {selectedTxs.slice(0, 10).map((tx: any) => (
                <div key={tx.id} className="flex items-center justify-between gap-3 rounded-2xl bg-muted/45 p-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-background text-base">{tx.category?.icon || '□'}</span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">{tx.description}</p>
                      <p className="text-xs text-[#747474]">
                        {new Date(`${tx.date}T00:00:00`).toLocaleDateString('pt-BR')}
                        {tx.total_installments > 1 ? ` • ${tx.current_installment}/${tx.total_installments}x` : ''}
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 text-sm font-semibold text-[#e03131]">-{showValues ? formatCurrency(Number(tx.amount)) : maskValue}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex h-[260px] items-center justify-center rounded-2xl bg-muted/45 text-sm text-muted-foreground">Sem lançamentos nesta fatura</div>
          )}
        </motion.section>

        <motion.section {...fadeUp(0.18)} className={cn(cardShell, 'p-5')}>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold">Todos os cartões</h2>
            <span className="rounded-full bg-muted/45 px-3 py-1 text-xs font-medium text-muted-foreground">{activeCards.length} ativos</span>
          </div>
          {activeCards.length > 0 ? (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {activeCards.map((card) => {
                const invoice = getCardInvoice(card.id, currentMonth);
                const usage = Number(card.card_limit) > 0 ? Math.min((invoice / Number(card.card_limit)) * 100, 100) : 0;
                return (
                  <button key={card.id} onClick={() => setActiveCardId(card.id)} className={cn('rounded-2xl bg-muted/45 p-4 text-left transition-all hover:bg-card', selectedCard?.id === card.id && 'ring-2 ring-[#25a456]/35')}>
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="text-sm font-semibold">{card.name}</p>
                        <p className="text-xs text-[#747474]">{brandLabels[card.brand || 'other']} • {card.last_digits || '0000'}</p>
                      </div>
                      <MoreHorizontal className="h-4 w-4 text-[#8b8b8b]" />
                    </div>
                    <div className="mt-4 flex items-end justify-between">
                      <div>
                        <p className="text-xs text-[#747474]">Fatura atual</p>
                        <p className="text-base font-semibold text-[#e03131]">{showValues ? formatCurrency(invoice) : maskValue}</p>
                      </div>
                      <span className="text-xs font-semibold text-[#747474]">{usage.toFixed(0)}%</span>
                    </div>
                    <div className="mt-3 h-2 overflow-hidden rounded-full bg-background">
                      <div className="h-full rounded-full bg-[#25a456]" style={{ width: `${usage}%` }} />
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="flex h-[260px] items-center justify-center rounded-2xl bg-muted/45 text-sm text-muted-foreground">
              Nenhum cartão cadastrado ainda.
            </div>
          )}
        </motion.section>
      </div>

      <ResponsiveSheet open={showEditor} onOpenChange={(open) => { setShowEditor(open); if (!open) resetEditor(); }} title={editingId ? 'Editar Cartão' : 'Novo Cartão'}>
        <div className="space-y-4">
          <div className="rounded-2xl bg-muted/45 p-4">
            <div className="rounded-2xl p-5 text-white" style={{ background: `linear-gradient(135deg, ${color}, #10261b)` }}>
              <p className="text-lg font-bold">{brandLabels[brand] || 'CARD'}</p>
              <p className="mt-6 text-2xl font-semibold">{name || 'Nome do cartão'}</p>
              <p className="mt-4 text-sm tracking-[0.28em] text-white/60">•••• •••• •••• {lastDigits || '0000'}</p>
            </div>
          </div>
          <div>
            <Label className="text-xs text-[#747474]">Nome</Label>
            <Input value={name} onChange={(event) => setName(event.target.value)} placeholder="Ex: Nubank" className="mt-1 h-12 rounded-xl border-0 bg-muted/60" />
          </div>
          <div>
            <Label className="text-xs text-[#747474]">Últimos 4 dígitos</Label>
            <Input value={lastDigits} onChange={(event) => setLastDigits(event.target.value)} placeholder="1234" maxLength={4} className="mt-1 h-12 rounded-xl border-0 bg-muted/60" />
          </div>
          <div>
            <Label className="text-xs text-[#747474]">Bandeira</Label>
            <Select value={brand} onValueChange={setBrand}>
              <SelectTrigger className="mt-1 h-12 rounded-xl border-0 bg-muted/60"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="visa">Visa</SelectItem>
                <SelectItem value="mastercard">Mastercard</SelectItem>
                <SelectItem value="elo">Elo</SelectItem>
                <SelectItem value="other">Outro</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs text-[#747474]">Limite (R$)</Label>
            <Input type="number" value={limit} onChange={(event) => setLimit(event.target.value)} placeholder="5000" className="mt-1 h-12 rounded-xl border-0 bg-muted/60" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs text-[#747474]">Fechamento</Label>
              <Input type="number" value={closingDay} onChange={(event) => setClosingDay(event.target.value)} min="1" max="31" className="mt-1 h-12 rounded-xl border-0 bg-muted/60" />
            </div>
            <div>
              <Label className="text-xs text-[#747474]">Vencimento</Label>
              <Input type="number" value={dueDay} onChange={(event) => setDueDay(event.target.value)} min="1" max="31" className="mt-1 h-12 rounded-xl border-0 bg-muted/60" />
            </div>
          </div>
          <div>
            <Label className="text-xs text-[#747474]">Cor</Label>
            <Input type="color" value={color} onChange={(event) => setColor(event.target.value)} className="mt-1 h-12 w-24 rounded-xl" />
          </div>
          <Button onClick={handleSaveCard} disabled={addCard.isPending || updateCard.isPending} className="h-12 w-full rounded-full bg-[#279865] font-semibold text-white hover:bg-[#218459]">
            {addCard.isPending || updateCard.isPending ? 'Salvando...' : editingId ? 'Salvar alterações' : 'Criar cartão'}
          </Button>
        </div>
      </ResponsiveSheet>

      <ResponsiveSheet open={!!showPayInvoice} onOpenChange={() => { setShowPayInvoice(null); setPayAccountId(''); setPayPartialAmount(''); }} title="Pagar Fatura" maxHeight="max-h-[70vh]">
        {showPayInvoice && (() => {
          const invoiceTotal = getCardInvoice(showPayInvoice, getCardMonth(showPayInvoice));
          return (
            <div className="space-y-4">
              <div className="rounded-2xl bg-muted/45 p-5 text-center">
                <p className="text-sm text-[#747474]">Valor da fatura</p>
                <p className="mt-1 text-3xl font-semibold text-[#e03131]">{formatCurrency(invoiceTotal)}</p>
              </div>
              <div>
                <Label className="text-xs text-[#747474]">Valor a pagar (R$) - deixe vazio para pagar total</Label>
                <Input type="number" value={payPartialAmount} onChange={(event) => setPayPartialAmount(event.target.value)} placeholder={String(invoiceTotal)} className="mt-1 h-12 rounded-xl border-0 bg-muted/60" />
                {payPartialAmount && parseFloat(payPartialAmount) < invoiceTotal && (
                  <p className="mt-1 text-xs text-[#b77912]">Pagamento parcial. Restará {formatCurrency(invoiceTotal - parseFloat(payPartialAmount))}</p>
                )}
              </div>
              <div>
                <Label className="text-xs text-[#747474]">Pagar com qual conta?</Label>
                <Select value={payAccountId} onValueChange={setPayAccountId}>
                  <SelectTrigger className="mt-1 h-12 rounded-xl border-0 bg-muted/60"><SelectValue placeholder="Selecione a conta" /></SelectTrigger>
                  <SelectContent>
                    {activeAccounts.map((account) => (
                      <SelectItem key={account.id} value={account.id}>{account.name} - {formatCurrency(Number(account.balance))}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button onClick={handlePayInvoice} disabled={!payAccountId || addTransaction.isPending} className="h-12 w-full rounded-full bg-[#279865] font-semibold text-white hover:bg-[#218459]">
                {addTransaction.isPending ? 'Processando...' : payPartialAmount && parseFloat(payPartialAmount) < invoiceTotal ? 'Pagar parcialmente' : 'Pagar fatura completa'}
              </Button>
            </div>
          );
        })()}
      </ResponsiveSheet>

      <ConfirmDeleteDialog
        open={!!deleteId}
        onOpenChange={() => setDeleteId(null)}
        onConfirm={async () => {
          if (!deleteId) return;
          try {
            await deleteCard.mutateAsync(deleteId);
            toast({ title: 'Cartão removido' });
            if (activeCardId === deleteId) setActiveCardId(null);
          } catch (error: unknown) {
            toast({ title: 'Erro', description: getErrorMessage(error), variant: 'destructive' });
          }
          setDeleteId(null);
        }}
        title="Excluir cartão"
        description="Deseja excluir este cartão? Essa ação não pode ser desfeita."
        isPending={deleteCard.isPending}
      />
    </div>
  );
};

const InfoTile = ({ label, value, color, showValues }: { label: string; value: number; color: string; showValues: boolean }) => (
  <div className={cn(innerPanel, 'p-4')}>
    <p className="text-xs text-muted-foreground">{label}</p>
    <p className={cn('mt-2 text-lg font-semibold', color === 'currentColor' && 'text-foreground')} style={color === 'currentColor' ? undefined : { color }}>{showValues ? formatCurrency(value) : maskValue}</p>
  </div>
);

const DetailPill = ({ icon: Icon, label, value }: { icon: typeof CalendarDays; label: string; value: string }) => (
  <div className="flex items-center gap-3 rounded-2xl bg-muted/45 p-3">
    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-background">
      <Icon className="h-4 w-4 text-muted-foreground" />
    </span>
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="text-sm font-semibold">{value}</p>
    </div>
  </div>
);

export default CardsPage;
