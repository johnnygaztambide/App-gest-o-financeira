import { useTransactions } from '@/features/transactions/hooks/useTransactions';
import { useCategories } from '@/shared/hooks/useCategories';
import { useAccounts } from '@/features/accounts/hooks/useAccounts';
import { useCards } from '@/features/cards/hooks/useCards';
import { useFinance } from '@/contexts/FinanceContext';
import { MonthSelector } from '@/shared/components/MonthSelector';
import { EditTransactionSheet } from '@/features/transactions/components/EditTransactionSheet';
import { CSVImportDialog } from '@/features/transactions/components/CSVImportDialog';
import { AddTransactionSheet } from '@/features/transactions/components/AddTransactionSheet';
import { motion, AnimatePresence, useMotionValue, useTransform } from 'framer-motion';
import { Check, Clock, Trash2, Search, Filter, X, Tag, Pencil, Copy, MoreHorizontal, CheckSquare, Square, FolderEdit, TagIcon, CheckCheck, Trash, Upload, Undo2, DollarSign, Plus, ArrowUpDown, SlidersHorizontal, Calendar, ArrowUpRight, ArrowDownRight, ArrowLeftRight, ChevronUp, ChevronDown } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useKeyboardShortcuts } from '@/shared/hooks/useKeyboardShortcuts';
import { useToast } from '@/hooks/use-toast';
import { Skeleton } from '@/components/ui/skeleton';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { useState, useEffect, useMemo } from 'react';
import { useIsMobile } from '@/hooks/use-mobile';
import { EmptyState } from '@/shared/components/EmptyState';
import { Receipt } from 'lucide-react';
import { ConfirmDeleteDialog } from '@/shared/components/ConfirmDeleteDialog';
import { formatCurrency } from '@/lib/format';
import { useDebounce } from '@/shared/hooks/useDebounce';
import { LordIcon } from '@/shared/components/LordIcon';
import { LORDICON } from '@/shared/components/icons/lordicon-catalog';

// Animation variants for filter pills
const filterPillVariants = {
  initial: { opacity: 0, scale: 0.95, y: 5 },
  animate: { opacity: 1, scale: 1, y: 0 },
  hover: { scale: 1.03, transition: { type: 'spring', stiffness: 400, damping: 20 } },
  tap: { scale: 0.97 }
};

const containerVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.05,
      delayChildren: 0.1
    }
  }
};

