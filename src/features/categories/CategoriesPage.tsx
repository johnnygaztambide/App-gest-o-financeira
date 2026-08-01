import { useState, useMemo } from 'react';
import * as LucideIcons from 'lucide-react';
import {
  Plus, Sprout, Package,
  Pencil, TrendingUp, TrendingDown, MoreHorizontal
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useCategories } from '@/shared/hooks/useCategories';
import { useTransactions } from '@/features/transactions/hooks/useTransactions';
import { useFinance } from '@/contexts/FinanceContext';
import { useDeviceType } from '@/shared/hooks/useDeviceType';
import { Skeleton } from '@/components/ui/skeleton';
import { formatCurrency } from '@/lib/format';
import { CategoryEditSheet } from './components/CategoryEditSheet';
import { cn } from '@/lib/utils';
import type { Category } from '@/shared/hooks/useCategories';

// ── Default templates — always visible as a visual reference / seed ────────────
const DEFAULT_TEMPLATES = [
  { id: '__comida',    name: 'Comida',         icon: 'UtensilsCrossed', color: '#7c3aed', type: 'expense' },
  { id: '__cafe',      name: 'Cafeteria',      icon: 'Coffee',          color: '#db2777', type: 'expense' },
  { id: '__entret',    name: 'Entretenimento', icon: 'Clapperboard',    color: '#2563eb', type: 'expense' },
  { id: '__transp',    name: 'Transporte',     icon: 'Bus',             color: '#0891b2', type: 'expense' },
  { id: '__saude',     name: 'Saúde',          icon: 'HeartPulse',      color: '#059669', type: 'expense' },
  { id: '__mascotas',  name: 'Mascotas',       icon: 'PawPrint',        color: '#16a34a', type: 'expense' },
  { id: '__familia',   name: 'Família',        icon: 'Users',           color: '#dc2626', type: 'expense' },
  { id: '__roupas',    name: 'Roupas',         icon: 'Shirt',           color: '#d97706', type: 'expense' },
];

// ── Safe Lucide icon renderer ─────────────────────────────────────────────────
// Handles: valid Lucide names | emoji chars | lordicon names (lo...) | anything else
function DynIcon({
  name,
  size = 20,
  color,
  className,
}: {
  name: string;
  size?: number;
  color?: string;
  className?: string;
}) {
  // 1. Try exact Lucide match
  const LucideIcon = (LucideIcons as any)[name];
  if (LucideIcon) {
    return (
      <LucideIcon
        style={{ width: size, height: size, color }}
        className={className}
        strokeWidth={1.8}
      />
    );
  }

  // 2. Emoji detection (single grapheme cluster)
  const isEmoji = /\p{Emoji}/u.test(name) && name.length <= 8;
  if (isEmoji) {
    return (
      <span style={{ fontSize: size * 0.85, lineHeight: 1, color }} className={className}>
        {name}
      </span>
    );
  }

  // 3. Anything else (lordicon names like loWallet, unknown) → generic icon
  return (
    <Package
      style={{ width: size, height: size, color }}
      className={className}
      strokeWidth={1.8}
    />
  );
}

// ── Category card component ───────────────────────────────────────────────────
interface CardCat {
  id: string;
  name: string;
  icon: string;
  color: string;
  type: string;
  isReal: boolean;
  raw: Category | null;
}

