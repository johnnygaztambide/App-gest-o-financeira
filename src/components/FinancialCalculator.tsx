import { useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Calculator, Plus, Trash2, ShoppingCart, Check, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useTransactions } from '@/hooks/useTransactions';
import { useAccounts } from '@/hooks/useAccounts';
import { useCategories } from '@/hooks/useCategories';
import { useToast } from '@/hooks/use-toast';
import { formatCurrency } from '@/lib/format';
import { ScrollArea } from '@/components/ui/scroll-area';

interface CalcItem {
  id: string;
  label: string;
  value: number;
}

type CalcOp = '+' | '-' | '*' | '/';

function useCalculator() {
  const [display, setDisplay] = useState('0');
  const [prev, setPrev] = useState<number | null>(null);
  const [op, setOp] = useState<CalcOp | null>(null);
  const [fresh, setFresh] = useState(false);
  const [history, setHistory] = useState<string[]>([]);

  const press = useCallback((key: string) => {
    if (key === 'C') { setDisplay('0'); setPrev(null); setOp(null); setFresh(false); return; }
    if (key === 'CE') { setDisplay(display.slice(0, -1) || '0'); return; }
    if (key === '=') {
      if (prev !== null && op) {
        const curr = parseFloat(display);
        let result = prev;
        if (op === '+') result = prev + curr;
        else if (op === '-') result = prev - curr;
        else if (op === '*') result = prev * curr;
        else if (op === '/') result = curr !== 0 ? prev / curr : 0;
        const r = parseFloat(result.toFixed(8)).toString();
        setHistory(h => [`${prev} ${op} ${curr} = ${r}`, ...h.slice(0, 4)]);
        setDisplay(r);
        setPrev(null); setOp(null); setFresh(true);
      }
      return;
    }
    if (['+', '-', '*', '/'].includes(key)) {
      setPrev(parseFloat(display));
      setOp(key as CalcOp);
      setFresh(true);
      return;
    }
    if (key === '.' && display.includes('.')) return;
    if (fresh || display === '0') { setDisplay(key === '.' ? '0.' : key); setFresh(false); }
    else setDisplay(display + key);
  }, [display, prev, op, fresh]);

  return { display, history, press, currentValue: parseFloat(display) || 0 };
}

function CalcButton({ label, onClick, variant = 'default', span = false }: { label: string; onClick: () => void; variant?: 'default' | 'op' | 'action' | 'equal'; span?: boolean }) {
  const cls = {
    default: 'bg-secondary text-foreground hover:bg-muted',
    op: 'bg-primary/10 text-primary hover:bg-primary/20',
    action: 'bg-muted text-muted-foreground hover:bg-muted/80',
    equal: 'bg-primary text-primary-foreground hover:bg-primary/90',
  }[variant];
  return (
    <button onClick={onClick} className={`${cls} ${span ? 'col-span-2' : ''} rounded-2xl text-base font-semibold h-14 flex items-center justify-center transition-all active:scale-95`}>
      {label}
    </button>
  );
}