// Date range picker component for filter bar
const DateRangePicker = ({ value, onChange }: { value: any; onChange: (v: string) => void }) => {
  const months = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
  
  // Handle different value formats
  let year: number, month: number;
  if (typeof value === 'string' && value.includes('-')) {
    [year, month] = value.split('-').map(Number);
  } else if (value instanceof Date) {
    year = value.getFullYear();
    month = value.getMonth() + 1;
  } else {
    const now = new Date();
    year = now.getFullYear();
    month = now.getMonth() + 1;
  }
  
  const lastDay = new Date(year, month, 0).getDate();
  
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button className="inline-flex items-center gap-2 px-3 py-2 rounded-full border bg-card text-sm font-medium hover:bg-muted/50 transition-colors">
          <Calendar className="w-4 h-4 text-muted-foreground" />
          <span>01 {months[month - 1]} - {lastDay} {months[month - 1]} {year}</span>
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-2">
        <div className="flex items-center gap-2">
          <select
            value={year}
            onChange={(e) => onChange(`${e.target.value}-${String(month).padStart(2, '0')}`)}
            className="text-sm border rounded-lg px-2 py-1.5 bg-background"
          >
            {Array.from({ length: 5 }, (_, i) => year - 2 + i).map(y => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>
          <select
            value={month}
            onChange={(e) => onChange(`${year}-${String(Number(e.target.value)).padStart(2, '0')}`)}
            className="text-sm border rounded-lg px-2 py-1.5 bg-background"
          >
            {months.map((m, i) => (
              <option key={i + 1} value={i + 1}>{m}</option>
            ))}
          </select>
        </div>
      </PopoverContent>
    </Popover>
  );
};

// Filter pill component
type FilterType = 'all' | 'income' | 'expense' | 'transfer';

const FilterPill = ({ 
  label, 
  active, 
  onClick, 
  onRemove,
  icon,
  variant,
  expanded
}: { 
  label: string; 
  active?: boolean; 
  onClick?: () => void;
  onRemove?: () => void;
  icon?: React.ReactNode;
  variant?: 'default' | 'primary';
  expanded?: boolean;
}) => {
  if (variant === 'primary' && active) {
    return (
      <motion.div 
        variants={filterPillVariants}
        initial="initial"
        animate="animate"
        whileHover="hover"
        whileTap="tap"
        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-emerald-500/10 text-emerald-400 text-sm font-medium border border-emerald-500/20 transition-all"
      >
        {icon}
        {label}
        <motion.button 
          onClick={onRemove} 
          className="hover:text-emerald-300 transition-colors"
          whileHover={{ scale: 1.2, rotate: 90 }}
          whileTap={{ scale: 0.8 }}
        >
          <X className="w-3.5 h-3.5" />
        </motion.button>
      </motion.div>
    );
  }
  
  return (
    <motion.button
      onClick={onClick}
      variants={filterPillVariants}
      initial="initial"
      animate="animate"
      whileHover="hover"
      whileTap="tap"
      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border text-sm font-medium transition-all duration-200 ${
        active 
          ? 'bg-primary/15 text-primary border-primary/30 shadow-sm' 
          : expanded
            ? 'bg-muted/60 text-foreground border-border/60 shadow-sm'
            : 'bg-muted/30 text-muted-foreground/80 border-border/40 hover:bg-muted/50 hover:text-foreground hover:border-border/60'
      }`}
    >
      {icon}
      {label}
      {expanded && <ChevronUp className="w-3 h-3" />}
      {!expanded && !active && <ChevronDown className="w-3 h-3 opacity-50" />}
    </motion.button>
  );
};

// Filter popover component for advanced filtering
const FilterPopover = ({ 
  trigger, 
  children 
}: { 
  trigger: React.ReactNode; 
  children: React.ReactNode;
}) => (
  <Popover>
    <PopoverTrigger asChild>
      {trigger}
    </PopoverTrigger>
    <PopoverContent className="w-56 p-3 space-y-2 bg-card border shadow-lg rounded-xl">
      {children}
    </PopoverContent>
  </Popover>
);

const formatDate = (dateStr: string) => {
  const d = new Date(dateStr + 'T00:00:00');
  const day = String(d.getDate()).padStart(2, '0');
  const months = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
  return `${day} ${months[d.getMonth()]}`;
};

// Swipeable card for mobile
const SwipeableTransactionCard = ({ tx, index, isSelected, onTogglePaid, onDelete, onEdit, onReverse, children }: {
  tx: any; index: number; isSelected: boolean;
  onTogglePaid: () => void; onDelete: () => void; onEdit: () => void; onReverse: () => void;
  children: React.ReactNode;
}) => {
  const x = useMotionValue(0);
  const bgLeft = useTransform(x, [0, 100], ['rgba(34,197,94,0)', 'rgba(34,197,94,0.2)']);
  const bgRight = useTransform(x, [-100, 0], ['rgba(239,68,68,0.2)', 'rgba(239,68,68,0)']);

  return (
    <div className="relative overflow-hidden rounded-xl">
      <motion.div style={{ backgroundColor: bgLeft }} className="absolute inset-0 flex items-center pl-4 rounded-xl">
        <div className="flex items-center gap-2 text-income text-xs font-medium">
          <Check className="w-5 h-5" /> Pagar
        </div>
      </motion.div>
      <motion.div style={{ backgroundColor: bgRight }} className="absolute inset-0 flex items-center justify-end pr-4 rounded-xl">
        <div className="flex items-center gap-3">
          <button onClick={onEdit} className="flex flex-col items-center gap-0.5 text-muted-foreground text-[10px]">
            <Pencil className="w-4 h-4" /> Editar
          </button>
          <button onClick={onReverse} className="flex flex-col items-center gap-0.5 text-warning text-[10px]">
            <Undo2 className="w-4 h-4" /> Estornar
          </button>
          <button onClick={onDelete} className="flex flex-col items-center gap-0.5 text-destructive text-[10px]">
            <Trash2 className="w-4 h-4" /> Excluir
          </button>
        </div>
      </motion.div>
      <motion.div
        style={{ x }}
        drag="x"
        dragConstraints={{ left: -120, right: 120 }}
        dragElastic={0.1}
        onDragEnd={(_, info) => {
          if (info.offset.x > 100) onTogglePaid();
        }}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0, x: 0 }}
        transition={{ delay: index * 0.03 }}
        className={`bg-card rounded-xl border p-4 flex items-center gap-3 relative z-10 ${isSelected ? 'ring-2 ring-primary/50 bg-primary/5' : ''}`}
      >
        {children}
      </motion.div>
    </div>
  );
};

const TransactionsPage = () => {
  const { currentMonth } = useFinance();
  const { transactions, allTransactions, isLoading, togglePaid, deleteTransaction, duplicateTransaction, reverseTransaction, bulkUpdateCategory, bulkAddTag, bulkTogglePaid, bulkDelete } = useTransactions(currentMonth);
  const { categories } = useCategories();
  const { accounts } = useAccounts();
  const { cards } = useCards();
  const { toast } = useToast();
  const isMobile = useIsMobile();
  const [searchParams] = useSearchParams();

  const [deleteTxId, setDeleteTxId] = useState<string | null>(null);

    // Description dinâmica para deletar transação parcelada
  const deleteTxDescription = useMemo(() => {
    if (!deleteTxId) return 'Essa ação não pode ser desfeita. Deseja continuar?';
    const tx = transactions.find(t => t.id === deleteTxId);
    if (!tx) return 'Essa ação não pode ser desfeita. Deseja continuar?';

    if (tx.installment_group_id) {
      const installmentTxs = allTransactions.filter(t => t.installment_group_id === tx.installment_group_id);
      const unpaidInstallments = installmentTxs.filter(t => !t.paid);
      const totalAmount = unpaidInstallments.reduce((s, t) => s + Number(t.amount), 0);
      const installmentValue = Number(tx.amount);

      if (installmentTxs.length > 1) {
        return `Este lançamento faz parte de um grupo de ${installmentTxs.length} parcelas de ${formatCurrency(installmentValue)}. Deletar todas as ${unpaidInstallments.length} parcelas restantes? Total: ${formatCurrency(totalAmount)}.`;
      }
    }
    return `Deseja excluir "${tx.description}" (${formatCurrency(Number(tx.amount))})? Essa ação não pode ser desfeita.`;
  }, [deleteTxId, transactions, allTransactions]);

  const handleDelete = async (id: string) => {
    try {
      await deleteTransaction.mutateAsync(id);
      toast({ title: 'Lançamento removido' });
    }
    catch (e: any) { toast({ title: 'Erro', description: e.message, variant: 'destructive' }); }
    setDeleteTxId(null);
  };

  const urlCategory = searchParams.get('category');

  const [searchQuery, setSearchQuery] = useState('');
  const debouncedSearch = useDebounce(searchQuery, 250);
  const [filterType, setFilterType] = useState<FilterType>('all');
  const [filterCategory, setFilterCategory] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterMinAmount, setFilterMinAmount] = useState('');
  const [filterMaxAmount, setFilterMaxAmount] = useState('');
  const [filterAccountId, setFilterAccountId] = useState('all');
  const [showFilters, setShowFilters] = useState(false);
  const [addSheetOpen, setAddSheetOpen] = useState(false);
  const [sortField, setSortField] = useState<'date' | 'amount'>('date');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  
  // New state for expanded filter popovers
  const [activeFilterPopovers, setActiveFilterPopovers] = useState<Set<string>>(new Set());
  
  const toggleFilterPopover = (name: string) => {
    setActiveFilterPopovers(prev => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });
  };

  // Saved filters
  type SavedFilter = { name: string; type: string; category: string; status: string; minAmount: string; maxAmount: string; accountId: string; };
  const [savedFilters, setSavedFilters] = useState<SavedFilter[]>(() => {
    try { const s = localStorage.getItem('saved_filters'); return s ? JSON.parse(s) : []; } catch { return []; }
  });
  const [saveFilterName, setSaveFilterName] = useState('');
  const [showSaveFilter, setShowSaveFilter] = useState(false);

  const handleSaveFilter = () => {
    if (!saveFilterName.trim()) return;
    const filter: SavedFilter = { name: saveFilterName.trim(), type: filterType, category: filterCategory, status: filterStatus, minAmount: filterMinAmount, maxAmount: filterMaxAmount, accountId: filterAccountId };
    const updated = [...savedFilters, filter];
    setSavedFilters(updated);
    localStorage.setItem('saved_filters', JSON.stringify(updated));
    setSaveFilterName('');
    setShowSaveFilter(false);
    toast({ title: 'Filtro salvo!' });
  };

  const loadFilter = (f: SavedFilter) => {
    setFilterType(f.type); setFilterCategory(f.category); setFilterStatus(f.status);
    setFilterMinAmount(f.minAmount); setFilterMaxAmount(f.maxAmount); setFilterAccountId(f.accountId);
  };

  const deleteSavedFilter = (idx: number) => {
    const updated = savedFilters.filter((_, i) => i !== idx);
    setSavedFilters(updated);
    localStorage.setItem('saved_filters', JSON.stringify(updated));
  };

  // Edit state
  const [editingTx, setEditingTx] = useState<any>(null);
  const [editSheetOpen, setEditSheetOpen] = useState(false);

  // Multi-select state
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [selectionMode, setSelectionMode] = useState(false);

  // Bulk action dialogs
  const [bulkCategoryDialog, setBulkCategoryDialog] = useState(false);
  const [bulkCategoryId, setBulkCategoryId] = useState('');
  const [bulkTagDialog, setBulkTagDialog] = useState(false);
  const [bulkTagValue, setBulkTagValue] = useState('');
  const [showImport, setShowImport] = useState(false);

  useEffect(() => {
    if (urlCategory) setFilterCategory(urlCategory);
  }, [urlCategory]);

  useKeyboardShortcuts({
    onEscape: () => { clearSelection(); setShowImport(false); },
  });

  // Filter transactions — usa debouncedSearch para não re-renderizar a cada tecla
  const filtered = transactions.filter((tx: any) => {
    if (debouncedSearch && !tx.description.toLowerCase().includes(debouncedSearch.toLowerCase()) &&
      !(tx.category?.name || '').toLowerCase().includes(debouncedSearch.toLowerCase()) &&
      !(tx.tags || []).some((t: string) => t.toLowerCase().includes(debouncedSearch.toLowerCase()))) return false;
    if (filterType !== 'all' && tx.type !== filterType) return false;
    if (filterCategory !== 'all' && tx.category_id !== filterCategory) return false;
    if (filterStatus === 'paid' && !tx.paid) return false;
    if (filterStatus === 'pending' && tx.paid) return false;
    if (filterMinAmount && Number(tx.amount) < parseFloat(filterMinAmount)) return false;
    if (filterMaxAmount && Number(tx.amount) > parseFloat(filterMaxAmount)) return false;
    if (filterAccountId !== 'all' && tx.account_id !== filterAccountId && tx.card_id !== filterAccountId) return false;
    return true;
  });

  // Sort
  const sorted = [...filtered].sort((a: any, b: any) => {
    if (sortField === 'date') {
      const diff = new Date(a.date).getTime() - new Date(b.date).getTime();
      return sortDir === 'asc' ? diff : -diff;
    }
    const diff = Number(a.amount) - Number(b.amount);
    return sortDir === 'asc' ? diff : -diff;
  });

  // Group by date (for mobile)
  const grouped: Record<string, typeof filtered> = {};
  filtered.forEach((tx: any) => {
    const key = new Date(tx.date).toLocaleDateString('pt-BR');
    if (!grouped[key]) grouped[key] = [];
    grouped[key].push(tx);
  });

  const hasActiveFilters = filterType !== 'all' || filterCategory !== 'all' || filterStatus !== 'all' || debouncedSearch || filterMinAmount || filterMaxAmount || filterAccountId !== 'all';

  const clearFilters = () => { setSearchQuery(''); setFilterType('all'); setFilterCategory('all'); setFilterStatus('all'); setFilterMinAmount(''); setFilterMaxAmount(''); setFilterAccountId('all'); };

  const getAccountOrCardName = (tx: any) => {
    if (tx.account_id) return accounts.find(a => a.id === tx.account_id)?.name;
    if (tx.card_id) return cards.find(c => c.id === tx.card_id)?.name;
    return null;
  };

  const getMethodLabel = (tx: any) => {
    if (tx.card_id) {
      const card = cards.find(c => c.id === tx.card_id);
      return card ? `${card.name} ••${card.last_digits || '00'}` : 'Cartão';
    }
    if (tx.account_id) {
      const acc = accounts.find(a => a.id === tx.account_id);
      return acc?.name || 'Conta';
    }
    return '—';
  };

  // Selection helpers
  const toggleSelect = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const selectAll = () => {
    if (selectedIds.size === filtered.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filtered.map((t: any) => t.id)));
    }
  };

  const clearSelection = () => {
    setSelectedIds(new Set());
    setSelectionMode(false);
  };

  const handleTogglePaid = async (id: string, currentPaid: boolean) => {
    const newPaid = !currentPaid;
    try {
      await togglePaid.mutateAsync({ id, paid: newPaid });
      toast({
        title: newPaid ? 'Marcado como pago' : 'Marcado como pendente',
        action: (
          <button onClick={async () => { try { await togglePaid.mutateAsync({ id, paid: currentPaid }); } catch { } }} className="text-primary font-semibold text-sm hover:underline">
            Desfazer
          </button>
        ),
      });
    } catch (e: any) {
      toast({ title: 'Erro', description: e.message, variant: 'destructive' });
    }
  };

  const handleDuplicate = async (tx: any) => {
    try { await duplicateTransaction.mutateAsync(tx); toast({ title: 'Lançamento duplicado!' }); }
    catch (e: any) { toast({ title: 'Erro', description: e.message, variant: 'destructive' }); }
  };

  const handleReverse = async (tx: any) => {
    try { await reverseTransaction.mutateAsync(tx); toast({ title: 'Estorno criado!' }); }
    catch (e: any) { toast({ title: 'Erro', description: e.message, variant: 'destructive' }); }
  };

  const handleEdit = (tx: any) => { setEditingTx(tx); setEditSheetOpen(true); };

  // Bulk actions
  const handleBulkCategory = async () => {
    if (!bulkCategoryId) return;
    try {
      await bulkUpdateCategory.mutateAsync({ ids: Array.from(selectedIds), categoryId: bulkCategoryId });
      toast({ title: `Categoria alterada em ${selectedIds.size} transação(ões)` });
      clearSelection(); setBulkCategoryDialog(false); setBulkCategoryId('');
    } catch (e: any) { toast({ title: 'Erro', description: e.message, variant: 'destructive' }); }
  };

  const handleBulkTag = async () => {
    if (!bulkTagValue.trim()) return;
    try {
      await bulkAddTag.mutateAsync({ ids: Array.from(selectedIds), tag: bulkTagValue.trim() });
      toast({ title: `Tag adicionada em ${selectedIds.size} transação(ões)` });
      clearSelection(); setBulkTagDialog(false); setBulkTagValue('');
    } catch (e: any) { toast({ title: 'Erro', description: e.message, variant: 'destructive' }); }
  };

  const handleBulkPaid = async () => {
    try {
      await bulkTogglePaid.mutateAsync({ ids: Array.from(selectedIds), paid: true });
      toast({ title: `${selectedIds.size} transação(ões) marcada(s) como paga(s)` });
      clearSelection();
    } catch (e: any) { toast({ title: 'Erro', description: e.message, variant: 'destructive' }); }
  };

  const handleBulkDelete = async () => {
    try {
      await bulkDelete.mutateAsync(Array.from(selectedIds));
      toast({ title: `${selectedIds.size} transação(ões) excluída(s)` });
      clearSelection();
    } catch (e: any) { toast({ title: 'Erro', description: e.message, variant: 'destructive' }); }
  };

  const toggleSort = (field: 'date' | 'amount') => {
    if (sortField === field) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortField(field); setSortDir('desc'); }
  };

  if (isLoading) {
    return (
      <div className="p-6 space-y-4">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-12 w-full rounded-2xl" />
        <Skeleton className="h-20 w-full rounded-2xl" />
        <Skeleton className="h-20 w-full rounded-2xl" />
      </div>
    );
  }

  // Active filter pills
  const activeFilters: { label: string; onRemove: () => void }[] = [];
  if (filterType !== 'all') activeFilters.push({ label: filterType === 'income' ? 'Receita' : filterType === 'expense' ? 'Despesa' : 'Transferência', onRemove: () => setFilterType('all') });
  if (filterCategory !== 'all') {
    const cat = categories.find(c => c.id === filterCategory);
    activeFilters.push({ label: cat ? `${cat.icon} ${cat.name}` : 'Categoria', onRemove: () => setFilterCategory('all') });
  }
  if (filterStatus !== 'all') activeFilters.push({ label: filterStatus === 'paid' ? 'Pago' : 'Pendente', onRemove: () => setFilterStatus('all') });

  // ──── DESKTOP VIEW ────
  if (!isMobile) {
    return (
      <div className="p-4 lg:p-6 max-w-[1600px] mx-auto">
        {/* Header with date range and action buttons */}
        <div className="flex items-center justify-between mb-4 gap-4">
          <div className="flex items-center gap-3">
            <DateRangePicker value={currentMonth} onChange={(v) => {/* handled by context */}} />
            <button 
              onClick={() => setShowFilters(!showFilters)}
              className={`inline-flex items-center justify-center w-10 h-10 rounded-full border transition-colors ${showFilters || hasActiveFilters ? 'bg-primary/10 border-primary/30 text-primary' : 'bg-card border-border text-muted-foreground hover:bg-muted/50'}`}
            >
              <SlidersHorizontal className="w-4 h-4" />
            </button>
          </div>
          <div className="flex items-center gap-3">
            <Button variant="outline" size="sm" className="rounded-full gap-2 h-10 px-4 font-medium border-border/50 hover:border-border transition-all" onClick={() => setShowImport(true)}>
              <LordIcon src={LORDICON.upload} size={16} trigger="hover" colors="primary:#52B788" /> Importar CSV
            </Button>
            <Button size="sm" className="rounded-lg gap-2 h-10 px-4 bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm font-medium" onClick={() => setAddSheetOpen(true)}>
              <Plus className="w-4 h-4" /> Nova transação
            </Button>
          </div>
        </div>

        {/* Filter pills row */}
        <motion.div 
          variants={containerVariants}
          initial="hidden"
          animate="show"
          className="flex items-center gap-2 mb-4 flex-wrap"
        >
          {/* Type filter pills */}
          <FilterPill
            label="Receita"
            icon={<ArrowUpRight className="w-3.5 h-3.5 text-emerald-500" />}
            active={filterType === 'income'}
            onClick={() => setFilterType(filterType === 'income' ? 'all' : 'income')}
            onRemove={() => setFilterType('all')}
            variant="primary"
          />
          <FilterPill
            label="Valor"
            expanded={activeFilterPopovers.has('amount')}
            onClick={() => toggleFilterPopover('amount')}
          />
          <FilterPill
            label="Método"
            expanded={activeFilterPopovers.has('method')}
            onClick={() => toggleFilterPopover('method')}
          />
          <FilterPill 
            label="Categoria" 
            expanded={activeFilterPopovers.has('category')}
            onClick={() => toggleFilterPopover('category')}
          />
          <FilterPill 
            label="Status" 
            expanded={activeFilterPopovers.has('status')}
            onClick={() => toggleFilterPopover('status')}
          />
          
          {/* Limpar filtros */}
          {hasActiveFilters && (
            <motion.button 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.35, type: 'spring', stiffness: 400, damping: 25 }}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={clearFilters} 
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              <Undo2 className="w-3.5 h-3.5" /> Limpar filtros
            </motion.button>
          )}
        </motion.div>

        {/* Expanded filter popovers */}
        <AnimatePresence mode="wait">
          {activeFilterPopovers.has('amount') && (
            <motion.div
              initial={{ opacity: 0, height: 0, y: -10 }}
              animate={{ opacity: 1, height: 'auto', y: 0 }}
              exit={{ opacity: 0, height: 0, y: -10 }}
              transition={{ type: 'spring', stiffness: 400, damping: 30, mass: 0.8 }}
              className="overflow-hidden mb-4"
            >
              <motion.div 
                initial={{ scale: 0.98 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 400, damping: 30, delay: 0.05 }}
                className="flex items-center gap-3 p-4 bg-card border border-border/50 rounded-xl shadow-lg"
              >
                <span className="text-sm text-muted-foreground font-medium">Min:</span>
                <Input 
                  value={filterMinAmount} 
                  onChange={e => setFilterMinAmount(e.target.value)} 
                  type="number" 
                  placeholder="0,00" 
                  className="h-10 w-36 bg-muted/50 border-0 focus-visible:ring-primary/30" 
                />
                <span className="text-sm text-muted-foreground font-medium">Max:</span>
                <Input 
                  value={filterMaxAmount} 
                  onChange={e => setFilterMaxAmount(e.target.value)} 
                  type="number" 
                  placeholder="∞" 
                  className="h-10 w-36 bg-muted/50 border-0 focus-visible:ring-primary/30" 
                />
                <Button size="sm" variant="ghost" className="ml-auto" onClick={() => setActiveFilterPopovers(prev => { prev.delete('amount'); return new Set(prev); })}>
                  <Check className="w-4 h-4" />
                </Button>
              </motion.div>
            </motion.div>
          )}
          
          {activeFilterPopovers.has('method') && (
            <motion.div
              initial={{ opacity: 0, height: 0, y: -10 }}
              animate={{ opacity: 1, height: 'auto', y: 0 }}
              exit={{ opacity: 0, height: 0, y: -10 }}
              transition={{ type: 'spring', stiffness: 400, damping: 30, mass: 0.8 }}
              className="overflow-hidden mb-4"
            >
              <motion.div 
                initial={{ scale: 0.98 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 400, damping: 30, delay: 0.05 }}
                className="flex items-center gap-2 p-4 bg-card border border-border/50 rounded-xl shadow-lg flex-wrap"
              >
                <motion.button 
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setFilterAccountId('all')} 
                  className={`px-4 py-2 rounded-full text-xs font-medium transition-all ${filterAccountId === 'all' ? 'bg-primary/15 text-primary border border-primary/30' : 'bg-muted/30 text-muted-foreground border border-border/40 hover:bg-muted/50 hover:text-foreground'}`}
                >
                  Todos
                </motion.button>
                {accounts.map((a, idx) => (
                  <motion.button 
                    key={a.id}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: idx * 0.03, type: 'spring', stiffness: 500, damping: 25 }}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setFilterAccountId(a.id)} 
                    className={`px-4 py-2 rounded-full text-xs font-medium transition-all ${filterAccountId === a.id ? 'bg-primary/15 text-primary border border-primary/30' : 'bg-muted/30 text-muted-foreground border border-border/40 hover:bg-muted/50 hover:text-foreground'}`}
                  >
                    {a.name}
                  </motion.button>
                ))}
                {cards.map((c, idx) => (
                  <motion.button 
                    key={c.id}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: (accounts.length + idx) * 0.03, type: 'spring', stiffness: 500, damping: 25 }}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setFilterAccountId(c.id)} 
                    className={`px-4 py-2 rounded-full text-xs font-medium transition-all ${filterAccountId === c.id ? 'bg-primary/15 text-primary border border-primary/30' : 'bg-muted/30 text-muted-foreground border border-border/40 hover:bg-muted/50 hover:text-foreground'}`}
                  >
                    💳 {c.name}
                  </motion.button>
                ))}
              </motion.div>
            </motion.div>
          )}
          
          {activeFilterPopovers.has('category') && (
            <motion.div
              initial={{ opacity: 0, height: 0, y: -10 }}
              animate={{ opacity: 1, height: 'auto', y: 0 }}
              exit={{ opacity: 0, height: 0, y: -10 }}
              transition={{ type: 'spring', stiffness: 400, damping: 30, mass: 0.8 }}
              className="overflow-hidden mb-4"
            >
              <motion.div 
                initial={{ scale: 0.98 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 400, damping: 30, delay: 0.05 }}
                className="flex items-center gap-2 p-4 bg-card border border-border/50 rounded-xl shadow-lg flex-wrap max-h-36 overflow-y-auto"
              >
                <motion.button 
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setFilterCategory('all')} 
                  className={`px-4 py-2 rounded-full text-xs font-medium transition-all ${filterCategory === 'all' ? 'bg-primary/15 text-primary border border-primary/30' : 'bg-muted/30 text-muted-foreground border border-border/40 hover:bg-muted/50 hover:text-foreground'}`}
                >
                  Todas
                </motion.button>
                {categories.map((c, idx) => (
                  <motion.button 
                    key={c.id}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: idx * 0.02, type: 'spring', stiffness: 500, damping: 25 }}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setFilterCategory(c.id)} 
                    className={`px-4 py-2 rounded-full text-xs font-medium transition-all ${filterCategory === c.id ? 'bg-primary/15 text-primary border border-primary/30' : 'bg-muted/30 text-muted-foreground border border-border/40 hover:bg-muted/50 hover:text-foreground'}`}
                  >
                    {c.icon} {c.name}
                  </motion.button>
                ))}
              </motion.div>
            </motion.div>
          )}
          
          {activeFilterPopovers.has('status') && (
            <motion.div
              initial={{ opacity: 0, height: 0, y: -10 }}
              animate={{ opacity: 1, height: 'auto', y: 0 }}
              exit={{ opacity: 0, height: 0, y: -10 }}
              transition={{ type: 'spring', stiffness: 400, damping: 30, mass: 0.8 }}
              className="overflow-hidden mb-4"
            >
              <motion.div 
                initial={{ scale: 0.98 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 400, damping: 30, delay: 0.05 }}
                className="flex items-center gap-2 p-4 bg-card border border-border/50 rounded-xl shadow-lg"
              >
                <motion.button 
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setFilterStatus('all')} 
                  className={`px-4 py-2 rounded-full text-xs font-medium transition-all ${filterStatus === 'all' ? 'bg-primary/15 text-primary border border-primary/30' : 'bg-muted/30 text-muted-foreground border border-border/40 hover:bg-muted/50 hover:text-foreground'}`}
                >
                  Todos
                </motion.button>
                <motion.button 
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setFilterStatus('paid')} 
                  className={`px-4 py-2 rounded-full text-xs font-medium transition-all ${filterStatus === 'paid' ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30' : 'bg-muted/30 text-muted-foreground border border-border/40 hover:bg-muted/50 hover:text-foreground'}`}
                >
                  Pago
                </motion.button>
                <motion.button 
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setFilterStatus('pending')} 
                  className={`px-4 py-2 rounded-full text-xs font-medium transition-all ${filterStatus === 'pending' ? 'bg-amber-500/15 text-amber-400 border border-amber-500/30' : 'bg-muted/30 text-muted-foreground border border-border/40 hover:bg-muted/50 hover:text-foreground'}`}
                >
                  Pendente
                </motion.button>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Item count */}
        <div className="flex items-center justify-between mb-3 px-1">
          <p className="text-xs text-muted-foreground font-medium">{sorted.length} lançamento(s)</p>
        </div>

        {/* Table */}
        <div className="bg-card rounded-2xl border border-border/50 overflow-hidden shadow-sm">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border/50 bg-muted/30">
                <th className="w-12 px-4 py-3.5">
                  <div className="flex items-center justify-center">
                    <Checkbox
                      checked={selectedIds.size === filtered.length && filtered.length > 0}
                      onCheckedChange={selectAll}
                      className="h-4 w-4 rounded"
                    />
                  </div>
                </th>
                <th className="px-4 py-3.5 text-left">
                  <button onClick={() => toggleSort('date')} className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider hover:text-foreground transition-colors">
                    Data {sortField === 'date' && <ArrowUpDown className="w-3.5 h-3.5" />}
                  </button>
                </th>
                <th className="px-4 py-3.5 text-left">
                  <button onClick={() => toggleSort('amount')} className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider hover:text-foreground transition-colors">
                    Valor {sortField === 'amount' && <ArrowUpDown className="w-3.5 h-3.5" />}
                  </button>
                </th>
                <th className="px-4 py-3.5 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">Descrição</th>
                <th className="px-4 py-3.5 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">Método</th>
                <th className="px-4 py-3.5 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">Categoria</th>
                <th className="px-4 py-3.5 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">Status</th>
                <th className="w-12 px-4 py-3.5"></th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((tx: any, i: number) => {
                const isSelected = selectedIds.has(tx.id);
                const method = getMethodLabel(tx);
                return (
                  <motion.tr
                    key={tx.id}
                    initial={{ opacity: 0, y: -8, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ 
                      delay: i * 0.03, 
                      type: 'spring', 
                      stiffness: 350, 
                      damping: 28,
                      mass: 0.9 
                    }}
                    whileHover={{ 
                      scale: 1.002, 
                      transition: { duration: 0.15 } 
                    }}
                    className={`border-b border-border/40 last:border-0 hover:bg-muted/20 transition-colors ${isSelected ? 'bg-primary/5' : ''}`}
                  >
                    <td className="px-4 py-3">
                      <Checkbox 
                        checked={isSelected} 
                        onCheckedChange={() => toggleSelect(tx.id)} 
                        className="h-4 w-4 rounded"
                      />
                    </td>
                    <td className="px-4 py-3 text-muted-foreground text-xs whitespace-nowrap">
                      {formatDate(tx.date)}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className={`font-semibold ${tx.type === 'income' ? 'text-emerald-400' : tx.type === 'expense' ? 'text-rose-400' : 'text-foreground'}`}>
                        {tx.type === 'income' ? '+ ' : tx.type === 'expense' ? '- ' : ''}{formatCurrency(Number(tx.amount))}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-muted/50 flex items-center justify-center flex-shrink-0">
                          <span className="text-base">{tx.category?.icon || '📦'}</span>
                        </div>
                        <span className="font-medium truncate">{tx.description}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground text-xs">{method}</td>
                    <td className="px-4 py-3">
                      <span className="text-xs text-muted-foreground">{tx.category?.name || 'Sem categoria'}</span>
                    </td>
                    <td className="px-4 py-3">
                      <Badge 
                        variant="secondary" 
                        className={`rounded-full px-2.5 py-1 text-xs font-medium border ${
                          tx.paid 
                            ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20 hover:bg-emerald-500/15' 
                            : 'bg-amber-500/10 text-amber-400 border-amber-500/20 hover:bg-amber-500/15'
                        }`}
                      >
                        {tx.paid ? 'Pago' : 'Pendente'}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <button className="p-1.5 rounded-lg hover:bg-muted transition-colors">
                            <MoreHorizontal className="w-4 h-4 text-muted-foreground" />
                          </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => handleEdit(tx)}><Pencil className="w-3.5 h-3.5 mr-2" /> Editar</DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleDuplicate(tx)}><Copy className="w-3.5 h-3.5 mr-2" /> Duplicar</DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleReverse(tx)}><Undo2 className="w-3.5 h-3.5 mr-2" /> Estornar</DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleTogglePaid(tx.id, tx.paid)}>
                            {tx.paid ? <Clock className="w-3.5 h-3.5 mr-2" /> : <Check className="w-3.5 h-3.5 mr-2" />}
                            {tx.paid ? 'Marcar pendente' : 'Marcar pago'}
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => setDeleteTxId(tx.id)} className="text-destructive"><Trash2 className="w-3.5 h-3.5 mr-2" /> Excluir</DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </td>
                  </motion.tr>
                );
              })}
            </tbody>
          </table>

          {sorted.length === 0 && (
            <div className="py-12">
              <EmptyState
                icon={Receipt}
                title={hasActiveFilters ? "Nenhum resultado" : "Nenhum lançamento"}
                description={hasActiveFilters ? "Tente ajustar seus filtros para encontrar o que procura." : "Suas transações deste mês aparecerão aqui conforme você as registrar."}
                actionLabel={hasActiveFilters ? "Limpar filtros" : "Novo lançamento"}
                onAction={hasActiveFilters ? clearFilters : () => setAddSheetOpen(true)}
              />
            </div>
          )}
        </div>

        {/* Floating bulk action bar */}
        <AnimatePresence mode="wait">
          {selectedIds.size > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 80, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 80, scale: 0.9 }}
              transition={{ 
                type: 'spring', 
                stiffness: 400, 
                damping: 28,
                mass: 0.7 
              }}
              className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-card border border-border/50 shadow-2xl rounded-2xl p-3 flex items-center gap-2 z-50 backdrop-blur-sm"
            >
              <motion.span 
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.1 }}
                className="text-xs font-medium text-muted-foreground px-2"
              >
                {selectedIds.size} selecionado{selectedIds.size > 1 ? 's' : ''}
              </motion.span>
              <motion.div
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.15 }}
              >
                <Button size="sm" variant="outline" className="rounded-xl gap-1.5 text-xs" onClick={() => setBulkCategoryDialog(true)}>
                  <FolderEdit className="w-3.5 h-3.5" /> Categoria
                </Button>
              </motion.div>
              <motion.div
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.2 }}
              >
                <Button size="sm" variant="outline" className="rounded-xl gap-1.5 text-xs" onClick={() => setBulkTagDialog(true)}>
                  <TagIcon className="w-3.5 h-3.5" /> Tag
                </Button>
              </motion.div>
              <motion.div
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.25 }}
              >
                <Button size="sm" variant="outline" className="rounded-xl gap-1.5 text-xs" onClick={handleBulkPaid}>
                  <CheckCheck className="w-3.5 h-3.5" /> Pagar
                </Button>
              </motion.div>
              <motion.div
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.3 }}
              >
                <Button size="sm" variant="destructive" className="rounded-xl gap-1.5 text-xs" onClick={handleBulkDelete}>
                  <Trash className="w-3.5 h-3.5" /> Excluir
                </Button>
              </motion.div>
              <motion.button 
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.35 }}
                whileHover={{ scale: 1.1, rotate: 90 }}
                whileTap={{ scale: 0.9 }}
                onClick={clearSelection} 
                className="p-1.5 rounded-lg hover:bg-secondary ml-1 transition-colors"
              >
                <X className="w-4 h-4 text-muted-foreground" />
              </motion.button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Bulk Category Dialog */}
        <Dialog open={bulkCategoryDialog} onOpenChange={setBulkCategoryDialog}>
          <DialogContent className="rounded-2xl">
            <DialogHeader><DialogTitle>Alterar Categoria</DialogTitle></DialogHeader>
            <Select value={bulkCategoryId} onValueChange={setBulkCategoryId}>
              <SelectTrigger className="bg-secondary border-0 h-12 rounded-xl"><SelectValue placeholder="Selecione a categoria" /></SelectTrigger>
              <SelectContent>
                {categories.map(c => <SelectItem key={c.id} value={c.id}>{c.icon} {c.name}</SelectItem>)}
              </SelectContent>
            </Select>
            <Button onClick={handleBulkCategory} disabled={!bulkCategoryId} className="w-full h-12 rounded-xl gradient-primary text-primary-foreground font-semibold">
              Aplicar a {selectedIds.size} transação(ões)
            </Button>
          </DialogContent>
        </Dialog>

        {/* Bulk Tag Dialog */}
        <Dialog open={bulkTagDialog} onOpenChange={setBulkTagDialog}>
          <DialogContent className="rounded-2xl">
            <DialogHeader><DialogTitle>Adicionar Tag</DialogTitle></DialogHeader>
            <Input value={bulkTagValue} onChange={e => setBulkTagValue(e.target.value)} placeholder="Nome da tag" className="bg-secondary border-0 h-12 rounded-xl" />
            <Button onClick={handleBulkTag} disabled={!bulkTagValue.trim()} className="w-full h-12 rounded-xl gradient-primary text-primary-foreground font-semibold">
              Adicionar a {selectedIds.size} transação(ões)
            </Button>
          </DialogContent>
        </Dialog>

        {/* Edit Sheet */}
        <EditTransactionSheet open={editSheetOpen} onOpenChange={setEditSheetOpen} transaction={editingTx} />

        {/* CSV Import */}
        <CSVImportDialog open={showImport} onOpenChange={setShowImport} />

        {/* Add Transaction - Desktop: Dialog modal */}
        <AddTransactionSheet open={addSheetOpen} onOpenChange={setAddSheetOpen} />
      </div>
    );
  }

  // ──── MOBILE VIEW ──── (preserved from original)
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl font-bold">Transações</h1>
        <div className="flex gap-2">
          <Button onClick={() => setShowImport(true)} variant="outline" size="sm" className="rounded-xl gap-2" title="Importar CSV">
            <LordIcon src={LORDICON.upload} size={16} trigger="hover" colors="primary:#52B788" /> CSV
          </Button>
          <Button onClick={() => setAddSheetOpen(true)} size="sm" className="rounded-lg gap-2 bg-primary text-primary-foreground">
            <Plus className="w-4 h-4" /> Novo
          </Button>
        </div>
      </div>
      <p className="text-sm text-muted-foreground mb-4">Visão geral das suas movimentações</p>

      <div className="bg-card rounded-xl border p-3 mb-4">
        <MonthSelector />
      </div>

      {/* Search & Filters */}
      <div className="space-y-3 mb-4">
        <div className="flex gap-2">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input value={searchQuery} onChange={e => setSearchQuery(e.target.value)} placeholder="Buscar por descrição..." className="pl-9 bg-secondary border-0 h-11 rounded-xl" />
          </div>
          <button
            onClick={() => setSelectionMode(!selectionMode)}
            className={`h-11 w-11 rounded-xl flex items-center justify-center border transition-all ${selectionMode ? 'bg-primary/10 border-primary/30 text-primary' : 'bg-secondary border-transparent text-muted-foreground'}`}
          >
            <CheckSquare className="w-4 h-4" />
          </button>
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`h-11 w-11 rounded-xl flex items-center justify-center border transition-all ${showFilters || hasActiveFilters ? 'bg-primary/10 border-primary/30 text-primary' : 'bg-secondary border-transparent text-muted-foreground'}`}
          >
            <Filter className="w-4 h-4" />
          </button>
        </div>

        <AnimatePresence>
          {showFilters && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="space-y-2 overflow-hidden">
              <div className="grid grid-cols-3 gap-2">
                <Select value={filterType} onValueChange={setFilterType}>
                  <SelectTrigger className="bg-secondary border-0 h-10 rounded-xl text-xs"><SelectValue placeholder="Tipo" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos os tipos</SelectItem>
                    <SelectItem value="income">Receitas</SelectItem>
                    <SelectItem value="expense">Despesas</SelectItem>
                    <SelectItem value="transfer">Transferências</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={filterCategory} onValueChange={setFilterCategory}>
                  <SelectTrigger className="bg-secondary border-0 h-10 rounded-xl text-xs"><SelectValue placeholder="Categoria" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todas</SelectItem>
                    {categories.map(c => <SelectItem key={c.id} value={c.id}>{c.icon} {c.name}</SelectItem>)}
                  </SelectContent>
                </Select>
                <Select value={filterStatus} onValueChange={setFilterStatus}>
                  <SelectTrigger className="bg-secondary border-0 h-10 rounded-xl text-xs"><SelectValue placeholder="Status" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos</SelectItem>
                    <SelectItem value="paid">Pagos</SelectItem>
                    <SelectItem value="pending">Pendentes</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {hasActiveFilters && (
                <button onClick={clearFilters} className="flex items-center gap-1 text-xs text-primary font-medium">
                  <X className="w-3 h-3" /> Limpar filtros
                </button>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Select all bar */}
      {selectionMode && (
        <div className="flex items-center justify-between bg-secondary rounded-xl p-3 mb-4">
          <button onClick={selectAll} className="flex items-center gap-2 text-sm font-medium">
            {selectedIds.size === filtered.length ? <CheckSquare className="w-4 h-4 text-primary" /> : <Square className="w-4 h-4" />}
            {selectedIds.size === filtered.length ? 'Desmarcar todos' : 'Selecionar todos'}
          </button>
          <span className="text-xs text-muted-foreground">{selectedIds.size} selecionado(s)</span>
        </div>
      )}

      {hasActiveFilters && <p className="text-xs text-muted-foreground mb-3">{filtered.length} resultado(s)</p>}

      {Object.entries(grouped).map(([date, items]) => {
        const dayTotal = items.reduce((s: number, t: any) => s + (t.type === 'income' ? Number(t.amount) : -Number(t.amount)), 0);
        return (
          <div key={date} className="mb-4">
            <div className="flex items-center justify-between mb-2 px-1">
              <p className="text-xs text-muted-foreground font-medium">{date}</p>
              <p className={`text-xs font-medium ${dayTotal >= 0 ? 'text-income' : 'text-expense'}`}>{formatCurrency(dayTotal)}</p>
            </div>
            <div className="space-y-2">
              {items.map((tx: any, i: number) => {
                const source = getAccountOrCardName(tx);
                const isSelected = selectedIds.has(tx.id);

                const cardContent = (
                  <>
                    {selectionMode && (
                      <Checkbox checked={isSelected} onCheckedChange={() => toggleSelect(tx.id)} className="shrink-0" />
                    )}
                    <span className="text-xl w-8 text-center">{tx.category?.icon || '📦'}</span>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm truncate">{tx.description}</p>
                      <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                        <span className="text-xs text-muted-foreground">{tx.category?.name || 'Sem categoria'}</span>
                        {source && <span className="text-[10px] bg-secondary px-1.5 py-0.5 rounded-md text-muted-foreground">{source}</span>}
                        {tx.tags && tx.tags.length > 0 && (
                          <span className="flex items-center gap-0.5 text-[10px] text-muted-foreground"><Tag className="w-2.5 h-2.5" /> {tx.tags.join(', ')}</span>
                        )}
                      </div>
                    </div>
                    {!selectionMode && (
                      <div className="flex items-center gap-2">
                        <p className={`font-semibold text-sm ${tx.type === 'income' ? 'text-income' : 'text-expense'}`}>
                          {tx.type === 'income' ? '+' : '-'}{formatCurrency(Number(tx.amount))}
                        </p>
                        <button
                          onClick={() => handleTogglePaid(tx.id, tx.paid)}
                          className={`w-7 h-7 rounded-full flex items-center justify-center border transition-all ${tx.paid ? 'bg-income/20 border-income/30' : 'border-border hover:border-muted-foreground'}`}
                        >
                          {tx.paid ? <Check className="w-3.5 h-3.5 text-income" /> : <Clock className="w-3.5 h-3.5 text-muted-foreground" />}
                        </button>
                      </div>
                    )}
                    {selectionMode && (
                      <p className={`font-semibold text-sm ${tx.type === 'income' ? 'text-income' : 'text-expense'}`}>
                        {tx.type === 'income' ? '+' : '-'}{formatCurrency(Number(tx.amount))}
                      </p>
                    )}
                  </>
                );

                if (!selectionMode) {
                  return (
                    <SwipeableTransactionCard
                      key={tx.id} tx={tx} index={i} isSelected={isSelected}
                      onTogglePaid={() => handleTogglePaid(tx.id, tx.paid)}
                      onDelete={() => setDeleteTxId(tx.id)}
                      onEdit={() => handleEdit(tx)}
                      onReverse={() => handleReverse(tx)}
                    >
                      {cardContent}
                    </SwipeableTransactionCard>
                  );
                }

                return (
                  <motion.div
                    key={tx.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}
                    className={`bg-card rounded-xl border p-4 flex items-center gap-3 transition-all ${isSelected ? 'ring-2 ring-primary/50 bg-primary/5' : ''}`}
                    onClick={() => toggleSelect(tx.id)}
                  >
                    {cardContent}
                  </motion.div>
                );
              })}
            </div>
          </div>
        );
      })}

      {filtered.length === 0 && (
        <div className="py-10">
          <EmptyState
            icon={Receipt}
            title={hasActiveFilters ? "Nada encontrado" : "Tudo limpo"}
            description={hasActiveFilters ? "Não encontramos transações com esses filtros." : "Você ainda não tem lançamentos registrados para este mês."}
            actionLabel={hasActiveFilters ? "Limpar filtros" : "Novo lançamento"}
            onAction={hasActiveFilters ? clearFilters : () => setAddSheetOpen(true)}
          />
        </div>
      )}

      {/* Floating bulk action bar */}
      <AnimatePresence>
        {selectionMode && selectedIds.size > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 50 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 50 }}
            className="fixed bottom-20 left-1/2 -translate-x-1/2 bg-card border shadow-xl rounded-2xl p-3 flex items-center gap-2 z-50"
          >
            <span className="text-xs font-medium text-muted-foreground px-2">{selectedIds.size} selecionado(s)</span>
            <Button size="sm" variant="outline" className="rounded-xl gap-1.5 text-xs" onClick={() => setBulkCategoryDialog(true)}>
              <FolderEdit className="w-3.5 h-3.5" /> Categoria
            </Button>
            <Button size="sm" variant="outline" className="rounded-xl gap-1.5 text-xs" onClick={() => setBulkTagDialog(true)}>
              <TagIcon className="w-3.5 h-3.5" /> Tag
            </Button>
            <Button size="sm" variant="outline" className="rounded-xl gap-1.5 text-xs" onClick={handleBulkPaid}>
              <CheckCheck className="w-3.5 h-3.5" /> Pagar
            </Button>
            <Button size="sm" variant="destructive" className="rounded-xl gap-1.5 text-xs" onClick={handleBulkDelete}>
              <Trash className="w-3.5 h-3.5" /> Excluir
            </Button>
            <button onClick={clearSelection} className="p-1.5 rounded-lg hover:bg-secondary ml-1">
              <X className="w-4 h-4 text-muted-foreground" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bulk Category Dialog */}
      <Dialog open={bulkCategoryDialog} onOpenChange={setBulkCategoryDialog}>
        <DialogContent className="rounded-2xl">
          <DialogHeader><DialogTitle>Alterar Categoria</DialogTitle></DialogHeader>
          <Select value={bulkCategoryId} onValueChange={setBulkCategoryId}>
            <SelectTrigger className="bg-secondary border-0 h-12 rounded-xl"><SelectValue placeholder="Selecione" /></SelectTrigger>
            <SelectContent>
              {categories.map(c => <SelectItem key={c.id} value={c.id}>{c.icon} {c.name}</SelectItem>)}
            </SelectContent>
          </Select>
          <Button onClick={handleBulkCategory} disabled={!bulkCategoryId} className="w-full h-12 rounded-xl gradient-primary text-primary-foreground font-semibold">
            Aplicar a {selectedIds.size} transação(ões)
          </Button>
        </DialogContent>
      </Dialog>

      {/* Bulk Tag Dialog */}
      <Dialog open={bulkTagDialog} onOpenChange={setBulkTagDialog}>
        <DialogContent className="rounded-2xl">
          <DialogHeader><DialogTitle>Adicionar Tag</DialogTitle></DialogHeader>
          <Input value={bulkTagValue} onChange={e => setBulkTagValue(e.target.value)} placeholder="Nome da tag" className="bg-secondary border-0 h-12 rounded-xl" />
          <Button onClick={handleBulkTag} disabled={!bulkTagValue.trim()} className="w-full h-12 rounded-xl gradient-primary text-primary-foreground font-semibold">
            Adicionar a {selectedIds.size} transação(ões)
          </Button>
        </DialogContent>
      </Dialog>

      {/* Edit Sheet */}
      <EditTransactionSheet open={editSheetOpen} onOpenChange={setEditSheetOpen} transaction={editingTx} />

      {/* CSV Import */}
      <CSVImportDialog open={showImport} onOpenChange={setShowImport} />

      {/* Add Transaction */}
      <AddTransactionSheet open={addSheetOpen} onOpenChange={setAddSheetOpen} />

      {/* Delete Confirmation */}
      <ConfirmDeleteDialog
        open={!!deleteTxId}
        onOpenChange={() => setDeleteTxId(null)}
        onConfirm={() => deleteTxId && handleDelete(deleteTxId)}
        title="Excluir transação"
        description={deleteTxDescription}
        isPending={deleteTransaction.isPending}
      />
    </div>
  );
};

export default TransactionsPage;