function CategoryCard({
  cat,
  income,
  expense,
  isTemplate,
  onClick,
}: {
  cat: CardCat;
  income: number;
  expense: number;
  isTemplate: boolean;
  onClick: () => void;
}) {
  const hex = cat.color || '#6366f1';
  const hasData = income > 0 || expense > 0;

  return (
    <motion.button
      whileHover={{ scale: 1.01, y: -1 }}
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
      className={cn(
        'relative w-full flex items-center gap-3 p-4 rounded-lg text-left',
        'border transition-all duration-200 group',
        isTemplate
          ? 'bg-card border-border   opacity-70 hover:opacity-100'
          : 'bg-card border-border  '
      )}
    >
      {/* Left color accent */}
      <div
        className="absolute left-0 inset-y-3 w-[3px] rounded-full"
        style={{ backgroundColor: isTemplate ? hex + '80' : hex }}
      />

      {/* Icon */}
      <div
        className="w-12 h-12 rounded-xl shrink-0 flex items-center justify-center transition-transform group-hover:scale-105"
        style={{ backgroundColor: hex + '15', border: `1px solid ${hex}30` }}
      >
        <DynIcon name={cat.icon} size={22} color={hex} />
      </div>

      {/* Text */}
      <div className="min-w-0 flex-1">
        <p className="text-[15px] font-semibold text-foreground truncate leading-tight">{cat.name}</p>

        <div className="flex items-center gap-2 mt-1 flex-wrap">
          {hasData ? (
            <>
              {income > 0 && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-500 dark:text-emerald-400">
                  <TrendingUp className="w-3.5 h-3.5 shrink-0" />
                  {formatCurrency(income)}
                </span>
              )}
              {expense > 0 && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-500 dark:text-red-400">
                  <TrendingDown className="w-3.5 h-3.5 shrink-0" />
                  {formatCurrency(expense)}
                </span>
              )}
            </>
          ) : (
            <span className="text-xs font-medium text-muted-foreground/70">
              {isTemplate
                ? <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-muted text-muted-foreground/60 text-[11px] font-semibold border border-dashed border-border">Sugestão</span>
                : 'R$ 0,00'}
            </span>
          )}
        </div>
      </div>

      {/* Edit hint */}
      {!isTemplate ? (
        <Pencil className="w-4 h-4 text-muted-foreground/0 group-hover:text-muted-foreground/40 shrink-0 transition-all" />
      ) : (
        <Plus className="w-4 h-4 text-muted-foreground/0 group-hover:text-muted-foreground/40 shrink-0 transition-all" />
      )}
    </motion.button>
  );
}

