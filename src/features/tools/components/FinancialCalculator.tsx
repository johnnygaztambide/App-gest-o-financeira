import { getErrorMessage } from '@/lib/network-error';
import { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Calculator, Plus, Trash2, ShoppingCart, Check, X, Minus, ChevronDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useTransactions } from '@/features/transactions/hooks/useTransactions';
import { useAccounts } from '@/features/accounts/hooks/useAccounts';
import { useCategories } from '@/shared/hooks/useCategories';
import { useToast } from '@/hooks/use-toast';
import { formatCurrency } from '@/lib/format';
import { cn } from '@/lib/utils';

// ━━ Types ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
interface CalcItem {
  id: string;
  label: string;
  unitPrice: number;
  quantity: number;
  category_id: string | null;
}

type CalcOp = '+' | '-' | '*' | '/';
type CategoryMode = 'per-item' | 'global';
type SaveMode = 'separate' | 'single';

// ━━ Calculator logic ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
function useCalculator() {
  const [display, setDisplay] = useState('0');
  const [prev, setPrev] = useState<number | null>(null);
  const [op, setOp] = useState<CalcOp | null>(null);
  const [fresh, setFresh] = useState(false);
  const [history, setHistory] = useState<string[]>([]);

  const press = useCallback((key: string) => {
    if (key === 'C') { setDisplay('0'); setPrev(null); setOp(null); setFresh(false); return; }
    if (key === 'CE') { setDisplay(prev => prev.slice(0, -1) || '0'); return; }
    if (key === '%') {
      setDisplay(d => {
        const val = parseFloat(d);
        if (isNaN(val)) return d;
        const result = prev !== null ? (prev * val) / 100 : val / 100;
        setFresh(true);
        return parseFloat(result.toFixed(8)).toString();
      });
      return;
    }
    if (key === '=') {
      if (prev !== null && op) {
        setDisplay(d => {
          const curr = parseFloat(d);
          let result = prev;
          if (op === '+') result = prev + curr;
          else if (op === '-') result = prev - curr;
          else if (op === '*') result = prev * curr;
          else if (op === '/') result = curr !== 0 ? prev / curr : 0;
          const r = parseFloat(result.toFixed(8)).toString();
          setHistory(h => [`${prev} ${op} ${curr} = ${r}`, ...h.slice(0, 4)]);
          setPrev(null); setOp(null); setFresh(true);
          return r;
        });
      }
      return;
    }
    if (['+', '-', '*', '/'].includes(key)) {
      setDisplay(d => { setPrev(parseFloat(d)); setOp(key as CalcOp); setFresh(true); return d; });
      return;
    }
    if (key === '.' ) {
      setDisplay(d => { if (d.includes('.')) return d; return (fresh || d === '0') ? '0.' : d + '.'; });
      setFresh(false);
      return;
    }
    setDisplay(d => (fresh || d === '0') ? key : d + key);
    setFresh(false);
  }, [prev, op, fresh]);

  return { display, history, press, currentValue: parseFloat(display) || 0 };
}

// ━━ CalcButton ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
function CalcButton({ label, onClick, variant = 'default', span = false }: {
  label: string; onClick: () => void; variant?: 'default' | 'op' | 'action' | 'equal'; span?: boolean;
}) {
  const cls = {
    default: 'bg-secondary text-foreground hover:bg-muted',
    op: 'bg-primary/10 text-primary hover:bg-primary/20',
    action: 'bg-muted text-muted-foreground hover:bg-muted/80',
    equal: 'bg-primary text-primary-foreground hover:bg-primary/90',
  }[variant];
  return (
    <button
      onClick={onClick}
      className={cn(cls, span && 'col-span-2', 'rounded-2xl text-base font-semibold h-14 flex items-center justify-center transition-all active:scale-95')}
    >
      {label}
    </button>
  );
}