export function FinancialCalculator({ onClose }: { onClose?: () => void }) {
  const { display, history, press, currentValue } = useCalculator();
  const { addTransaction } = useTransactions();
  const { accounts } = useAccounts();
  const { categories } = useCategories();
  const { toast } = useToast();

  const [items, setItems] = useState<CalcItem[]>([]);
  const [pendingLabel, setPendingLabel] = useState('');
  const [showAddItem, setShowAddItem] = useState(false);
  const [showRegister, setShowRegister] = useState(false);
  const [registerMode, setRegisterMode] = useState<'single' | 'separate'>('single');
  const [accountId, setAccountId] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [regDate, setRegDate] = useState(new Date().toISOString().split('T')[0]);

  const total = items.reduce((s, i) => s + i.value, 0);
  const expenseCategories = categories.filter(c => c.type === 'expense');

  const handleAddItem = () => {
    if (!pendingLabel || currentValue <= 0) return;
    setItems(prev => [...prev, { id: crypto.randomUUID(), label: pendingLabel, value: currentValue }]);
    setPendingLabel('');
    setShowAddItem(false);
  };

  const handleRegister = async () => {
    if (items.length === 0) return;
    try {
      const groupId = crypto.randomUUID();
      if (registerMode === 'single') {
        await addTransaction.mutateAsync({
          type: 'expense',
          description: items.map(i => i.label).join(', '),
          amount: total,
          date: regDate,
          category_id: categoryId || null,
          account_id: accountId || null,
          paid: true,
          is_recurring: false,
          notes: `Calculadora: ${items.map(i => `${i.label} (${formatCurrency(i.value)})`).join(' + ')}`,
          tags: ['calculadora'],
        });
      } else {
        for (const item of items) {
          await addTransaction.mutateAsync({
            type: 'expense',
            description: item.label,
            amount: item.value,
            date: regDate,
            category_id: categoryId || null,
            account_id: accountId || null,
            paid: true,
            is_recurring: false,
            installment_group_id: groupId,
            tags: ['calculadora'],
          });
        }
      }
      toast({ title: `${items.length} ${items.length === 1 ? 'despesa registrada' : 'despesas registradas'}!` });
      setItems([]);
      setShowRegister(false);
    } catch (e: any) { toast({ title: 'Erro', description: e.message, variant: 'destructive' }); }
  };

  const buttons: { label: string; variant?: 'default' | 'op' | 'action' | 'equal'; span?: boolean }[][] = [
    [{ label: 'C', variant: 'action' }, { label: 'CE', variant: 'action' }, { label: '%', variant: 'action' }, { label: '/', variant: 'op' }],
    [{ label: '7' }, { label: '8' }, { label: '9' }, { label: '*', variant: 'op' }],
    [{ label: '4' }, { label: '5' }, { label: '6' }, { label: '-', variant: 'op' }],
    [{ label: '1' }, { label: '2' }, { label: '3' }, { label: '+', variant: 'op' }],
    [{ label: '0', span: true }, { label: '.', variant: 'default' }, { label: '=', variant: 'equal' }],
  ];

  return (
    <div className="flex flex-col lg:flex-row gap-4 h-full">
      {/* Calculator */}
      <div className="flex-1 bg-card rounded-2xl border border-border p-5 flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Calculator className="w-5 h-5 text-primary" />
            <h2 className="font-display font-semibold text-foreground">Calculadora</h2>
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

        {/* Add item button */}
        {currentValue > 0 && (
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
            {showAddItem ? (
              <div className="flex gap-2">
                <Input
                  value={pendingLabel}
                  onChange={e => setPendingLabel(e.target.value)}
                  placeholder="Nome do item (ex: Arroz)"
                  className="bg-secondary border-0 rounded-xl flex-1"
                  onKeyDown={e => e.key === 'Enter' && handleAddItem()}
                  autoFocus
                />
                <Button onClick={handleAddItem} size="sm" className="rounded-xl px-3"><Check className="w-4 h-4" /></Button>
                <Button onClick={() => setShowAddItem(false)} size="sm" variant="ghost" className="rounded-xl px-3"><X className="w-4 h-4" /></Button>
              </div>
            ) : (
              <Button onClick={() => setShowAddItem(true)} variant="outline" className="w-full rounded-xl">
                <Plus className="w-4 h-4 mr-1.5" /> Adicionar {formatCurrency(currentValue)} à lista
              </Button>
            )}
          </motion.div>
        )}
      </div>

      {/* Item List */}
      <div className="flex-1 bg-card rounded-2xl border border-border p-5 flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShoppingCart className="w-5 h-5 text-primary" />
            <h2 className="font-display font-semibold text-foreground">Lista de Compras</h2>
          </div>
          {items.length > 0 && (
            <button onClick={() => setItems([])} className="text-xs text-muted-foreground hover:text-destructive transition-colors">Limpar</button>
          )}
        </div>

        <ScrollArea className="flex-1 min-h-[200px]">
          {items.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-40 text-center">
              <ShoppingCart className="w-10 h-10 text-muted-foreground/30 mb-3" />
              <p className="text-sm text-muted-foreground">Calcule um valor e clique em<br />"Adicionar à lista"</p>
            </div>
          ) : (
            <div className="space-y-2">
              {items.map(item => (
                <motion.div key={item.id} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} className="flex items-center justify-between bg-secondary rounded-xl px-4 py-3">
                  <span className="text-sm font-medium text-foreground">{item.label}</span>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-foreground">{formatCurrency(item.value)}</span>
                    <button onClick={() => setItems(prev => prev.filter(i => i.id !== item.id))} className="p-1 text-muted-foreground hover:text-destructive transition-colors"><Trash2 className="w-3.5 h-3.5" /></button>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </ScrollArea>

        {items.length > 0 && (
          <div className="space-y-3 pt-3 border-t border-border">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-muted-foreground">{items.length} {items.length === 1 ? 'item' : 'itens'}</span>
              <span className="text-lg font-bold text-foreground">{formatCurrency(total)}</span>
            </div>

            {!showRegister ? (
              <Button onClick={() => setShowRegister(true)} className="w-full rounded-xl">
                Registrar despesa
              </Button>
            ) : (
              <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-3 bg-secondary/50 rounded-2xl p-4">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Registrar como</p>
                <div className="flex gap-2">
                  <button onClick={() => setRegisterMode('single')} className={`flex-1 py-2 rounded-xl text-xs font-medium transition-all ${registerMode === 'single' ? 'bg-primary text-primary-foreground' : 'bg-card border border-border text-muted-foreground'}`}>1 lançamento</button>
                  <button onClick={() => setRegisterMode('separate')} className={`flex-1 py-2 rounded-xl text-xs font-medium transition-all ${registerMode === 'separate' ? 'bg-primary text-primary-foreground' : 'bg-card border border-border text-muted-foreground'}`}>{items.length} lançamentos</button>
                </div>
                <Select value={accountId} onValueChange={setAccountId}>
                  <SelectTrigger className="bg-card border-0 rounded-xl text-sm"><SelectValue placeholder="Conta" /></SelectTrigger>
                  <SelectContent>{accounts.map(a => <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>)}</SelectContent>
                </Select>
                <Select value={categoryId} onValueChange={setCategoryId}>
                  <SelectTrigger className="bg-card border-0 rounded-xl text-sm"><SelectValue placeholder="Categoria (opcional)" /></SelectTrigger>
                  <SelectContent>{expenseCategories.map(c => <SelectItem key={c.id} value={c.id}>{c.icon} {c.name}</SelectItem>)}</SelectContent>
                </Select>
                <Input type="date" value={regDate} onChange={e => setRegDate(e.target.value)} className="bg-card border-0 rounded-xl text-sm" />
                <div className="flex gap-2">
                  <Button onClick={handleRegister} className="flex-1 rounded-xl">Confirmar</Button>
                  <Button onClick={() => setShowRegister(false)} variant="ghost" size="sm" className="rounded-xl"><X className="w-4 h-4" /></Button>
                </div>
              </motion.div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
