import { useTransactions } from '@/hooks/useTransactions';
import { useCategories } from '@/hooks/useCategories';
import { useAccounts } from '@/hooks/useAccounts';
import { useCards } from '@/hooks/useCards';
import { useFinance } from '@/contexts/FinanceContext';
import { MonthSelector } from '@/components/MonthSelector';
import { EditTransactionSheet } from '@/components/EditTransactionSheet';
import { CSVImportDialog } from '@/components/CSVImportDialog';
import { AddTransactionSheet } from '@/components/AddTransactionSheet';
import { motion, AnimatePresence, useMotionValue, useTransform } from 'framer-motion';
import { Check, Clock, Trash2, Search, Filter, X, Tag, Pencil, Copy, MoreHorizontal, CheckSquare, Square, FolderEdit, TagIcon, CheckCheck, Trash, Upload, Undo2, DollarSign, Plus, ArrowUpDown, SlidersHorizontal } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useKeyboardShortcuts } from '@/hooks/useKeyboardShortcuts';
import { useToast } from '@/hooks/use-toast';
import { Skeleton } from '@/components/ui/skeleton';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Checkbox } from '@/components/ui/checkbox';
import { useState, useEffect } from 'react';
import { useIsMobile } from '@/hooks/use-mobile';

const formatCurrency = (v: number) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v);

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
  const { transactions, isLoading, togglePaid, deleteTransaction, duplicateTransaction, reverseTransaction, bulkUpdateCategory, bulkAddTag, bulkTogglePaid, bulkDelete } = useTransactions(currentMonth);
  const { categories } = useCategories();
  const { accounts } = useAccounts();
  const { cards } = useCards();
  const { toast } = useToast();
  const isMobile = useIsMobile();
  const [searchParams] = useSearchParams();

  const urlCategory = searchParams.get('category');

  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [filterCategory, setFilterCategory] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterMinAmount, setFilterMinAmount] = useState('');
  const [filterMaxAmount, setFilterMaxAmount] = useState('');
  const [filterAccountId, setFilterAccountId] = useState('all');
  const [showFilters, setShowFilters] = useState(false);
  const [addSheetOpen, setAddSheetOpen] = useState(false);
  const [sortField, setSortField] = useState<'date' | 'amount'>('date');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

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

  // Filter transactions
  const filtered = transactions.filter((tx: any) => {
    if (searchQuery && !tx.description.toLowerCase().includes(searchQuery.toLowerCase()) &&
      !(tx.category?.name || '').toLowerCase().includes(searchQuery.toLowerCase()) &&
      !(tx.tags || []).some((t: string) => t.toLowerCase().includes(searchQuery.toLowerCase()))) return false;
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

  const hasActiveFilters = filterType !== 'all' || filterCategory !== 'all' || filterStatus !== 'all' || searchQuery || filterMinAmount || filterMaxAmount || filterAccountId !== 'all';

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

  const handleDelete = async (id: string) => {
    try { await deleteTransaction.mutateAsync(id); toast({ title: 'Lançamento removido' }); }
    catch (e: any) { toast({ title: 'Erro', description: e.message, variant: 'destructive' }); }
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
      <div className="p-6 lg:p-8 max-w-[1400px] mx-auto">
        {/* Header */}
        <div className="mb-6">
          <h1 className="font-display text-2xl font-bold tracking-tight">Transações</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Visão geral das suas atividades</p>
        </div>

        {/* Action bar */}
        <div className="flex items-center justify-between mb-4 gap-4">
          <div className="flex items-center gap-3">
            <div className="bg-card rounded-xl border px-1 py-0.5 inline-flex">
              <MonthSelector />
            </div>
            <Button variant="outline" size="sm" className="rounded-lg gap-2 h-9" onClick={() => setShowFilters(!showFilters)}>
              <SlidersHorizontal className="w-4 h-4" />
            </Button>
          </div>
          <div className="flex items-center gap-3">
            <Button variant="outline" size="sm" className="rounded-lg gap-2 h-9" onClick={() => setShowImport(true)}>
              <Upload className="w-4 h-4" /> Exportar CSV
            </Button>
            <Button size="sm" className="rounded-lg gap-2 h-9 bg-primary text-primary-foreground hover:bg-primary/90" onClick={() => setAddSheetOpen(true)}>
              <Plus className="w-4 h-4" /> Adicionar
            </Button>
          </div>
        </div>

        {/* Filter pills */}
        <div className="flex items-center gap-2 mb-4 flex-wrap">
          {activeFilters.map((f, i) => (
            <span key={i} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-primary/10 text-primary text-xs font-medium border border-primary/20">
              {f.label}
              <button onClick={f.onRemove} className="hover:text-primary/70"><X className="w-3 h-3" /></button>
            </span>
          ))}
          {/* Dropdown filter pills */}
          <Popover>
            <PopoverTrigger asChild>
              <button className="px-3 py-1.5 rounded-full border text-xs text-muted-foreground hover:bg-muted/50 transition-colors">Valor ▾</button>
            </PopoverTrigger>
            <PopoverContent className="w-56 p-3 space-y-2">
              <Input value={filterMinAmount} onChange={e => setFilterMinAmount(e.target.value)} type="number" placeholder="Min" className="h-8 text-xs" />
              <Input value={filterMaxAmount} onChange={e => setFilterMaxAmount(e.target.value)} type="number" placeholder="Max" className="h-8 text-xs" />
            </PopoverContent>
          </Popover>
          <Popover>
            <PopoverTrigger asChild>
              <button className="px-3 py-1.5 rounded-full border text-xs text-muted-foreground hover:bg-muted/50 transition-colors">Moeda ▾</button>
            </PopoverTrigger>
            <PopoverContent className="w-40 p-2">
              <p className="text-xs text-muted-foreground p-2">BRL (Padrão)</p>
            </PopoverContent>
          </Popover>
          <Popover>
            <PopoverTrigger asChild>
              <button className="px-3 py-1.5 rounded-full border text-xs text-muted-foreground hover:bg-muted/50 transition-colors">Método ▾</button>
            </PopoverTrigger>
            <PopoverContent className="w-48 p-2">
              <button onClick={() => setFilterAccountId('all')} className="block w-full text-left px-2 py-1.5 text-xs rounded hover:bg-muted">Todos</button>
              {accounts.map(a => <button key={a.id} onClick={() => setFilterAccountId(a.id)} className="block w-full text-left px-2 py-1.5 text-xs rounded hover:bg-muted">{a.name}</button>)}
              {cards.map(c => <button key={c.id} onClick={() => setFilterAccountId(c.id)} className="block w-full text-left px-2 py-1.5 text-xs rounded hover:bg-muted">💳 {c.name}</button>)}
            </PopoverContent>
          </Popover>
          <Popover>
            <PopoverTrigger asChild>
              <button className="px-3 py-1.5 rounded-full border text-xs text-muted-foreground hover:bg-muted/50 transition-colors">Categoria ▾</button>
            </PopoverTrigger>
            <PopoverContent className="w-48 p-2 max-h-60 overflow-y-auto">
              <button onClick={() => setFilterCategory('all')} className="block w-full text-left px-2 py-1.5 text-xs rounded hover:bg-muted">Todas</button>
              {categories.map(c => <button key={c.id} onClick={() => setFilterCategory(c.id)} className="block w-full text-left px-2 py-1.5 text-xs rounded hover:bg-muted">{c.icon} {c.name}</button>)}
            </PopoverContent>
          </Popover>
          <Popover>
            <PopoverTrigger asChild>
              <button className="px-3 py-1.5 rounded-full border text-xs text-muted-foreground hover:bg-muted/50 transition-colors">Status ▾</button>
            </PopoverTrigger>
            <PopoverContent className="w-40 p-2">
              <button onClick={() => setFilterStatus('all')} className="block w-full text-left px-2 py-1.5 text-xs rounded hover:bg-muted">Todos</button>
              <button onClick={() => setFilterStatus('paid')} className="block w-full text-left px-2 py-1.5 text-xs rounded hover:bg-muted">Pago</button>
              <button onClick={() => setFilterStatus('pending')} className="block w-full text-left px-2 py-1.5 text-xs rounded hover:bg-muted">Pendente</button>
            </PopoverContent>
          </Popover>
          {hasActiveFilters && (
            <button onClick={clearFilters} className="px-3 py-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors">Limpar filtros</button>
          )}
        </div>

        {/* Item count */}
        <p className="text-xs text-muted-foreground mb-3">{sorted.length} itens</p>

        {/* Table */}
        <div className="bg-card rounded-xl border overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-muted/30">
                <th className="w-12 px-4 py-3">
                  <Checkbox
                    checked={selectedIds.size === filtered.length && filtered.length > 0}
                    onCheckedChange={selectAll}
                  />
                </th>
                <th className="px-4 py-3 text-left">
                  <button onClick={() => toggleSort('date')} className="flex items-center gap-1 text-xs font-semibold text-muted-foreground uppercase tracking-wider hover:text-foreground transition-colors">
                    Data {sortField === 'date' && <ArrowUpDown className="w-3 h-3" />}
                  </button>
                </th>
                <th className="px-4 py-3 text-left">
                  <button onClick={() => toggleSort('amount')} className="flex items-center gap-1 text-xs font-semibold text-muted-foreground uppercase tracking-wider hover:text-foreground transition-colors">
                    Valor {sortField === 'amount' && <ArrowUpDown className="w-3 h-3" />}
                  </button>
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">Descrição</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">Método</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">Categoria</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">Status</th>
                <th className="w-12 px-4 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((tx: any, i: number) => {
                const isSelected = selectedIds.has(tx.id);
                const method = getMethodLabel(tx);
                return (
                  <motion.tr
                    key={tx.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: i * 0.02 }}
                    className={`border-b last:border-0 hover:bg-muted/20 transition-colors ${isSelected ? 'bg-primary/5' : ''}`}
                  >
                    <td className="px-4 py-3">
                      <Checkbox checked={isSelected} onCheckedChange={() => toggleSelect(tx.id)} />
                    </td>
                    <td className="px-4 py-3 text-muted-foreground text-xs whitespace-nowrap">
                      {formatDate(tx.date)}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className={`font-semibold ${tx.type === 'income' ? 'text-emerald-500' : 'text-foreground'}`}>
                        {tx.type === 'income' ? '+ ' : '- '}{formatCurrency(Number(tx.amount))}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <span className="text-lg flex-shrink-0">{tx.category?.icon || '📦'}</span>
                        <span className="font-medium truncate max-w-[200px]">{tx.description}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground text-xs">{method}</td>
                    <td className="px-4 py-3">
                      <span className="text-xs text-muted-foreground">{tx.category?.name || 'Sem categoria'}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${tx.paid
                        ? 'bg-emerald-500/10 text-emerald-500'
                        : 'bg-amber-500/10 text-amber-500'}`}>
                        {tx.paid ? 'Pago' : 'Pendente'}
                      </span>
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
                          <DropdownMenuItem onClick={() => handleDelete(tx.id)} className="text-destructive"><Trash2 className="w-3.5 h-3.5 mr-2" /> Excluir</DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </td>
                  </motion.tr>
                );
              })}
            </tbody>
          </table>

          {sorted.length === 0 && (
            <div className="text-center py-16 text-muted-foreground">
              <p className="text-sm">{hasActiveFilters ? 'Nenhum resultado encontrado' : 'Nenhuma movimentação neste mês'}</p>
              {hasActiveFilters && <button onClick={clearFilters} className="text-primary text-sm mt-2 underline">Limpar filtros</button>}
            </div>
          )}
        </div>

        {/* Floating bulk action bar */}
        <AnimatePresence>
          {selectedIds.size > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 50 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 50 }}
              className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-card border shadow-2xl rounded-2xl p-3 flex items-center gap-2 z-50"
            >
              <span className="text-xs font-medium text-muted-foreground px-2">{selectedIds.size} selecionado{selectedIds.size > 1 ? 's' : ''}</span>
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
    <div className="p-6 max-w-5xl mx-auto pb-32">
      <div className="flex items-center justify-between mb-1">
        <h1 className="font-display text-2xl font-bold">Transações</h1>
        <div className="flex gap-2">
          <Button onClick={() => setShowImport(true)} variant="outline" size="sm" className="rounded-xl gap-2">
            <Upload className="w-4 h-4" /> CSV
          </Button>
          <Button onClick={() => setAddSheetOpen(true)} size="sm" className="rounded-xl gap-2 bg-primary text-primary-foreground">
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
                      onDelete={() => handleDelete(tx.id)}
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
        <div className="text-center py-12 text-muted-foreground">
          <p className="text-sm">{hasActiveFilters ? 'Nenhum resultado encontrado' : 'Nenhuma movimentação neste mês'}</p>
          {hasActiveFilters && <button onClick={clearFilters} className="text-primary text-sm mt-2 underline">Limpar filtros</button>}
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
    </div>
  );
};

export default TransactionsPage;
