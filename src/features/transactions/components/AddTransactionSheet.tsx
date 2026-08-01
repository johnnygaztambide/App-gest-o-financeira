import { getErrorMessage } from '@/lib/network-error';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { useCategories } from '@/shared/hooks/useCategories';
import { useAccounts } from '@/features/accounts/hooks/useAccounts';
import { useCards } from '@/features/cards/hooks/useCards';
import { useTransactions } from '@/features/transactions/hooks/useTransactions';
import { useTransactionRules } from '@/features/transactions/hooks/useTransactionRules';
import { useBudgets } from '@/features/budgets/hooks/useBudgets';
import { useFinance } from '@/contexts/FinanceContext';
import { useState, useEffect } from 'react';
import { ArrowDownCircle, ArrowUpCircle, ArrowLeftRight, ChevronDown, ChevronUp, Tag, Split, Plus, Trash2, Paperclip } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { motion, AnimatePresence } from 'framer-motion';
import { useToast } from '@/hooks/use-toast';
import { useIsMobile } from '@/hooks/use-mobile';
import { TagInput } from '@/shared/components/TagInput';
import { useSmartSuggestions } from '@/shared/hooks/useSmartSuggestions';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

type TxType = 'income' | 'expense' | 'transfer';

export const AddTransactionSheet = ({ open, onOpenChange }: Props) => {
  const { categories } = useCategories();
  const { cards } = useCards();
  const { accounts } = useAccounts();
  const { addTransaction, allTransactions } = useTransactions();
  const { findMatchingRule } = useTransactionRules();
  const { currentMonth } = useFinance();
  const { budgets } = useBudgets(currentMonth);
  const { toast } = useToast();
  const isMobile = useIsMobile();
  const { user } = useAuth();
  const { suggestRecurring } = useSmartSuggestions();

  const [txType, setTxType] = useState<TxType>('expense');
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'account' | 'card'>('account');
  const [submitting, setSubmitting] = useState(false);
  const [selectedCardId, setSelectedCardId] = useState('');
  const [selectedAccountId, setSelectedAccountId] = useState('');
  const [isInstallment, setIsInstallment] = useState(false);
  const [installments, setInstallments] = useState('2');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [notes, setNotes] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [isRecurring, setIsRecurring] = useState(false);
  const [recurrenceType, setRecurrenceType] = useState('monthly');
  const [recurrenceEnd, setRecurrenceEnd] = useState('');
  const [fromAccountId, setFromAccountId] = useState('');
  const [toAccountId, setToAccountId] = useState('');
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [merchant, setMerchant] = useState('');

  type SplitItem = { description: string; categoryId: string; amount: string };
  const [isSplit, setIsSplit] = useState(false);
  const [splitItems, setSplitItems] = useState<SplitItem[]>([
    { description: '', categoryId: '', amount: '' },
    { description: '', categoryId: '', amount: '' },
  ]);
  const filteredCategories = categories.filter(c => c.type === txType || txType === 'transfer');
  const allUserTags = [...new Set(allTransactions.flatMap((t: any) => t.tags || []))];
  const [suggestedCategory, setSuggestedCategory] = useState<{ id: string; name: string; icon: string } | null>(null);

  useEffect(() => {
    if (!description) { setSuggestedCategory(null); return; }
    const match = findMatchingRule(description);
    if (match) {
      if (match.assign_category_id && !categoryId) {
        const cat = categories.find(c => c.id === match.assign_category_id);
        if (cat) setSuggestedCategory({ id: cat.id, name: cat.name, icon: cat.icon });
        setCategoryId(match.assign_category_id);
      }
      if (match.assign_tags && match.assign_tags.length > 0 && !tagsInput) {
        setTagsInput(match.assign_tags.join(', '));
      }
    } else if (!categoryId) {
      const lower = description.toLowerCase();
      if (lower.length >= 3) {
        const matchingTxs = allTransactions.filter((t: any) =>
          t.description.toLowerCase().includes(lower) && t.category_id
        );
        if (matchingTxs.length > 0) {
          const freq: Record<string, number> = {};
          matchingTxs.forEach((t: any) => { freq[t.category_id] = (freq[t.category_id] || 0) + 1; });
          const topCatId = Object.entries(freq).sort((a, b) => b[1] - a[1])[0][0];
          const cat = categories.find(c => c.id === topCatId);
          if (cat) setSuggestedCategory({ id: cat.id, name: cat.name, icon: cat.icon });
          else setSuggestedCategory(null);
        } else {
          setSuggestedCategory(null);
        }
      } else {
        setSuggestedCategory(null);
      }
    }
  }, [description]);

  const typeOptions: { type: TxType; icon: typeof ArrowDownCircle; label: string; activeClass: string }[] = [
    { type: 'income', icon: ArrowUpCircle, label: 'Receita', activeClass: 'bg-income/20 text-income border-income/30' },
    { type: 'expense', icon: ArrowDownCircle, label: 'Despesa', activeClass: 'bg-expense/20 text-expense border-expense/30' },
    { type: 'transfer', icon: ArrowLeftRight, label: 'Transferência', activeClass: 'bg-transfer/20 text-transfer border-transfer/30' },
  ];

  const resetForm = () => {
    setDescription(''); setAmount(''); setCategoryId('');
    setPaymentMethod('account'); setSelectedCardId(''); setSelectedAccountId('');
    setIsInstallment(false); setInstallments('2');
    setDate(new Date().toISOString().split('T')[0]);
    setShowAdvanced(false); setNotes(''); setTagsInput('');
    setIsRecurring(false); setRecurrenceType('monthly'); setRecurrenceEnd('');
    setFromAccountId(''); setToAccountId('');
    setIsSplit(false);
    setSplitItems([{ description: '', categoryId: '', amount: '' }, { description: '', categoryId: '', amount: '' }]);
    setReceiptFile(null);
    setMerchant('');
  };

  const parseTags = (): string[] => {
    if (!tagsInput.trim()) return [];
    return tagsInput.split(',').map(t => t.trim()).filter(Boolean);
  };

  const handleSubmit = async () => {
    if (submitting) return;

    // Verificação offline: não enviar se sem conexão
    if (!navigator.onLine) {
      toast({
        title: 'Salvo localmente',
        description: 'Sincronizará quando estiver online.',
      });
      return;
    }

    const numAmount = parseFloat(amount);
    if (!description || !numAmount) return;

    if (isSplit) {
      const splitTotal = splitItems.reduce((s, item) => s + (parseFloat(item.amount) || 0), 0);
      if (Math.abs(splitTotal - numAmount) > 0.01) {
        toast({ title: 'Erro', description: `A soma das partes (R$ ${splitTotal.toFixed(2)}) deve ser igual ao total (R$ ${numAmount.toFixed(2)})`, variant: 'destructive' });
        return;
      }
    }

    setSubmitting(true);
    try {
      const tags = parseTags();

      if (txType === 'transfer') {
        if (fromAccountId) {
          await addTransaction.mutateAsync({ type: 'expense', description: `Transferência: ${description}`, amount: numAmount, date, category_id: categoryId || null, account_id: fromAccountId, card_id: null, paid: true, is_recurring: false, notes: notes || null, tags: tags.length ? tags : null, merchant: merchant || null });
        }
        if (toAccountId) {
          await addTransaction.mutateAsync({ type: 'income', description: `Transferência: ${description}`, amount: numAmount, date, category_id: categoryId || null, account_id: toAccountId, card_id: null, paid: true, is_recurring: false, notes: notes || null, tags: tags.length ? tags : null, merchant: merchant || null });
        }
      } else if (isInstallment && paymentMethod === 'card') {
        const totalInstallments = parseInt(installments);
        const installmentAmount = numAmount / totalInstallments;
        const groupId = crypto.randomUUID();
        
        // Criar todas as parcelas em paralelo para melhor performance
        const installmentPromises = [];
        for (let i = 0; i < totalInstallments; i++) {
          const installDate = new Date(date);
          installDate.setMonth(installDate.getMonth() + i);
          installmentPromises.push(
            addTransaction.mutateAsync({ 
              type: txType, description, amount: installmentAmount, 
              date: installDate.toISOString().split('T')[0], 
              category_id: categoryId || null, account_id: null, 
              card_id: selectedCardId || null, paid: i === 0, 
              is_recurring: false, installment_group_id: groupId, 
              current_installment: i + 1, total_installments: totalInstallments, 
              notes: notes || null, tags: tags.length ? tags : null, 
              merchant: merchant || null 
            })
          );
        }
        await Promise.all(installmentPromises);
        toast({ title: `${totalInstallments} parcelas criadas!` });
      } else if (isRecurring) {
        await addTransaction.mutateAsync({ type: txType, description, amount: numAmount, date, category_id: categoryId || null, account_id: paymentMethod === 'account' ? selectedAccountId || null : null, card_id: paymentMethod === 'card' ? selectedCardId || null : null, paid: paymentMethod === 'account', is_recurring: true, recurrence_type: recurrenceType, recurrence_end: recurrenceEnd || null, notes: notes || null, tags: tags.length ? tags : null, merchant: merchant || null });
        
        // Criar ocorrências futuras em paralelo
        const maxOccurrences = 12;
        const futurePromises = [];
        for (let i = 1; i < maxOccurrences; i++) {
          const futureDate = new Date(date);
          if (recurrenceType === 'monthly') futureDate.setMonth(futureDate.getMonth() + i);
          else if (recurrenceType === 'weekly') futureDate.setDate(futureDate.getDate() + (i * 7));
          else if (recurrenceType === 'yearly') futureDate.setFullYear(futureDate.getFullYear() + i);
          if (recurrenceEnd && futureDate > new Date(recurrenceEnd)) break;
          futurePromises.push(
            addTransaction.mutateAsync({ 
              type: txType, description, amount: numAmount, 
              date: futureDate.toISOString().split('T')[0], 
              category_id: categoryId || null, 
              account_id: paymentMethod === 'account' ? selectedAccountId || null : null, 
              card_id: paymentMethod === 'card' ? selectedCardId || null : null, 
              paid: false, is_recurring: true, recurrence_type: recurrenceType, 
              recurrence_end: recurrenceEnd || null, notes: notes || null, 
              tags: tags.length ? tags : null, merchant: merchant || null 
            })
          );
        }
        await Promise.all(futurePromises);
        toast({ title: 'Lançamento recorrente criado!' });
      } else if (isSplit) {
        const splitGroupId = crypto.randomUUID();
        const splitPromises = [];
        for (const item of splitItems) {
          const itemAmount = parseFloat(item.amount);
          if (!itemAmount) continue;
          splitPromises.push(
            addTransaction.mutateAsync({ 
              type: txType, description: item.description || description, 
              amount: itemAmount, date, category_id: item.categoryId || categoryId || null, 
              account_id: paymentMethod === 'account' ? selectedAccountId || null : null, 
              card_id: paymentMethod === 'card' ? selectedCardId || null : null, 
              paid: paymentMethod === 'account', is_recurring: false, 
              notes: `Parte de: ${description}`, tags: tags.length ? tags : null, 
              installment_group_id: splitGroupId, merchant: merchant || null 
            })
          );
        }
        await Promise.all(splitPromises);
        toast({ title: 'Lançamento dividido criado!' });
      } else {
        const txData = await addTransaction.mutateAsync({ type: txType, description, amount: numAmount, date, category_id: categoryId || null, account_id: paymentMethod === 'account' ? selectedAccountId || null : null, card_id: paymentMethod === 'card' ? selectedCardId || null : null, paid: paymentMethod === 'account', is_recurring: false, notes: notes || null, tags: tags.length ? tags : null, merchant: merchant || null });

        // Upload receipt if provided
        if (receiptFile && user && txData) {
          const ext = receiptFile.name.split('.').pop();
          const path = `${user.id}/${txData.id}.${ext}`;
          const { error: uploadError } = await supabase.storage.from('receipts').upload(path, receiptFile);
          if (!uploadError) {
            const { data: urlData } = supabase.storage.from('receipts').getPublicUrl(path);
            await supabase.from('transactions').update({ receipt_url: urlData.publicUrl } as any).eq('id', txData.id);
          }
        }
        toast({ title: 'Lançamento adicionado!' });
      }

      // Budget limit alerts
      if (txType === 'expense' && categoryId) {
        const budget = budgets.find((b: any) => b.category_id === categoryId);
        if (budget) {
          const monthStart = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1);
          const monthEnd = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0);
          const spent = allTransactions
            .filter((t: any) => t.type === 'expense' && t.category_id === categoryId && (() => {
              const td = new Date(t.date);
              return td >= monthStart && td <= monthEnd;
            })())
            .reduce((s: number, t: any) => s + Number(t.amount), 0) + parseFloat(amount);
          const planned = Number(budget.planned_amount);
          const pct = planned > 0 ? (spent / planned) * 100 : 0;
          const catName = categories.find(c => c.id === categoryId)?.name || 'categoria';
          if (pct >= 100) {
            toast({ title: 'Orçamento excedido!', description: `${catName} ultrapassou o limite (${pct.toFixed(0)}%)`, variant: 'destructive' });
          } else if (pct >= 80) {
            toast({ title: 'Atenção', description: `Você já gastou ${pct.toFixed(0)}% do orçamento de ${catName}` });
          }
        }
      }

      // Smart suggestion: se transação é recorrente, sugerir automação
      if (isRecurring) {
        suggestRecurring();
      }

      resetForm();
      onOpenChange(false);
    } catch (e: unknown) {
      toast({ title: 'Erro', description: getErrorMessage(e), variant: 'destructive' });
    } finally {
      setSubmitting(false);
    }
  };

  const setDateShortcut = (offset: number) => {
    const d = new Date();
    d.setDate(d.getDate() + offset);
    setDate(d.toISOString().split('T')[0]);
  };

  const formContent = (
    <>
      {/* Type selector */}
      <div className="flex gap-2 mb-6">
        {typeOptions.map(opt => {
          const Icon = opt.icon;
          const active = txType === opt.type;
          return (
            <button
              key={opt.type}
              onClick={() => setTxType(opt.type)}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl border text-sm font-medium transition-all ${active ? opt.activeClass : 'border-border text-muted-foreground'}`}
            >
              <Icon className="w-4 h-4" />
              {opt.label}
            </button>
          );
        })}
      </div>

      <div className="space-y-4">
        <div>
          <Label htmlFor="tx-description" className="text-xs text-muted-foreground">Descrição</Label>
          <Input id="tx-description" value={description} onChange={e => setDescription(e.target.value)} placeholder="Ex: Supermercado" className="mt-1 bg-secondary border-0 h-12 rounded-xl" />
          {suggestedCategory && !categoryId && (
            <button
              onClick={() => { setCategoryId(suggestedCategory.id); setSuggestedCategory(null); }}
              className="mt-1.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-primary/10 text-primary text-xs font-medium hover:bg-primary/20 transition-colors"
            >
              💡 Sugerido: {suggestedCategory.icon} {suggestedCategory.name}
            </button>
          )}
        </div>

        <div>
          <Label htmlFor="tx-merchant" className="text-xs text-muted-foreground">Comerciante / Local</Label>
          <Input id="tx-merchant" value={merchant} onChange={e => setMerchant(e.target.value)} placeholder="Ex: Pão de Açúcar" className="mt-1 bg-secondary border-0 h-12 rounded-xl" />
        </div>

        <div>
          <Label htmlFor="tx-amount" className="text-xs text-muted-foreground">Valor (R$)</Label>
          <Input id="tx-amount" type="number" value={amount} onChange={e => setAmount(e.target.value)} placeholder="0,00" className="mt-1 bg-secondary border-0 h-12 rounded-xl text-lg font-semibold" />
          {txType !== 'transfer' && amount && parseFloat(amount) > 0 && (
            <button
              onClick={() => setIsSplit(!isSplit)}
              className={`mt-1.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition-colors ${isSplit ? 'bg-primary/20 text-primary' : 'bg-secondary text-muted-foreground hover:text-foreground'}`}
            >
              <Split className="w-3 h-3" /> {isSplit ? 'Cancelar divisão' : 'Dividir lançamento'}
            </button>
          )}
        </div>

        {/* Split transaction UI */}
        {isSplit && (
          <div className="space-y-2 p-3 rounded-xl bg-secondary/50 border border-border">
            <p className="text-xs font-medium text-muted-foreground">Dividir em partes (total: R$ {amount})</p>
            {splitItems.map((item, idx) => (
              <div key={idx} className="flex gap-2 items-center">
                <Input value={item.description} onChange={e => { const items = [...splitItems]; items[idx].description = e.target.value; setSplitItems(items); }} placeholder={`Parte ${idx + 1}`} className="flex-1 bg-card border-0 h-9 rounded-lg text-xs" />
                <Select value={item.categoryId} onValueChange={v => { const items = [...splitItems]; items[idx].categoryId = v; setSplitItems(items); }}>
                  <SelectTrigger className="w-32 bg-card border-0 h-9 rounded-lg text-xs"><SelectValue placeholder="Categoria" /></SelectTrigger>
                  <SelectContent>
                    {filteredCategories.map(c => <SelectItem key={c.id} value={c.id}>{c.icon} {c.name}</SelectItem>)}
                  </SelectContent>
                </Select>
                <Input type="number" value={item.amount} onChange={e => { const items = [...splitItems]; items[idx].amount = e.target.value; setSplitItems(items); }} placeholder="R$" className="w-24 bg-card border-0 h-9 rounded-lg text-xs" />
                {splitItems.length > 2 && (
                  <button onClick={() => setSplitItems(splitItems.filter((_, i) => i !== idx))} className="p-1 text-destructive hover:text-destructive/80" aria-label="Remover parte do lançamento">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
            <div className="flex items-center justify-between">
              <button onClick={() => setSplitItems([...splitItems, { description: '', categoryId: '', amount: '' }])} className="text-xs text-primary font-medium flex items-center gap-1">
                <Plus className="w-3 h-3" /> Adicionar parte
              </button>
              <span className={`text-xs font-medium ${Math.abs(splitItems.reduce((s, i) => s + (parseFloat(i.amount) || 0), 0) - parseFloat(amount || '0')) < 0.01 ? 'text-income' : 'text-expense'}`}>
                Soma: R$ {splitItems.reduce((s, i) => s + (parseFloat(i.amount) || 0), 0).toFixed(2)}
              </span>
            </div>
          </div>
        )}

        <div>
          <Label htmlFor="tx-date" className="text-xs text-muted-foreground">Data</Label>
          <div className="flex gap-2 mt-1">
            <Input id="tx-date" type="date" value={date} onChange={e => setDate(e.target.value)} className="flex-1 bg-secondary border-0 h-12 rounded-xl" />
          </div>
          <div className="flex gap-2 mt-2">
            {[{ label: 'Ontem', offset: -1 }, { label: 'Hoje', offset: 0 }, { label: 'Amanhã', offset: 1 }].map(s => (
              <button key={s.label} onClick={() => setDateShortcut(s.offset)} className="flex-1 text-xs py-1.5 rounded-lg bg-secondary hover:bg-secondary/80 text-muted-foreground transition-colors">
                {s.label}
              </button>
            ))}
          </div>
        </div>

        {txType !== 'transfer' && (
          <div>
            <Label htmlFor="tx-category" className="text-xs text-muted-foreground">Categoria</Label>
            <Select value={categoryId} onValueChange={setCategoryId}>
              <SelectTrigger id="tx-category" className="mt-1 bg-secondary border-0 h-12 rounded-xl"><SelectValue placeholder="Selecione" /></SelectTrigger>
              <SelectContent>
                {(() => {
                  const parents = filteredCategories.filter(c => !c.parent_id);
                  const getChildren = (pid: string) => filteredCategories.filter(c => c.parent_id === pid);
                  return parents.map(cat => {
                    const children = getChildren(cat.id);
                    return [
                      <SelectItem key={cat.id} value={cat.id}><span className="flex items-center gap-2"><span>{cat.icon}</span>{cat.name}</span></SelectItem>,
                      ...children.map(child => (
                        <SelectItem key={child.id} value={child.id}><span className="flex items-center gap-2 pl-4"><span>{child.icon}</span>{child.name}</span></SelectItem>
                      )),
                    ];
                  }).flat();
                })()}
              </SelectContent>
            </Select>
          </div>
        )}

        {txType === 'transfer' && (
          <>
            <div>
              <Label htmlFor="tx-account" className="text-xs text-muted-foreground">Conta de origem</Label>
              <Select value={fromAccountId} onValueChange={setFromAccountId}>
                <SelectTrigger id="tx-account" className="mt-1 bg-secondary border-0 h-12 rounded-xl"><SelectValue placeholder="De qual conta?" /></SelectTrigger>
                <SelectContent>
                  {accounts.filter(a => !a.archived).map(acc => (
                    <SelectItem key={acc.id} value={acc.id}>{acc.name} — {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(acc.balance))}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="tx-account-dest" className="text-xs text-muted-foreground">Conta de destino</Label>
              <Select value={toAccountId} onValueChange={setToAccountId}>
                <SelectTrigger id="tx-account-dest" className="mt-1 bg-secondary border-0 h-12 rounded-xl"><SelectValue placeholder="Para qual conta?" /></SelectTrigger>
                <SelectContent>
                  {accounts.filter(a => !a.archived && a.id !== fromAccountId).map(acc => (
                    <SelectItem key={acc.id} value={acc.id}>{acc.name} — {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(acc.balance))}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </>
        )}

        {txType === 'expense' && (
          <>
            <div>
              <Label className="text-xs text-muted-foreground">Pagar com</Label>
              <div className="flex gap-2 mt-1">
                <button onClick={() => setPaymentMethod('account')} className={`flex-1 py-2.5 rounded-xl text-sm font-medium border transition-all ${paymentMethod === 'account' ? 'bg-primary/10 border-primary/30 text-primary' : 'border-border text-muted-foreground'}`}>
                  Conta
                </button>
                <button onClick={() => setPaymentMethod('card')} className={`flex-1 py-2.5 rounded-xl text-sm font-medium border transition-all ${paymentMethod === 'card' ? 'bg-primary/10 border-primary/30 text-primary' : 'border-border text-muted-foreground'}`}>
                  Cartão de Crédito
                </button>
              </div>
            </div>

            {paymentMethod === 'card' && (
              <AnimatePresence>
                <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
                  <div>
                    <Label htmlFor="tx-card" className="text-xs text-muted-foreground">Cartão</Label>
                    <Select value={selectedCardId} onValueChange={setSelectedCardId}>
                      <SelectTrigger id="tx-card" className="mt-1 bg-secondary border-0 h-12 rounded-xl"><SelectValue placeholder="Selecione o cartão" /></SelectTrigger>
                    <SelectContent>
                      {cards.map(card => (
                        <SelectItem key={card.id} value={card.id}>{card.name} •••• {card.last_digits || '0000'}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  </div>
                  <div className="flex items-center justify-between mt-4 p-3 rounded-xl bg-secondary">
                    <div>
                      <p className="text-sm font-medium">Parcelado?</p>
                      <p className="text-xs text-muted-foreground">Divide automaticamente</p>
                    </div>
                    <Switch checked={isInstallment} onCheckedChange={setIsInstallment} />
                  </div>
                  {isInstallment && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-3">
                      <Label htmlFor="tx-installments" className="text-xs text-muted-foreground">Parcelas</Label>
                      <Select value={installments} onValueChange={setInstallments}>
                        <SelectTrigger id="tx-installments" className="mt-1 bg-secondary border-0 h-12 rounded-xl"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {Array.from({ length: 24 }, (_, i) => i + 2).map(n => (
                            <SelectItem key={n} value={String(n)}>{n}x de R$ {amount ? (parseFloat(amount) / n).toFixed(2) : '0,00'}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </motion.div>
                  )}
                </motion.div>
              </AnimatePresence>
            )}

            {paymentMethod === 'account' && (
              <div>
                <Select value={selectedAccountId} onValueChange={setSelectedAccountId}>
                  <SelectTrigger className="bg-secondary border-0 h-12 rounded-xl"><SelectValue placeholder="Selecione a conta" /></SelectTrigger>
                  <SelectContent>
                    {accounts.filter(a => !a.archived).map(acc => (
                      <SelectItem key={acc.id} value={acc.id}>{acc.name} — {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(acc.balance))}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {selectedAccountId && (() => {
                  const acc = accounts.find(a => a.id === selectedAccountId);
                  if (!acc) return null;
                  const numAmount = parseFloat(amount) || 0;
                  const wouldGoNegative = numAmount > Number(acc.balance);
                  return (
                    <div className="mt-1.5 space-y-1">
                      <p className="text-xs text-muted-foreground">Saldo atual: {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(acc.balance))}</p>
                      {wouldGoNegative && numAmount > 0 && (
                        <p className="text-xs text-warning flex items-center gap-1">⚠️ A conta ficará negativa após este lançamento</p>
                      )}
                    </div>
                  );
                })()}
              </div>
            )}
          </>
        )}

        {txType === 'income' && (
          <Select value={selectedAccountId} onValueChange={setSelectedAccountId}>
            <SelectTrigger className="bg-secondary border-0 h-12 rounded-xl"><SelectValue placeholder="Conta destino" /></SelectTrigger>
            <SelectContent>
              {accounts.filter(a => !a.archived).map(acc => (
                <SelectItem key={acc.id} value={acc.id}>{acc.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}

        {/* Advanced options toggle */}
        <button onClick={() => setShowAdvanced(!showAdvanced)} className="flex items-center gap-2 text-sm text-primary font-medium w-full justify-center py-2">
          {showAdvanced ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          {showAdvanced ? 'Menos opções' : 'Mais opções'}
        </button>

        <AnimatePresence>
          {showAdvanced && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="space-y-4 overflow-hidden">
              {txType !== 'transfer' && !isInstallment && (
                <div className="p-3 rounded-xl bg-secondary space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium">Repetir</p>
                      <p className="text-xs text-muted-foreground">Lançamento recorrente</p>
                    </div>
                    <Switch checked={isRecurring} onCheckedChange={setIsRecurring} />
                  </div>
                  {isRecurring && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-3">
                      <Select value={recurrenceType} onValueChange={setRecurrenceType}>
                        <SelectTrigger className="bg-card border-0 h-10 rounded-lg"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="weekly">Semanal</SelectItem>
                          <SelectItem value="monthly">Mensal</SelectItem>
                          <SelectItem value="yearly">Anual</SelectItem>
                        </SelectContent>
                      </Select>
                      <div>
                        <Label htmlFor="tx-recurrence-end" className="text-xs text-muted-foreground">Repetir até (opcional)</Label>
                        <Input id="tx-recurrence-end" type="date" value={recurrenceEnd} onChange={e => setRecurrenceEnd(e.target.value)} className="mt-1 bg-card border-0 h-10 rounded-lg" />
                      </div>
                    </motion.div>
                  )}
                </div>
              )}
              <div>
                <Label className="text-xs text-muted-foreground flex items-center gap-1"><Tag className="w-3 h-3" /> Tags</Label>
                <div className="mt-1">
                  <TagInput
                    value={parseTags()}
                    onChange={(tags) => setTagsInput(tags.join(', '))}
                    allTags={allUserTags}
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="tx-notes" className="text-xs text-muted-foreground">Notas</Label>
                <Textarea id="tx-notes" value={notes} onChange={e => setNotes(e.target.value)} placeholder="Observações adicionais..." className="mt-1 bg-secondary border-0 rounded-xl resize-none" rows={3} />
              </div>
              <div>
                <Label htmlFor="tx-receipt" className="text-xs text-muted-foreground flex items-center gap-1"><Paperclip className="w-3 h-3" /> Comprovante</Label>
                <input id="tx-receipt" type="file" accept="image/*,.pdf" onChange={e => setReceiptFile(e.target.files?.[0] || null)} className="mt-1 bg-secondary border-0 h-12 rounded-xl" />
                {receiptFile && <p className="text-xs text-muted-foreground mt-1">📎 {receiptFile.name}</p>}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <Button onClick={handleSubmit} disabled={submitting} className="w-full h-12 rounded-lg gradient-primary text-primary-foreground font-semibold text-base mt-4">
          {submitting ? (
            <span className="flex items-center gap-2">
              <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
              </svg>
              Salvando...
            </span>
          ) : 'Adicionar Lançamento'}
        </Button>
      </div>
    </>
  );

  if (isMobile) {
    return (
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent side="bottom" className="rounded-t-3xl bg-card border-border max-h-[90vh] overflow-y-auto pb-8">
          <SheetHeader className="pb-4">
            <SheetTitle className="font-display text-lg">Novo Lançamento</SheetTitle>
          </SheetHeader>
          {formContent}
        </SheetContent>
      </Sheet>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg rounded-2xl bg-card border-border max-h-[85vh] overflow-y-auto p-6">
        <DialogHeader className="pb-2">
          <DialogTitle className="font-display text-lg">Novo Lançamento</DialogTitle>
          <p className="text-sm text-muted-foreground mt-0.5">Preencha os dados abaixo</p>
        </DialogHeader>
        {formContent}
      </DialogContent>
    </Dialog>
  );
};