// ── Desktop analytics panel ───────────────────────────────────────────────────
function DesktopPanel({
  categories,
  categoryTotals,
  overallTotals,
  onEditCat,
  onAdd,
}: {
  categories: CardCat[];
  categoryTotals: Record<string, { income: number; expense: number }>;
  overallTotals: { income: number; expense: number };
  onEditCat: (CardCat: any) => void;
  onAdd: () => void;
}) {
  const realCats = categories.filter(c => c.isReal);

  const topExpense = useMemo(() =>
    realCats
      .map(c => ({ ...c, val: categoryTotals[c.id]?.expense ?? 0 }))
      .sort((a, b) => b.val - a.val)
      .filter(c => c.val > 0)
      .slice(0, 5),
    [realCats, categoryTotals]
  );

  const topIncome = useMemo(() =>
    realCats
      .map(c => ({ ...c, val: categoryTotals[c.id]?.income ?? 0 }))
      .sort((a, b) => b.val - a.val)
      .filter(c => c.val > 0)
      .slice(0, 5),
    [realCats, categoryTotals]
  );

  const maxExp = topExpense[0]?.val || 1;
  const maxInc = topIncome[0]?.val || 1;
  const balance = overallTotals.income - overallTotals.expense;
  const totalFlow = overallTotals.income + overallTotals.expense;

  return (
    <div className="flex flex-col gap-5">
      {/* Totals */}
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl bg-card border border-border p-5 space-y-1">
          <p className="text-xs text-muted-foreground font-semibold uppercase tracking-wider">Total Despesas</p>
          <p className="text-xl font-bold text-red-500 dark:text-red-400 tabular-nums">{formatCurrency(overallTotals.expense)}</p>
          <p className="text-xs text-muted-foreground font-medium">{realCats.length} categoria{realCats.length !== 1 ? 's' : ''}</p>
        </div>
        <div className="rounded-2xl bg-card border border-border p-5 space-y-1">
          <p className="text-xs text-muted-foreground font-semibold uppercase tracking-wider">Total Receitas</p>
          <p className="text-xl font-bold text-emerald-500 dark:text-emerald-400 tabular-nums">{formatCurrency(overallTotals.income)}</p>
          <p className="text-xs text-muted-foreground font-medium">este mês</p>
        </div>
      </div>

      {/* Balance bar */}
      <div className="rounded-2xl bg-card border border-border p-5 space-y-4">
        <div className="flex items-center justify-between">
          <p className="text-xs font-bold text-muted-foreground uppercase tracking-wide">Saldo Líquido</p>
          <span className={cn(
            'text-sm font-bold tabular-nums px-2.5 py-1 rounded-lg',
            balance >= 0 ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400' : 'bg-red-500/15 text-red-600 dark:text-red-400'
          )}>
            {formatCurrency(balance)}
          </span>
        </div>
        <div className="h-2.5 rounded-full bg-muted overflow-hidden">
          {totalFlow > 0 && (
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${Math.min(100, (overallTotals.income / totalFlow) * 100)}%` }}
              transition={{ duration: 0.8, ease: 'easeOut' }}
              className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-emerald-400"
            />
          )}
        </div>
        <div className="flex justify-between text-[11px] font-semibold text-muted-foreground uppercase tracking-wide">
          <span className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
            <TrendingUp className="w-3.5 h-3.5" /> Receitas
          </span>
          <span className="flex items-center gap-1.5 text-red-600 dark:text-red-400">
            Despesas <TrendingDown className="w-3.5 h-3.5" />
          </span>
        </div>
      </div>

      {/* Top expense categories */}
      {topExpense.length > 0 && (
        <div className="rounded-2xl bg-card border border-border p-5 space-y-4">
          <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
            Maiores despesas
          </p>
          <div className="space-y-4">
            {topExpense.map(cat => (
              <button
                key={cat.id}
                onClick={() => onEditCat(cat)}
                className="w-full flex items-center gap-3 group"
              >
                <div
                  className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                  style={{ backgroundColor: cat.color + '15' }}
                >
                  <DynIcon name={cat.icon} size={16} color={cat.color} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-center mb-1.5">
                    <span className="text-[13px] font-semibold text-foreground truncate">{cat.name}</span>
                    <span className="text-[13px] font-bold text-red-500 dark:text-red-400 ml-2 shrink-0">{formatCurrency(cat.val)}</span>
                  </div>
                  <div className="h-2 rounded-full bg-muted overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${(cat.val / maxExp) * 100}%` }}
                      transition={{ duration: 0.7, ease: 'easeOut' }}
                      className="h-full rounded-full"
                      style={{ backgroundColor: cat.color }}
                    />
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Top income categories */}
      {topIncome.length > 0 && (
        <div className="rounded-2xl bg-card border border-border p-5 space-y-4">
          <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
            Maiores receitas
          </p>
          <div className="space-y-4">
            {topIncome.map(cat => (
              <button
                key={cat.id}
                onClick={() => onEditCat(cat)}
                className="w-full flex items-center gap-3 group"
              >
                <div
                  className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                  style={{ backgroundColor: cat.color + '15' }}
                >
                  <DynIcon name={cat.icon} size={16} color={cat.color} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-center mb-1.5">
                    <span className="text-[13px] font-semibold text-foreground truncate">{cat.name}</span>
                    <span className="text-[13px] font-bold text-emerald-500 dark:text-emerald-400 ml-2 shrink-0">{formatCurrency(cat.val)}</span>
                  </div>
                  <div className="h-2 rounded-full bg-muted overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${(cat.val / maxInc) * 100}%` }}
                      transition={{ duration: 0.7, ease: 'easeOut' }}
                      className="h-full rounded-full bg-emerald-500"
                    />
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Add button */}
      <motion.button
        whileHover={{ scale: 1.01 }}
        whileTap={{ scale: 0.98 }}
        onClick={onAdd}
        className="w-full flex items-center justify-center gap-2 py-4 rounded-xl border-2 border-dashed border-primary/60 hover:border-primary hover:bg-primary/5 text-primary/70 hover:text-primary transition-all text-[15px] font-bold"
      >
        <Plus className="w-5 h-5" />
        Adicionar categoria
      </motion.button>
    </div>
  );
}

// ═════════════════════════════════════════════════════════════════════════════
// Main Page
// ═════════════════════════════════════════════════════════════════════════════
const CategoriesPage = () => {
  const { categories, isLoading: catLoading, seedDefaultCategories } = useCategories();
  const { currentMonth } = useFinance();
  const { transactions, isLoading: txLoading } = useTransactions(currentMonth);
  const { isTouchDevice } = useDeviceType();

  const [activeTab, setActiveTab] = useState<'expense' | 'income'>('expense');
  const [editSheet, setEditSheet] = useState<{ open: boolean; category: Category | null }>({
    open: false, category: null,
  });

  const isLoading = catLoading || txLoading;
  const hasRealCats = categories.length > 0;

  // Per-category totals
  const categoryTotals = useMemo(() => {
    const totals: Record<string, { income: number; expense: number }> = {};
    transactions.forEach((tx: any) => {
      if (!tx.category_id) return;
      if (!totals[tx.category_id]) totals[tx.category_id] = { income: 0, expense: 0 };
      if (tx.type === 'income') totals[tx.category_id].income += Number(tx.amount);
      else if (tx.type === 'expense') totals[tx.category_id].expense += Number(tx.amount);
    });
    return totals;
  }, [transactions]);

  const overallTotals = useMemo(() => {
    let income = 0, expense = 0;
    Object.values(categoryTotals).forEach((c: any) => { income += c.income; expense += c.expense; });
    return { income, expense };
  }, [categoryTotals]);

  // Build the display list:
  // - Real categories from DB (always shown)
  // - If no real categories: show all templates
  const realCards: CardCat[] = useMemo(() =>
    categories.map(cat => ({
      id: cat.id,
      name: cat.name,
      icon: cat.icon ?? 'Package',
      color: cat.color ?? '#6366f1',
      type: cat.type ?? 'expense',
      isReal: true,
      raw: cat,
    })),
    [categories]
  );

  const templateCards: CardCat[] = useMemo(() => {
    if (hasRealCats) return []; // hide templates when user has real categories
    return DEFAULT_TEMPLATES.map(t => ({ ...t, isReal: false, raw: null }));
  }, [hasRealCats]);

  const allDisplayCards = [...realCards, ...templateCards];

  // Mobile: filter by active tab. Desktop: show all.
  const filteredCards = useMemo(() =>
    isTouchDevice
      ? allDisplayCards.filter(c => c.type === activeTab)
      : allDisplayCards,
    [allDisplayCards, activeTab, isTouchDevice]
  );

  const openEdit = (cat: CardCat) => {
    if (!cat.isReal) {
      // Template tapped → open new category sheet pre-filled with template data
      setEditSheet({ open: true, category: null });
    } else {
      setEditSheet({ open: true, category: cat.raw });
    }
  };

  // ── Loading skeleton ───────────────────────────────────────────────────────
  if (isLoading) {
    return (
      <div className="p-4 lg:p-8 max-w-[1400px] mx-auto lg:grid lg:grid-cols-[1fr_380px] lg:gap-8">
        <div className="space-y-6">
          <Skeleton className="h-28 w-full rounded-[2rem]" />
          <div className="grid grid-cols-[repeat(auto-fill,minmax(230px,1fr))] gap-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <Skeleton key={i} className="h-24 rounded-2xl" />
            ))}
          </div>
        </div>
        <div className="hidden lg:flex flex-col gap-5">
          <Skeleton className="h-32 rounded-2xl" />
          <Skeleton className="h-48 rounded-2xl" />
          <Skeleton className="h-64 rounded-2xl" />
        </div>
      </div>
    );
  }

  // ── Main render ────────────────────────────────────────────────────────────
  return (
    <>
      <div className="p-4 pb-24 lg:pb-8 lg:p-8 max-w-[1400px] mx-auto lg:grid lg:grid-cols-[1fr_360px] lg:gap-8 lg:items-start">

        {/* ══════════ LEFT / MAIN COLUMN ══════════════════════════════════ */}
        <div className="flex flex-col gap-6 min-w-0">

          {/* ── Gastos / Ingresos toggle ──────────────────────────────── */}
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-[1.1rem] bg-card border border-border overflow-hidden  "
          >
            <div className="grid grid-cols-2">
              {/* Gastos */}
              <button
                onClick={() => setActiveTab('expense')}
                className={cn(
                  'relative flex flex-col items-start px-8 py-6 transition-all duration-300',
                  activeTab === 'expense' ? 'bg-muted/60 dark:bg-muted/80' : 'hover:bg-muted/20'
                )}
              >
                {activeTab === 'expense' && (
                  <motion.div
                    layoutId="toggle-bg"
                    className="absolute inset-0 bg-muted/60 dark:bg-muted/80 rounded-l-[1.1rem] border-r border-border/40"
                    transition={{ type: 'spring', stiffness: 400, damping: 35 }}
                  />
                )}
                <span className={cn('relative z-10 text-[13px] font-bold uppercase tracking-wider mb-2 transition-colors',
                  activeTab === 'expense' ? 'text-foreground' : 'text-muted-foreground/60'
                )}>Gastos</span>
                <span className={cn('relative z-10 text-3xl font-extrabold tabular-nums transition-colors',
                  activeTab === 'expense' ? 'text-red-500 dark:text-red-400' : 'text-muted-foreground/40'
                )}>{formatCurrency(overallTotals.expense)}</span>              </button>

              {/* Ingresos */}
              <button
                onClick={() => setActiveTab('income')}
                className={cn(
                  'relative flex flex-col items-start px-8 py-6 transition-all duration-300',
                  activeTab === 'income' ? 'bg-muted/60 dark:bg-muted/80' : 'hover:bg-muted/20'
                )}
              >
                {activeTab === 'income' && (
                  <motion.div
                    layoutId="toggle-bg"
                    className="absolute inset-0 bg-muted/60 dark:bg-muted/80 rounded-r-[1.1rem] border-l border-border/40"
                    transition={{ type: 'spring', stiffness: 400, damping: 35 }}
                  />
                )}
                <span className={cn('relative z-10 text-[13px] font-bold uppercase tracking-wider mb-2 transition-colors',
                  activeTab === 'income' ? 'text-foreground' : 'text-muted-foreground/60'
                )}>Ingresos</span>
                <span className={cn('relative z-10 text-3xl font-extrabold tabular-nums transition-colors',
                  activeTab === 'income' ? 'text-emerald-500 dark:text-emerald-400' : 'text-muted-foreground/40'
                )}>{formatCurrency(overallTotals.income)}</span>
              </button>
            </div>
          </motion.div>

          {/* ── Seed banner (no categories yet) ──────────────────────── */}
          {!hasRealCats && (
            <motion.div
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex items-center gap-4 p-5 rounded-2xl bg-primary/10 border border-primary/20"
            >
              <Sprout className="w-6 h-6 text-primary shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-[15px] font-bold text-foreground">Sua lista de categorias está vazia</p>
                <p className="text-sm text-muted-foreground mt-0.5">Comece com o nosso conjunto padrão de categorias essenciais.</p>
              </div>
              <button
                onClick={() => seedDefaultCategories.mutate()}
                disabled={seedDefaultCategories.isPending}
                className="shrink-0 text-[13px] font-bold px-4 py-2 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-60 transition-all  "
              >
                {seedDefaultCategories.isPending ? 'Criando...' : 'Criar Categorias Padrão'}
              </button>
            </motion.div>
          )}

          {/* ── Category grid ─────────────────────────────────────────── */}
          <AnimatePresence mode="popLayout">
            <motion.div key={activeTab} layout className="grid grid-cols-[repeat(auto-fill,minmax(230px,1fr))] gap-4">
              {filteredCards.map((cat, i) => {
                const totals = cat.isReal
                  ? (categoryTotals[cat.id] ?? { income: 0, expense: 0 })
                  : { income: 0, expense: 0 };

                return (
                  <motion.div
                    key={cat.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.92 }}
                    transition={{ delay: i * 0.02, type: 'spring', stiffness: 400, damping: 28 }}
                  >
                    <CategoryCard
                      cat={cat}
                      income={totals.income}
                      expense={totals.expense}
                      isTemplate={!cat.isReal}
                      onClick={() => openEdit(cat)}
                    />
                  </motion.div>
                );
              })}
            </motion.div>
          </AnimatePresence>

          {/* ── Add / Adicionar button (MOBILE ONLY - Desktop uses right panel) */}
          <motion.button
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2 }}
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => setEditSheet({ open: true, category: null })}
            className="w-full lg:hidden flex items-center gap-3 p-5 rounded-xl border-2 border-dashed border-primary/60 hover:border-primary hover:bg-primary/5 transition-all group mt-2"
          >
            <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center shrink-0 group-hover:bg-primary/15 transition-colors">
              <Plus className="w-6 h-6 text-primary/70 group-hover:text-primary transition-colors" />
            </div>
            <span className="text-[15px] font-bold text-primary/70 group-hover:text-primary transition-colors">
              Adicionar categoria
            </span>
          </motion.button>

        </div>{/* /left column */}

        {/* ══════════ RIGHT COLUMN — desktop only ════════════════════════ */}
        <motion.aside
          initial={{ opacity: 0, x: 12 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.1, type: 'spring', stiffness: 300, damping: 30 }}
          className="hidden lg:block sticky top-6"
        >
          <DesktopPanel
            categories={allDisplayCards}
            categoryTotals={categoryTotals}
            overallTotals={overallTotals}
            onEditCat={openEdit}
            onAdd={() => setEditSheet({ open: true, category: null })}
          />
        </motion.aside>

      </div>

      {/* ── Edit / Create sheet ────────────────────────────────────────── */}
      <CategoryEditSheet
        open={editSheet.open}
        onOpenChange={v => setEditSheet(prev => ({ ...prev, open: v }))}
        category={editSheet.category}
        onDeleted={() => setEditSheet({ open: false, category: null })}
      />
    </>
  );
};

export default CategoriesPage;



