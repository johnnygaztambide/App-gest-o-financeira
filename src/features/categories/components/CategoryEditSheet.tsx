import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import * as LucideIcons from 'lucide-react';
import { X, Trash2, Save, Plus, TrendingUp, TrendingDown, Pencil } from 'lucide-react';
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
  category?: Category | null;
  onDeleted?: () => void;
}

function DynIcon({ name, size = 22, color }: { name: string; size?: number; color?: string }) {
  const Icon = (LucideIcons as any)[name];
  if (!Icon) {
    const isEmoji = /\p{Emoji}/u.test(name) && name.length <= 8;
    if (isEmoji) return <span style={{ fontSize: size * 0.85, lineHeight: 1, color }}>{name}</span>;
    return null;
  }
  return <Icon style={{ width: size, height: size, color }} strokeWidth={1.8} />;
}

type Section = 'icon' | 'color';

export function CategoryEditSheet({ open, onOpenChange, category, onDeleted }: CategoryEditSheetProps) {
  const { addCategory, updateCategory, deleteCategory } = useCategories();
  const { toast } = useToast();
  const isNew = !category;

  const [name, setName] = useState('');
  const [type, setType] = useState<'expense' | 'income'>('expense');
  const [icon, setIcon] = useState('ShoppingBag');
  const [color, setColor] = useState('#3b82f6');
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [openSection, setOpenSection] = useState<Section | null>(null);

  useEffect(() => {
    if (open) {
      setConfirmDelete(false);
      setOpenSection(null);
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

  // Lock body scroll while open
  useEffect(() => {
    if (open) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [open]);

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

  const toggleSection = (s: Section) => setOpenSection(prev => prev === s ? null : s);

  const chevron = (
    <svg className="w-4 h-4 text-muted-foreground" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
    </svg>
  );

  const modal = (
    <AnimatePresence>
      {open && (
        /* Full-screen overlay — rendered via portal directly on body */
        <motion.div
          key="overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 9999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
            backgroundColor: '',
            backdropFilter: 'blur(3px)',
            WebkitBackdropFilter: 'blur(3px)',
          }}
          onClick={() => onOpenChange(false)}
        >
          {/* Modal box */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ type: 'spring', stiffness: 420, damping: 36 }}
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: '480px',
              maxHeight: '90vh',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
            }}
            className="bg-card border border-border rounded-2xl "
          >
            {/* ── Header ── */}
            <div className="flex items-center justify-between px-5 pt-5 pb-4 border-b border-border shrink-0">
              <h2 className="text-base font-bold text-foreground">
                {isNew ? 'Nova categoria' : 'Editar categoria'}
              </h2>
              <button
                onClick={() => onOpenChange(false)}
                className="w-8 h-8 rounded-xl flex items-center justify-center bg-muted hover:bg-muted/80 transition-colors"
              >
                <X className="w-4 h-4 text-muted-foreground" />
              </button>
            </div>

            {/* ── Scrollable body ── */}
            <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5">

              {/* Live preview — identical to the saved card */}
              <div className="relative w-full flex items-center gap-3 p-4 rounded-lg border border-border bg-muted/30">
                <div
                  className="absolute left-0 inset-y-3 w-[3px] rounded-full transition-colors duration-200"
                  style={{ backgroundColor: color }}
                />
                <div
                  className="w-12 h-12 rounded-xl shrink-0 flex items-center justify-center transition-all duration-200"
                  style={{ backgroundColor: color + '15', border: `1px solid ${color}30` }}
                >
                  <DynIcon name={icon} size={22} color={color} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[15px] font-semibold text-foreground truncate leading-tight">
                    {name || <span className="text-muted-foreground/40 font-normal">Sem nome</span>}
                  </p>
                  <span className={cn(
                    'inline-flex items-center gap-1 text-xs font-semibold mt-1',
                    type === 'income' ? 'text-emerald-500' : 'text-red-500'
                  )}>
                    {type === 'income'
                      ? <TrendingUp className="w-3.5 h-3.5 shrink-0" />
                      : <TrendingDown className="w-3.5 h-3.5 shrink-0" />}
                    {type === 'income' ? 'Receita' : 'Despesa'}
                  </span>
                </div>
                <Pencil className="w-4 h-4 text-muted-foreground/20 shrink-0" />
              </div>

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
                  autoFocus
                  className="w-full px-3 py-2.5 rounded-md bg-muted border border-border text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring transition"
                />
              </div>

              {/* Type */}
              <div>
                <label className="block text-xs font-semibold text-muted-foreground mb-1.5 uppercase tracking-wide">
                  Tipo
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setType('expense')}
                    className={cn(
                      'py-3 rounded-xl text-sm font-semibold border-2 transition-all flex items-center justify-center gap-2',
                      type === 'expense'
                        ? 'bg-red-500/15 border-red-500/60 text-red-400'
                        : 'bg-muted border-transparent text-muted-foreground '
                    )}
                  >
                    <TrendingDown className="w-4 h-4" /> Despesa
                  </button>
                  <button
                    type="button"
                    onClick={() => setType('income')}
                    className={cn(
                      'py-3 rounded-xl text-sm font-semibold border-2 transition-all flex items-center justify-center gap-2',
                      type === 'income'
                        ? 'bg-emerald-500/15 border-emerald-500/60 text-emerald-400'
                        : 'bg-muted border-transparent text-muted-foreground '
                    )}
                  >
                    <TrendingUp className="w-4 h-4" /> Receita
                  </button>
                </div>
              </div>

              {/* Icon picker */}
              <div>
                <button
                  type="button"
                  onClick={() => toggleSection('icon')}
                  className="w-full flex items-center justify-between py-2.5 px-3 rounded-xl bg-muted border border-border hover:border-primary/40 transition-all"
                >
                  <div className="flex items-center gap-2.5">
                    <div
                      className="w-7 h-7 rounded-lg flex items-center justify-center"
                      style={{ backgroundColor: color + '20' }}
                    >
                      <DynIcon name={icon} size={16} color={color} />
                    </div>
                    <span className="text-sm font-semibold text-foreground">Ícone</span>
                    <span className="text-xs text-muted-foreground">{icon}</span>
                  </div>
                  <motion.div animate={{ rotate: openSection === 'icon' ? 180 : 0 }} transition={{ duration: 0.2 }}>
                    {chevron}
                  </motion.div>
                </button>
                <AnimatePresence>
                  {openSection === 'icon' && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.2, ease: 'easeInOut' }}
                      className="overflow-hidden"
                    >
                      <div className="pt-3">
                        <IconPicker value={icon} onChange={setIcon} accentColor={color} />
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Color picker */}
              <div>
                <button
                  type="button"
                  onClick={() => toggleSection('color')}
                  className="w-full flex items-center justify-between py-2.5 px-3 rounded-xl bg-muted border border-border hover:border-primary/40 transition-all"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-lg border border-border" style={{ backgroundColor: color }} />
                    <span className="text-sm font-semibold text-foreground">Cor</span>
                    <span className="text-xs text-muted-foreground font-mono">{color}</span>
                  </div>
                  <motion.div animate={{ rotate: openSection === 'color' ? 180 : 0 }} transition={{ duration: 0.2 }}>
                    {chevron}
                  </motion.div>
                </button>
                <AnimatePresence>
                  {openSection === 'color' && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.2, ease: 'easeInOut' }}
                      className="overflow-hidden"
                    >
                      <div className="pt-3">
                        <ColorPicker value={color} onChange={setColor} />
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

            </div>

            {/* ── Footer ── */}
            <div className="px-5 pb-5 pt-3 border-t border-border flex flex-col gap-2 shrink-0">
              <button
                onClick={handleSave}
                disabled={saving}
                className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-primary text-primary-foreground font-semibold text-sm hover:bg-primary/90 disabled:opacity-60 transition-all  "
              >
                {isNew ? <Plus className="w-4 h-4" /> : <Save className="w-4 h-4" />}
                {saving ? 'Salvando...' : isNew ? 'Criar categoria' : 'Salvar alterações'}
              </button>

              {!isNew && (
                <button
                  onClick={handleDelete}
                  disabled={deleting}
                  className={cn(
                    'w-full flex items-center justify-center gap-2 py-2.5 rounded-xl font-semibold text-sm transition-all',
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
        </motion.div>
      )}
    </AnimatePresence>
  );

  return createPortal(modal, document.body);
}



