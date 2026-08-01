import { getErrorMessage } from '@/lib/network-error';
import { ResponsiveSheet } from '@/components/ui/responsive-sheet';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useCategories } from '@/shared/hooks/useCategories';
import { useAccounts } from '@/features/accounts/hooks/useAccounts';
import { useCards } from '@/features/cards/hooks/useCards';
import { useTransactions, Transaction } from '@/features/transactions/hooks/useTransactions';
import { useState, useEffect } from 'react';
import { ArrowDownCircle, ArrowUpCircle, ArrowLeftRight, Tag, Split, Plus, Trash2, Upload, ImageIcon, X } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { TagInput } from '@/shared/components/TagInput';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  transaction: Transaction | null;
}

type SplitItem = { description: string; categoryId: string; amount: string };

export const EditTransactionSheet = ({ open, onOpenChange, transaction }: Props) => {
  const { categories } = useCategories();
  const { cards } = useCards();
  const { accounts } = useAccounts();
  const { updateTransaction, addTransaction, deleteTransaction, allTransactions } = useTransactions();
  const { toast } = useToast();
  const allUserTags = [...new Set(allTransactions.flatMap((t: any) => t.tags || []))];

  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [date, setDate] = useState('');
  const [notes, setNotes] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [selectedAccountId, setSelectedAccountId] = useState('');
  const [selectedCardId, setSelectedCardId] = useState('');
  const [receiptUrl, setReceiptUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [merchant, setMerchant] = useState('');
  const [submitting, setSubmitting] = useState(false);
  // Installment dialog
  const [showInstallmentDialog, setShowInstallmentDialog] = useState(false);

  // Split state
  const [isSplit, setIsSplit] = useState(false);
  const [splitItems, setSplitItems] = useState<SplitItem[]>([
    { description: '', categoryId: '', amount: '' },
    { description: '', categoryId: '', amount: '' },
  ]);

  useEffect(() => {
    if (transaction) {
      setDescription(transaction.description);
      setAmount(String(transaction.amount));
      setCategoryId(transaction.category_id || '');
      setDate(transaction.date);
      setNotes(transaction.notes || '');
      setTagsInput(transaction.tags?.join(', ') || '');
      setSelectedAccountId(transaction.account_id || '');
      setSelectedCardId(transaction.card_id || '');
      setReceiptUrl(transaction.receipt_url || null);
      setMerchant((transaction as any).merchant || '');
      setIsSplit(false);
      setSplitItems([{ description: '', categoryId: '', amount: '' }, { description: '', categoryId: '', amount: '' }]);
    }
  }, [transaction]);

  const handleUploadReceipt = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !transaction) return;
    setUploading(true);
    try {
      const ext = file.name.split('.').pop();
      const path = `${transaction.user_id}/${transaction.id}.${ext}`;
      const { error: upErr } = await supabase.storage.from('receipts').upload(path, file, { upsert: true });
      if (upErr) throw upErr;
      const { data: urlData } = supabase.storage.from('receipts').getPublicUrl(path);
      setReceiptUrl(urlData.publicUrl);
      toast({ title: 'Comprovante enviado!' });
    } catch (err: any) {
      toast({ title: 'Erro no upload', description: err.message, variant: 'destructive' });
    }
    setUploading(false);
  };

  if (!transaction) return null;

  const txType = transaction.type;
  const isInstallment = !!transaction.installment_group_id;

  const filteredCategories = categories.filter(c => c.type === txType || txType === 'transfer');

  const parseTags = (): string[] => {
    if (!tagsInput.trim()) return [];
    return tagsInput.split(',').map(t => t.trim()).filter(Boolean);
  };

  const handleSave = async (editAll = false) => {
    if (submitting) return;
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

      if (isSplit) {
        const splitGroupId = crypto.randomUUID();
        await deleteTransaction.mutateAsync(transaction.id);
        for (const item of splitItems) {
          const itemAmount = parseFloat(item.amount);
          if (!itemAmount) continue;
          await addTransaction.mutateAsync({
            type: txType,
            description: item.description || description,
            amount: itemAmount,
            date,
            category_id: item.categoryId || categoryId || null,
            account_id: selectedAccountId || null,
            card_id: selectedCardId || null,
            paid: transaction.paid,
            is_recurring: false,
            notes: `Parte de: ${description}`,
            tags: tags.length ? tags : null,
            installment_group_id: splitGroupId,
          });
        }
        toast({ title: 'Lançamento dividido!' });
        onOpenChange(false);
        return;
      }

      const updates = {
        description,
        amount: numAmount,
        category_id: categoryId || null,
        date,
        notes: notes || null,
        tags: tags.length ? tags : null,
        account_id: selectedAccountId || null,
        card_id: selectedCardId || null,
        receipt_url: receiptUrl || null,
        merchant: merchant || null,
      };

      if (editAll && transaction.installment_group_id) {
        const { supabase } = await import('@/integrations/supabase/client');
        const { error } = await supabase
          .from('transactions')
          .update({
            description: updates.description,
            category_id: updates.category_id,
            notes: updates.notes,
            tags: updates.tags,
          })
          .eq('installment_group_id', transaction.installment_group_id)
          .gte('current_installment', transaction.current_installment || 1);
        if (error) throw error;
      } else {
        await updateTransaction.mutateAsync({ id: transaction.id, ...updates });
      }

      toast({ title: editAll ? 'Parcelas atualizadas!' : 'Lançamento atualizado!' });
      setShowInstallmentDialog(false);
      onOpenChange(false);
    } catch (e: unknown) {
      toast({ title: 'Erro', description: getErrorMessage(e), variant: 'destructive' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = () => {
    if (isSplit) {
      handleSave(false);
    } else if (isInstallment) {
      setShowInstallmentDialog(true);
    } else {
      handleSave(false);
    }
  };

  const typeIcon = txType === 'income' ? ArrowUpCircle : txType === 'transfer' ? ArrowLeftRight : ArrowDownCircle;
  const TypeIcon = typeIcon;
  const typeLabel = txType === 'income' ? 'Receita' : txType === 'transfer' ? 'Transferência' : 'Despesa';
  const typeColor = txType === 'income' ? 'text-income' : txType === 'transfer' ? 'text-transfer' : 'text-expense';

  return (
    <>
      <ResponsiveSheet open={open} onOpenChange={onOpenChange} title="Editar Lançamento">

        <div className={`flex items-center gap-2 mb-6 text-sm font-medium ${typeColor}`}>
          <TypeIcon className="w-4 h-4" />
          {typeLabel}
          {isInstallment && (
            <span className="text-xs bg-secondary px-2 py-0.5 rounded-md text-muted-foreground ml-2">
              Parcela {transaction.current_installment}/{transaction.total_installments}
            </span>
          )}
        </div>

        <div className="space-y-4">
          <div>
            <Label htmlFor="edit-tx-description" className="text-xs text-muted-foreground">Descrição</Label>
            <Input id="edit-tx-description" value={description} onChange={e => setDescription(e.target.value)} className="mt-1 bg-secondary border-0 h-12 rounded-xl" />
          </div>

          <div>
            <Label htmlFor="edit-tx-merchant" className="text-xs text-muted-foreground">Comerciante / Local</Label>
            <Input id="edit-tx-merchant" value={merchant} onChange={e => setMerchant(e.target.value)} placeholder="Ex: Pão de Açúcar" className="mt-1 bg-secondary border-0 h-12 rounded-xl" />
          </div>

          <div>
            <Label htmlFor="edit-tx-amount" className="text-xs text-muted-foreground">Valor (R$)</Label>
            <Input id="edit-tx-amount" type="number" value={amount} onChange={e => setAmount(e.target.value)} className="mt-1 bg-secondary border-0 h-12 rounded-xl text-lg font-semibold" />
            {txType !== 'transfer' && !isInstallment && amount && parseFloat(amount) > 0 && (
              <button
                onClick={() => setIsSplit(!isSplit)}
                className={`mt-1.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition-colors ${isSplit ? 'bg-primary/20 text-primary' : 'bg-secondary text-muted-foreground hover:text-foreground'}`}
              >
                <Split className="w-3 h-3" /> {isSplit ? 'Cancelar divisão' : 'Dividir lançamento'}
              </button>
            )}
          </div>

          {isSplit && (
            <div className="space-y-2 p-3 rounded-xl bg-secondary/50 border border-border">
              <p className="text-xs font-medium text-muted-foreground">Dividir em partes (total: R$ {amount})</p>
              {splitItems.map((item, idx) => (
                <div key={idx} className="flex gap-2 items-center">
                  <Input
                    value={item.description}
                    onChange={e => { const items = [...splitItems]; items[idx].description = e.target.value; setSplitItems(items); }}
                    placeholder={`Parte ${idx + 1}`}
                    aria-label={`Descrição da parte ${idx + 1}`}
                    className="flex-1 bg-card border-0 h-9 rounded-lg text-xs"
                  />
                  <Select value={item.categoryId} onValueChange={v => { const items = [...splitItems]; items[idx].categoryId = v; setSplitItems(items); }}>
                    <SelectTrigger className="w-32 bg-card border-0 h-9 rounded-lg text-xs"><SelectValue placeholder="Categoria" /></SelectTrigger>
                    <SelectContent>
                      {filteredCategories.map(c => <SelectItem key={c.id} value={c.id}>{c.icon} {c.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                  <Input
                    type="number"
                    value={item.amount}
                    onChange={e => { const items = [...splitItems]; items[idx].amount = e.target.value; setSplitItems(items); }}
                    placeholder="R$"
                    aria-label={`Valor da parte ${idx + 1}`}
                    className="w-24 bg-card border-0 h-9 rounded-lg text-xs"
                  />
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
            <Label htmlFor="edit-tx-date" className="text-xs text-muted-foreground">Data</Label>
            <Input id="edit-tx-date" type="date" value={date} onChange={e => setDate(e.target.value)} className="mt-1 bg-secondary border-0 h-12 rounded-xl" />
          </div>

          <div>
            <Label htmlFor="edit-tx-category" className="text-xs text-muted-foreground">Categoria</Label>
            <Select value={categoryId} onValueChange={setCategoryId}>
              <SelectTrigger id="edit-tx-category" className="mt-1 bg-secondary border-0 h-12 rounded-xl">
                <SelectValue placeholder="Selecione" />
              </SelectTrigger>
              <SelectContent>
                {(() => {
                  const parents = filteredCategories.filter(c => !c.parent_id);
                  const getChildren = (pid: string) => filteredCategories.filter(c => c.parent_id === pid);
                  return parents.map(cat => {
                    const children = getChildren(cat.id);
                    return [
                      <SelectItem key={cat.id} value={cat.id}>
                        <span className="flex items-center gap-2">
                          <span>{cat.icon}</span>
                          {cat.name}
                        </span>
                      </SelectItem>,
                      ...children.map(child => (
                        <SelectItem key={child.id} value={child.id}>
                          <span className="flex items-center gap-2 pl-4">
                            <span>{child.icon}</span>
                            {child.name}
                          </span>
                        </SelectItem>
                      )),
                    ];
                  }).flat();
                })()}
              </SelectContent>
            </Select>
          </div>

          {txType !== 'transfer' && (
            <div>
              <Label htmlFor="edit-tx-account" className="text-xs text-muted-foreground">Conta</Label>
              <Select value={selectedAccountId} onValueChange={(v) => setSelectedAccountId(v === '__none__' ? '' : v)}>
                <SelectTrigger id="edit-tx-account" className="mt-1 bg-secondary border-0 h-12 rounded-xl">
                  <SelectValue placeholder="Selecione" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">Nenhuma</SelectItem>
                  {accounts.filter(a => !a.archived).map(acc => (
                    <SelectItem key={acc.id} value={acc.id}>
                      {acc.name} — {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(acc.balance))}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {selectedAccountId && txType === 'expense' && (() => {
                const acc = accounts.find(a => a.id === selectedAccountId);
                if (!acc) return null;
                const numAmount = parseFloat(amount) || 0;
                const wouldGoNegative = numAmount > Number(acc.balance);
                return (
                  <div className="mt-1.5 space-y-1">
                    <p className="text-xs text-muted-foreground">
                      Saldo atual: {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(acc.balance))}
                    </p>
                    {wouldGoNegative && numAmount > 0 && (
                      <p className="text-xs text-warning flex items-center gap-1">
                        ⚠️ A conta ficará negativa após este lançamento
                      </p>
                    )}
                  </div>
                );
              })()}
            </div>
          )}

          {txType === 'expense' && (
            <div>
              <Label htmlFor="edit-tx-card" className="text-xs text-muted-foreground">Cartão</Label>
              <Select value={selectedCardId} onValueChange={(v) => setSelectedCardId(v === '__none__' ? '' : v)}>
                <SelectTrigger id="edit-tx-card" className="mt-1 bg-secondary border-0 h-12 rounded-xl">
                  <SelectValue placeholder="Nenhum" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">Nenhum</SelectItem>
                  {cards.map(card => (
                    <SelectItem key={card.id} value={card.id}>
                      {card.name} •••• {card.last_digits || '0000'}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <div>
            <Label className="text-xs text-muted-foreground flex items-center gap-1">
              <Tag className="w-3 h-3" /> Tags
            </Label>
            <div className="mt-1">
              <TagInput
                value={parseTags()}
                onChange={(tags) => setTagsInput(tags.join(', '))}
                allTags={allUserTags}
              />
            </div>
          </div>

          <div>
            <Label htmlFor="edit-tx-notes" className="text-xs text-muted-foreground">Notas</Label>
            <Textarea id="edit-tx-notes" value={notes} onChange={e => setNotes(e.target.value)} className="mt-1 bg-secondary border-0 rounded-xl resize-none" rows={3} />
          </div>

          {/* Receipt upload */}
          <div>
            <Label className="text-xs text-muted-foreground flex items-center gap-1">
              <ImageIcon className="w-3 h-3" /> Comprovante
            </Label>
            {receiptUrl ? (
              <div className="mt-1 relative inline-block">
                <img src={receiptUrl} alt="Comprovante" className="w-24 h-24 object-cover rounded-xl border" />
                <button onClick={() => setReceiptUrl(null)} className="absolute -top-1 -right-1 bg-destructive text-destructive-foreground rounded-full p-0.5" aria-label="Remover comprovante">
                  <X className="w-3 h-3" />
                </button>
              </div>
            ) : (
              <label className="mt-1 flex items-center gap-2 px-4 py-3 bg-secondary rounded-xl cursor-pointer hover:bg-muted transition-colors">
                <Upload className="w-4 h-4 text-muted-foreground" />
                <span className="text-xs text-muted-foreground">{uploading ? 'Enviando...' : 'Enviar comprovante'}</span>
                <input type="file" accept="image/*" onChange={handleUploadReceipt} className="hidden" disabled={uploading} />
              </label>
            )}
          </div>

          <Button
            onClick={handleSubmit}
            disabled={submitting}
            className="w-full h-12 rounded-lg bg-primary text-primary-foreground font-semibold text-base mt-4"
          >
            {submitting ? (
              <span className="flex items-center gap-2">
                <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
                </svg>
                Salvando...
              </span>
            ) : isSplit ? 'Dividir e Salvar' : 'Salvar Alterações'}
          </Button>
        </div>
      </ResponsiveSheet>

      <Dialog open={showInstallmentDialog} onOpenChange={setShowInstallmentDialog}>
        <DialogContent className="rounded-2xl">
          <DialogHeader>
            <DialogTitle>Editar parcela</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            Esta transação faz parte de um parcelamento ({transaction.current_installment}/{transaction.total_installments}).
            Deseja editar apenas esta parcela ou todas as próximas?
          </p>
          <DialogFooter className="flex gap-2 mt-4">
            <Button variant="outline" onClick={() => { handleSave(false); }} className="flex-1 rounded-xl">
              Apenas esta
            </Button>
            <Button onClick={() => { handleSave(true); }} className="flex-1 rounded-xl">
              Todas as próximas
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};