// ━━ Main Component ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
export function FinancialCalculator({ onClose }: { onClose?: () => void }) {
  const { display, history, press, currentValue } = useCalculator();
  const { addTransaction } = useTransactions();
  const { accounts } = useAccounts();
  const { categories } = useCategories();
  const { toast } = useToast();

  const [items, setItems] = useState<CalcItem[]>([]);
  const [categoryMode, setCategoryMode] = useState<CategoryMode>('per-item');
  const [globalCategoryId, setGlobalCategoryId] = useState('');
  const [showAddItem, setShowAddItem] = useState(false);
  const [pendingLabel, setPendingLabel] = useState('');
  const [pendingQty, setPendingQty] = useState(1);
  const [pendingCatId, setPendingCatId] = useState('');
  const [showCheckout, setShowCheckout] = useState(false);
  const [accountId, setAccountId] = useState('');
  const [regDate, setRegDate] = useState(new Date().toISOString().split('T')[0]);
  const [saveMode, setSaveMode] = useState<SaveMode>('separate');

  const expenseCategories = categories.filter(c => c.type === 'expense');
  const total = items.reduce((s, i) => s + i.unitPrice * i.quantity, 0);

  // ━━ Helpers ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  const getCat = (id: string | null) => categories.find(c => c.id === id);

  const handleAddItem = () => {
    if (!pendingLabel.trim() || currentValue <= 0) return;
    setItems(prev => [...prev, {
      id: crypto.randomUUID(),
      label: pendingLabel.trim(),
      unitPrice: currentValue,
      quantity: pendingQty,
      category_id: pendingCatId || null,
    }]);
    setPendingLabel(''); setPendingQty(1); setPendingCatId('');
    setShowAddItem(false);
  };

  const updateQty = (id: string, delta: number) => {
    setItems(prev => prev.map(it =>
      it.id === id ? { ...it, quantity: Math.max(1, it.quantity + delta) } : it
    ));
  };

  const updateItemCat = (id: string, catId: string) => {
    setItems(prev => prev.map(it => it.id === id ? { ...it, category_id: catId || null } : it));
  };

  const removeItem = (id: string) => setItems(prev => prev.filter(i => i.id !== id));

  // ━━ Category summary for checkout ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  const categorySummary = (() => {
    const map = new Map<string, { name: string; icon: string; total: number; count: number }>();
    items.forEach(item => {
      const effectiveCatId = categoryMode === 'global' ? (globalCategoryId || null) : item.category_id;
      const cat = getCat(effectiveCatId ?? '');
      const key = effectiveCatId ?? '__none__';
      const existing = map.get(key) ?? { name: cat?.name ?? 'Sem categoria', icon: cat?.icon ?? '🛒', total: 0, count: 0 };
      map.set(key, { ...existing, total: existing.total + item.unitPrice * item.quantity, count: existing.count + 1 });
    });
    return Array.from(map.values());
  })();

  // ━━ Save ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  const handleSave = async () => {
    if (items.length === 0) return;
    try {
      if (saveMode === 'separate') {
        for (const item of items) {
          const effectiveCatId = categoryMode === 'global' ? (globalCategoryId || null) : item.category_id;
          await addTransaction.mutateAsync({
            type: 'expense',
            description: item.label,
            amount: item.unitPrice * item.quantity,
            date: regDate,
            category_id: effectiveCatId || null,
            account_id: accountId || null,
            paid: true,
            is_recurring: false,
            notes: item.quantity > 1 ? `${item.quantity}x R$ ${item.unitPrice.toFixed(2)}` : undefined,
            tags: ['calculadora'],
          });
        }
      } else {
        const catId = categoryMode === 'global' ? (globalCategoryId || null) : null;
        await addTransaction.mutateAsync({
          type: 'expense',
          description: items.map(i => i.label).join(', '),
          amount: total,
          date: regDate,
          category_id: catId,
          account_id: accountId || null,
          paid: true,
          is_recurring: false,
          notes: items.map(i => `${i.label}${i.quantity > 1 ? ` x ${i.quantity}` : ''} (${formatCurrency(i.unitPrice * i.quantity)})`).join(' + '),
          tags: ['calculadora'],
        });
      }
      toast({ title: `✅ ${items.length} ${items.length === 1 ? 'item registrado' : 'itens registrados'}!` });
      setItems([]); setShowCheckout(false);
    } catch (e: unknown) {
      toast({ title: 'Erro', description: getErrorMessage(e), variant: 'destructive' });
    }
  };

  const buttons: { label: string; variant?: 'default' | 'op' | 'action' | 'equal'; span?: boolean }[][] = [
    [{ label: 'C', variant: 'action' }, { label: 'CE', variant: 'action' }, { label: '%', variant: 'action' }, { label: '/', variant: 'op' }],
    [{ label: '7' }, { label: '8' }, { label: '9' }, { label: '*', variant: 'op' }],
    [{ label: '4' }, { label: '5' }, { label: '6' }, { label: '-', variant: 'op' }],
    [{ label: '1' }, { label: '2' }, { label: '3' }, { label: '+', variant: 'op' }],
    [{ label: '0', span: true }, { label: '.', variant: 'default' }, { label: '=', variant: 'equal' }],
  ];

  return (
    <div className="flex flex-col lg:flex-row gap-4">

      {/* ━━ Left: Calculator ━━ */}
      <div className="flex-1 bg-card rounded-2xl border border-border p-5 flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Calculator className="w-5 h-5 text-primary" />
            <h2 className="font-display font-semibold">Calculadora</h2>
          </div>
          {onClose && <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground"><X className="w-4 h-4" /></button>}
        </div>

        {/* Display */}
        <div className="bg-secondary rounded-2xl p-4 text-right">
          <div className="min-h-[40px] space-y-0.5 mb-2">
            {history.slice(0, 3).map((h, i) => (
              <p key={i} className="text-xs text-muted-foreground truncate opacity-60">{h}</p>
            ))}
          </div>
          <p className="text-4xl font-bold text-foreground truncate">{display}</p>
        </div>

        {/* Buttons */}
        <div className="grid grid-cols-4 gap-2 flex-1">
          {buttons.flatMap((row, ri) =>
            row.map(btn => (
              <CalcButton key={`${ri}-${btn.label}`} label={btn.label} onClick={() => press(btn.label)} variant={btn.variant} span={btn.span} />
            ))
          )}
        </div>

        {/* Add item form */}
        <AnimatePresence mode="wait">
          {currentValue > 0 && (
            <motion.div key="add-area" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 4 }}>
              {showAddItem ? (
                <div className="bg-secondary/60 rounded-2xl p-3 space-y-2">
                  <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-widest">
                    Adicionar {formatCurrency(currentValue)} x {pendingQty} = <span className="text-foreground">{formatCurrency(currentValue * pendingQty)}</span>
                  </p>
                  {/* Name */}
                  <Input
                    value={pendingLabel}
                    onChange={e => setPendingLabel(e.target.value)}
                    placeholder="Nome do produto (ex: Arroz)"
                    className="bg-background border-0 rounded-xl h-10"
                    onKeyDown={e => e.key === 'Enter' && handleAddItem()}
                    autoFocus
                  />
                  <div className="flex gap-2">
                    {/* Quantity control */}
                    <div className="flex items-center gap-1 bg-background rounded-xl px-2 h-10 shrink-0">
                      <button onClick={() => setPendingQty(q => Math.max(1, q - 1))} className="w-7 h-7 rounded-lg hover:bg-muted flex items-center justify-center text-muted-foreground">
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-6 text-center text-sm font-bold">{pendingQty}</span>
                      <button onClick={() => setPendingQty(q => q + 1)} className="w-7 h-7 rounded-lg hover:bg-muted flex items-center justify-center text-muted-foreground">
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {/* Category (only if per-item mode) */}
                    {categoryMode === 'per-item' && (
                      <Select value={pendingCatId} onValueChange={setPendingCatId}>
                        <SelectTrigger className="flex-1 bg-background border-0 rounded-xl h-10 text-sm">
                          <SelectValue placeholder="Categoria" />
                        </SelectTrigger>
                        <SelectContent>
                          {expenseCategories.map(c => (
                            <SelectItem key={c.id} value={c.id}>{c.icon} {c.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}

                    {/* Confirm / Cancel */}
                    <button onClick={handleAddItem} className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center text-primary-foreground shrink-0">
                      <Check className="w-4 h-4" />
                    </button>
                    <button onClick={() => { setShowAddItem(false); setPendingLabel(''); setPendingQty(1); setPendingCatId(''); }}
                      className="w-10 h-10 rounded-xl bg-muted flex items-center justify-center text-muted-foreground shrink-0">
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  onClick={() => setShowAddItem(true)}
                  className="w-full h-12 rounded-xl border-2 border-dashed border-primary/30 text-primary text-sm font-medium hover:bg-primary/5 hover:border-primary/60 transition-all flex items-center justify-center gap-2"
                >
                  <Plus className="w-4 h-4" />
                  Adicionar {formatCurrency(currentValue)} à lista
                </button>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* ━━ Right: Shopping List ━━ */}
      <div className="flex-1 bg-card rounded-2xl border border-border p-5 flex flex-col gap-4">

        {/* Header + category mode toggle */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShoppingCart className="w-5 h-5 text-primary" />
              <h2 className="font-display font-semibold">Lista de Compras</h2>
            </div>
            {items.length > 0 && (
              <button onClick={() => { setItems([]); setShowCheckout(false); }} className="text-xs text-muted-foreground hover:text-destructive transition-colors">
                Limpar
              </button>
            )}
          </div>

          {/* Category mode toggle */}
          <div className="flex rounded-xl bg-secondary p-1 gap-1">
            {(['per-item', 'global'] as const).map(mode => (
              <button
                key={mode}
                onClick={() => setCategoryMode(mode)}
                className={cn(
                  'flex-1 py-1.5 rounded-lg text-xs font-medium transition-all',
                  categoryMode === mode ? 'bg-background text-foreground ' : 'text-muted-foreground'
                )}
              >
                {mode === 'per-item' ? '🐷️ Categoria por item' : '📝 Uma categoria só'}
              </button>
            ))}
          </div>

          {/* Global category picker */}
          {categoryMode === 'global' && (
            <Select value={globalCategoryId} onValueChange={setGlobalCategoryId}>
              <SelectTrigger className="bg-secondary border-0 rounded-xl h-10 text-sm">
                <SelectValue placeholder="Selecione a categoria para todos" />
              </SelectTrigger>
              <SelectContent>
                {expenseCategories.map(c => (
                  <SelectItem key={c.id} value={c.id}>{c.icon} {c.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>

        {/* Items */}
        <div className="flex-1 overflow-y-auto space-y-2 min-h-[120px]">
          {items.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-32 text-center gap-2">
              <ShoppingCart className="w-10 h-10 text-muted-foreground/20" />
              <p className="text-sm text-muted-foreground">Digite um valor e clique<br />em "Adicionar à lista"</p>
            </div>
          ) : (
            <AnimatePresence>
              {items.map(item => {
                const cat = getCat(item.category_id ?? '');
                const itemTotal = item.unitPrice * item.quantity;
                return (
                  <motion.div
                    key={item.id}
                    initial={{ opacity: 0, x: 12 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -12 }}
                    className="bg-secondary rounded-xl px-3 py-2.5 space-y-2"
                  >
                    <div className="flex items-center gap-2">
                      {/* Qty controls */}
                      <div className="flex items-center gap-0.5 shrink-0">
                        <button onClick={() => updateQty(item.id, -1)} className="w-6 h-6 rounded-lg hover:bg-muted flex items-center justify-center text-muted-foreground">
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-5 text-center text-xs font-bold text-foreground">{item.quantity}</span>
                        <button onClick={() => updateQty(item.id, +1)} className="w-6 h-6 rounded-lg hover:bg-muted flex items-center justify-center text-muted-foreground">
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>

                      <span className="flex-1 text-sm font-medium text-foreground truncate">
                        {item.label}
                        {item.quantity > 1 && (
                          <span className="text-muted-foreground text-xs ml-1">
                            x {item.quantity} ({formatCurrency(item.unitPrice)}/un)
                          </span>
                        )}
                      </span>

                      <span className="text-sm font-bold text-foreground shrink-0">{formatCurrency(itemTotal)}</span>

                      <button onClick={() => removeItem(item.id)} className="p-1 text-muted-foreground hover:text-destructive transition-colors shrink-0">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {/* Per-item category selector */}
                    {categoryMode === 'per-item' && (
                      <Select value={item.category_id ?? ''} onValueChange={v => updateItemCat(item.id, v)}>
                        <SelectTrigger className="h-8 bg-background/60 border-0 rounded-lg text-xs">
                          <SelectValue placeholder="Sem categoria">
                            {cat ? `${cat.icon} ${cat.name}` : '🛒 Sem categoria'}
                          </SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          {expenseCategories.map(c => (
                            <SelectItem key={c.id} value={c.id}>{c.icon} {c.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  </motion.div>
                );
              })}
            </AnimatePresence>
          )}
        </div>

        {/* Footer: total + checkout */}
        {items.length > 0 && (
          <div className="space-y-3 pt-3 border-t border-border">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">{items.length} {items.length === 1 ? 'item' : 'itens'} · {items.reduce((s, i) => s + i.quantity, 0)} unidades</span>
              <span className="text-xl font-bold text-foreground">{formatCurrency(total)}</span>
            </div>

            {!showCheckout ? (
              <Button onClick={() => setShowCheckout(true)} className="w-full rounded-xl h-11">
                <ShoppingCart className="w-4 h-4 mr-2" /> Finalizar compra
              </Button>
            ) : (
              <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-3">

                {/* Category summary */}
                <div className="bg-muted/60 rounded-xl p-3 space-y-1.5">
                  <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-widest mb-2">Resumo por categoria</p>
                  {categorySummary.map((g, i) => (
                    <div key={i} className="flex items-center justify-between text-sm">
                      <span className="text-foreground">{g.icon} {g.name} <span className="text-muted-foreground text-xs">({g.count} {g.count === 1 ? 'item' : 'itens'})</span></span>
                      <span className="font-semibold">{formatCurrency(g.total)}</span>
                    </div>
                  ))}
                  <div className="flex items-center justify-between text-sm font-bold pt-1 border-t border-border mt-1">
                    <span>Total</span>
                    <span>{formatCurrency(total)}</span>
                  </div>
                </div>

                {/* Account + date */}
                <div className="grid grid-cols-2 gap-2">
                  <Select value={accountId} onValueChange={setAccountId}>
                    <SelectTrigger className="bg-secondary border-0 rounded-xl h-10 text-sm">
                      <SelectValue placeholder="Conta" />
                    </SelectTrigger>
                    <SelectContent>{accounts.map(a => <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>)}</SelectContent>
                  </Select>
                  <Input type="date" value={regDate} onChange={e => setRegDate(e.target.value)} className="bg-secondary border-0 rounded-xl h-10 text-sm" />
                </div>

                {/* Save mode */}
                <div className="flex gap-2">
                  {(['separate', 'single'] as const).map(m => (
                    <button
                      key={m}
                      onClick={() => setSaveMode(m)}
                      className={cn(
                        'flex-1 py-2 rounded-xl text-xs font-medium transition-all border',
                        saveMode === m ? 'bg-primary text-primary-foreground border-transparent' : 'bg-card border-border text-muted-foreground'
                      )}
                    >
                      {m === 'separate' ? `💡 ${items.length} lançamentos` : '📝 1 lançamento'}
                    </button>
                  ))}
                </div>

                {/* Confirm */}
                <div className="flex gap-2">
                  <Button onClick={handleSave} disabled={addTransaction.isPending} className="flex-1 rounded-xl h-11">
                    {addTransaction.isPending ? 'Salvando...' : 'Confirmar'}
                  </Button>
                  <button onClick={() => setShowCheckout(false)} className="w-11 h-11 rounded-xl bg-muted flex items-center justify-center text-muted-foreground">
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </motion.div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

