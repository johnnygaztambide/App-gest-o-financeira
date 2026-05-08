import { useState, useEffect } from 'react';
import * as LucideIcons from 'lucide-react';
import { X, Trash2, Save, Plus } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import { IconPicker } from './IconPicker';
import { ColorPicker } from './ColorPicker';
import { useCategories } from '@/shared/hooks/useCategories';
import { useToast } from '@/hooks/use-toast';
import type { Category } from '@/shared/hooks/useCategories';

interface CategoryEditSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  category?: Category | null; // null = add new
  onDeleted?: () => void;
}

function DynamicIcon({ name, className }: { name: string; className?: string }) {
  const Icon = (LucideIcons as any)[name];
  if (!Icon) return <span className={cn('text-xl', className)}>{name}</span>;
  return <Icon className={cn('w-6 h-6', className)} />;
}

const TABS = ['Geral', 'Ícone', 'Cor'] as const;
type Tab = typeof TABS[number];

export function CategoryEditSheet({ open, onOpenChange, category, onDeleted }: CategoryEditSheetProps) {
  const { addCategory, updateCategory, deleteCategory } = useCategories();
  const { toast } = useToast();
  const isNew = !category;

  const [tab, setTab] = useState<Tab>('Geral');
  const [name, setName] = useState('');
  const [type, setType] = useState<'expense' | 'income'>('expense');
  const [icon, setIcon] = useState('ShoppingBag');
  const [color, setColor] = useState('#3b82f6');
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  // Sync form with selected category
  useEffect(() => {
    if (open) {
      setTab('Geral');
      setConfirmDelete(false);
      if (category) {
        setName(category.name);
        setType((category.type as 'expense' | 'income') ?? 'expense');
        setIcon(category.icon ?? 'ShoppingBag');
        setColor(category.color ?? '#3b82f6');
      } else {
        setName('');
        setType('expense');
        setIcon('ShoppingBag');
        setColor('#3b82f6');
      }
    }
  }, [open, category]);

  const handleSave = async () => {
    if (!name.trim()) {
      toast({ title: 'Nome obrigatório', variant: 'destructive' });
      return;
    }
    setSaving(true);
    try {
      if (isNew) {
        await addCategory.mutateAsync({ name: name.trim(), type, icon, color });
        toast({ title: 'Categoria criada!' });
      } else {
        await updateCategory.mutateAsync({ id: category!.id, name: name.trim(), type, icon, color });
        toast({ title: 'Categoria atualizada!' });
      }
      onOpenChange(false);
    } catch {
      toast({ title: 'Erro ao salvar', variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!confirmDelete) { setConfirmDelete(true); return; }
    setDeleting(true);
    try {
      await deleteCategory.mutateAsync(category!.id);
      toast({ title: 'Categoria removida' });
      onOpenChange(false);
      onDeleted?.();
    } catch {
      toast({ title: 'Erro ao remover', variant: 'destructive' });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <>
          {/* Backdrop */}
          <motion.div
            key="backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm"
            onClick={() => onOpenChange(false)}
          />

          {/* Sheet — slides from right on desktop, bottom on mobile */}
          <motion.div
            key="sheet"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 380, damping: 38 }}
            className={cn(
              'fixed inset-y-0 right-0 z-50 flex flex-col',
              'w-full sm:w-[420px]',
              'bg-card border-l border-border shadow-2xl'
            )}
          >
            {/* ── Header ──────────────────────────────────────── */}
            <div className="flex items-center justify-between px-5 pt-5 pb-4 border-b border-border shrink-0">
              <div className="flex items-center gap-3">
                {/* Live icon preview */}
                <div
                  className="w-11 h-11 rounded-2xl flex items-center justify-center shadow-inner transition-all"
                  style={{ backgroundColor: color + '30', border: `1.5px solid ${color}50` }}
                >
                  <DynamicIcon name={icon} className="w-5 h-5" style={{ color }} />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-foreground">
                    {isNew ? 'Nova categoria' : 'Editar categoria'}
                  </h2>
                  <p className="text-xs text-muted-foreground truncate max-w-[180px]">
                    {name || 'Sem nome'}
                  </p>
                </div>
              </div>
              <button
                onClick={() => onOpenChange(false)}
                className="w-8 h-8 rounded-xl flex items-center justify-center bg-muted hover:bg-muted/80 transition-colors"
              >
                <X className="w-4 h-4 text-muted-foreground" />
              </button>
            </div>

            {/* ── Tab bar ─────────────────────────────────────── */}
            <div className="flex gap-1 px-5 pt-3 pb-0 shrink-0">
              {TABS.map((t) => (
                <button
                  key={t}
                  onClick={() => setTab(t)}
                  className={cn(
                    'flex-1 py-2 text-xs font-semibold rounded-xl transition-all',
                    tab === t
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                  )}
                >
                  {t}
                </button>
              ))}
            </div>

            {/* ── Tab content ─────────────────────────────────── */}
            <div className="flex-1 overflow-y-auto px-5 py-4">
              <AnimatePresence mode="wait">
                {tab === 'Geral' && (
                  <motion.div
                    key="geral"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.15 }}
                    className="space-y-4"
                  >
                    {/* Name */}
                    <div>
                      <label className="block text-xs font-semibold text-muted-foreground mb-1.5 uppercase tracking-wide">
                        Nome
                      </label>
                      <input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Ex: Alimentação"
                        maxLength={40}
                        className="w-full px-3 py-2.5 rounded-xl bg-muted border border-border text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring transition"
                      />
                    </div>

                    {/* Type toggle */}
                    <div>
                      <label className="block text-xs font-semibold text-muted-foreground mb-1.5 uppercase tracking-wide">
                        Tipo
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setType('expense')}
                          className={cn(
                            'py-3 rounded-xl text-sm font-semibold border-2 transition-all',
                            type === 'expense'
                              ? 'bg-red-500/15 border-red-500/60 text-red-400'
                              : 'bg-muted border-transparent text-muted-foreground hover:border-border'
                          )}
                        >
                          ↓ Despesa
                        </button>
                        <button
                          type="button"
                          onClick={() => setType('income')}
                          className={cn(
                            'py-3 rounded-xl text-sm font-semibold border-2 transition-all',
                            type === 'income'
                              ? 'bg-emerald-500/15 border-emerald-500/60 text-emerald-400'
                              : 'bg-muted border-transparent text-muted-foreground hover:border-border'
                          )}
                        >
                          ↑ Receita
                        </button>
                      </div>
                    </div>

                    {/* Mini preview of icon + color */}
                    <div className="flex items-center gap-3 p-3 rounded-2xl bg-muted/60 border border-border">
                      <div
                        className="w-12 h-12 rounded-xl flex items-center justify-center"
                        style={{ backgroundColor: color + '25', border: `1.5px solid ${color}45` }}
                      >
                        <DynamicIcon name={icon} className="w-6 h-6" style={{ color }} />
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-semibold text-foreground">{name || 'Sem nome'}</p>
                        <p className={cn('text-xs font-medium mt-0.5', type === 'expense' ? 'text-red-400' : 'text-emerald-400')}>
                          {type === 'expense' ? '↓ Despesa' : '↑ Receita'}
                        </p>
                      </div>
                      <div className="flex gap-1.5">
                        <button
                          onClick={() => setTab('Ícone')}
                          className="text-xs px-2 py-1 rounded-lg bg-card border border-border text-muted-foreground hover:text-foreground transition-colors"
                        >
                          Ícone
                        </button>
                        <button
                          onClick={() => setTab('Cor')}
                          className="text-xs px-2 py-1 rounded-lg border border-border text-muted-foreground hover:text-foreground transition-colors"
                          style={{ backgroundColor: color + '20' }}
                        >
                          Cor
                        </button>
                      </div>
                    </div>
                  </motion.div>
                )}

                {tab === 'Ícone' && (
                  <motion.div
                    key="icone"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.15 }}
                  >
                    <p className="text-xs text-muted-foreground mb-3">
                      Busque ou navegue por categoria. Ícone atual:{' '}
                      <span className="font-medium text-foreground">{icon}</span>
                    </p>
                    <IconPicker value={icon} onChange={setIcon} />
                  </motion.div>
                )}

                {tab === 'Cor' && (
                  <motion.div
                    key="cor"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.15 }}
                  >
                    <p className="text-xs text-muted-foreground mb-3">
                      Escolha uma cor da paleta ou insira um código hex personalizado.
                    </p>
                    <ColorPicker value={color} onChange={setColor} />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* ── Footer actions ──────────────────────────────── */}
            <div className="px-5 pb-6 pt-3 border-t border-border flex flex-col gap-2 shrink-0">
              <button
                onClick={handleSave}
                disabled={saving}
                className="w-full flex items-center justify-center gap-2 py-3 rounded-2xl bg-primary text-primary-foreground font-semibold text-sm hover:bg-primary/90 disabled:opacity-60 transition-all shadow-sm hover:shadow-md"
              >
                {isNew ? <Plus className="w-4 h-4" /> : <Save className="w-4 h-4" />}
                {saving ? 'Salvando...' : isNew ? 'Criar categoria' : 'Salvar alterações'}
              </button>

              {!isNew && (
                <button
                  onClick={handleDelete}
                  disabled={deleting}
                  className={cn(
                    'w-full flex items-center justify-center gap-2 py-2.5 rounded-2xl font-semibold text-sm transition-all',
                    confirmDelete
                      ? 'bg-red-500/20 text-red-400 border border-red-500/40 hover:bg-red-500/30'
                      : 'bg-muted text-muted-foreground hover:bg-muted/80'
                  )}
                >
                  <Trash2 className="w-4 h-4" />
                  {deleting ? 'Removendo...' : confirmDelete ? 'Confirmar exclusão?' : 'Excluir categoria'}
                </button>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
